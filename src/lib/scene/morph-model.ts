// Story geometry for the hero scene: the same particles move from a raw field of readings,
// to an organised network (gaps kept apart, never merged in), to the Build Core product.
import { coreModules } from "./core-model.ts";

export type Stage = "field" | "system" | "product";

export interface Story {
  field: Float32Array;
  system: Float32Array;
  product: Float32Array;
  /** 1 when the reading is missing: it flickers, and stays outside the network. */
  missing: Uint8Array;
  /** 0..1, when the field scan line reaches this reading. */
  scanOrder: Float32Array;
  nodes: Float32Array;
  edges: Uint16Array;
  nodeCount: number;
  decision: [number, number, number];
  gapCenter: [number, number, number];
}

const FIELD_END = 0.3;
const SYSTEM_END = 0.65;
const FADE = 0.04;
const NODE_COUNT = 24;
const MISSING_RATIO = 0.12;
const HALF = 0.46;
const GAP_CENTER: [number, number, number] = [-3.3, -1.5, 1.6];

/** Story progress from the hero's bounding box: the whole story plays in the first 35% of its height. */
export function heroProgress(heroTop: number, heroHeight: number) {
  return Math.min(1, Math.max(0, -heroTop / Math.max(1, heroHeight * 0.35)));
}

/** Browser-only: story progress of the hero, measured below the sticky site header. */
export function readHeroProgress(hero: HTMLElement) {
  const rect = hero.getBoundingClientRect();
  const header = document.querySelector(".site-header")?.getBoundingClientRect().bottom ?? 0;
  return heroProgress(rect.top - Math.max(0, header), rect.height);
}

export function stageFor(progress: number): Stage {
  if (progress < FIELD_END) return "field";
  if (progress < SYSTEM_END) return "system";
  return "product";
}

const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

export function stageBlend(progress: number) {
  const toSystem = smoothstep(FIELD_END - FADE, FIELD_END + FADE, progress);
  const toProduct = smoothstep(SYSTEM_END - FADE, SYSTEM_END + FADE, progress);
  return { field: 1 - toSystem, system: toSystem - toProduct, product: toProduct };
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Uniform point inside a ball of the given radius. */
function inBall(random: () => number, radius: number): [number, number, number] {
  const u = random() * 2 - 1;
  const phi = random() * Math.PI * 2;
  const r = radius * Math.cbrt(random());
  const s = Math.sqrt(1 - u * u);
  return [r * s * Math.cos(phi), r * u, r * s * Math.sin(phi)];
}

export function buildStory(count: number, seed: number): Story {
  const random = mulberry32(seed);

  // Network nodes: a loose, slightly flattened Fibonacci sphere.
  const nodes = new Float32Array(NODE_COUNT * 3);
  for (let n = 0; n < NODE_COUNT; n++) {
    const y = 1 - (2 * (n + 0.5)) / NODE_COUNT;
    const ring = Math.sqrt(1 - y * y);
    const theta = n * Math.PI * (3 - Math.sqrt(5));
    const radius = 2.3 + random() * 0.5;
    nodes.set([Math.cos(theta) * ring * radius, y * radius * 0.72, Math.sin(theta) * ring * radius], n * 3);
  }
  const nodeAt = (n: number): [number, number, number] => [nodes[n * 3], nodes[n * 3 + 1], nodes[n * 3 + 2]];
  const dist = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

  const pairs = new Set<string>();
  for (let n = 0; n < NODE_COUNT; n++) {
    const nearest = Array.from({ length: NODE_COUNT }, (_, m) => m)
      .filter((m) => m !== n)
      .sort((a, b) => dist(nodeAt(n), nodeAt(a)) - dist(nodeAt(n), nodeAt(b)))
      .slice(0, 2 + (n % 2));
    for (const m of nearest) pairs.add(n < m ? `${n}-${m}` : `${m}-${n}`);
  }
  const edges = Uint16Array.from([...pairs].flatMap((pair) => pair.split("-").map(Number)));

  // Field: an ellipsoid of readings, partly clustered like real sources.
  const clusters = Array.from({ length: 7 }, () => inBall(random, 2.4));
  const field = new Float32Array(count * 3);
  const missing = new Uint8Array(count);
  for (let i = 0; i < count; i++) {
    const [x, y, z] = random() < 0.55
      ? (() => { const c = clusters[i % clusters.length]; const o = inBall(random, 0.9); return [c[0] + o[0], c[1] + o[1], c[2] + o[2]]; })()
      : inBall(random, 1);
    const scaled = random() < 0.55 ? [x * 1.15, y * 0.75, z * 0.9] : [x * 4.2, y * 2.6, z * 3];
    field.set(scaled, i * 3);
    missing[i] = random() < MISSING_RATIO ? 1 : 0;
  }

  let minX = Infinity, maxX = -Infinity;
  for (let i = 0; i < count; i++) { minX = Math.min(minX, field[i * 3]); maxX = Math.max(maxX, field[i * 3]); }
  const scanOrder = new Float32Array(count);
  for (let i = 0; i < count; i++) scanOrder[i] = (field[i * 3] - minX) / Math.max(1e-6, maxX - minX);

  // System: captured readings flow to their nearest node; missing ones are kept apart in a gap cluster.
  const system = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const source: [number, number, number] = [field[i * 3], field[i * 3 + 1], field[i * 3 + 2]];
    if (missing[i]) {
      const o = inBall(random, 0.35);
      system.set([GAP_CENTER[0] + o[0], GAP_CENTER[1] + o[1], GAP_CENTER[2] + o[2]], i * 3);
      continue;
    }
    let best = 0;
    for (let n = 1; n < NODE_COUNT; n++) if (dist(source, nodeAt(n)) < dist(source, nodeAt(best))) best = n;
    const node = nodeAt(best);
    const o = inBall(random, 0.3);
    system.set([node[0] + o[0], node[1] + o[1], node[2] + o[2]], i * 3);
  }

  // Product: points on the faces of the 27 Build Core modules.
  const product = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const m = coreModules[i % coreModules.length];
    const axis = Math.floor(random() * 3);
    const local = [(random() * 2 - 1) * HALF, (random() * 2 - 1) * HALF, (random() * 2 - 1) * HALF];
    local[axis] = random() < 0.5 ? -HALF : HALF;
    product.set([m.x + local[0], m.y + local[1], m.z + local[2]], i * 3);
  }

  return { field, system, product, missing, scanOrder, nodes, edges, nodeCount: NODE_COUNT, decision: [2.7, 2.3, -2.7], gapCenter: GAP_CENTER };
}
