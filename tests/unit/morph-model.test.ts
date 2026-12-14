import { test } from "node:test";
import assert from "node:assert/strict";
import { buildStory, heroProgress, stageBlend, stageFor } from "../../src/lib/scene/morph-model.ts";
import { coreModules } from "../../src/lib/scene/core-model.ts";

const point = (array: Float32Array, i: number) => [array[i * 3], array[i * 3 + 1], array[i * 3 + 2]] as const;
const distance = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

test("stageFor maps scroll progress to field / system / product", () => {
  assert.equal(stageFor(-1), "field");
  assert.equal(stageFor(0), "field");
  assert.equal(stageFor(0.29), "field");
  assert.equal(stageFor(0.3), "system");
  assert.equal(stageFor(0.649), "system");
  assert.equal(stageFor(0.65), "product");
  assert.equal(stageFor(1.4), "product");
});

test("stageBlend weights always sum to one and are pure at stage centres", () => {
  for (let p = 0; p <= 1.0001; p += 0.01) {
    const b = stageBlend(p);
    assert.ok(Math.abs(b.field + b.system + b.product - 1) < 1e-6, `sum at ${p}`);
    for (const w of [b.field, b.system, b.product]) assert.ok(w >= 0 && w <= 1, `range at ${p}`);
  }
  assert.equal(stageBlend(0).field, 1);
  assert.equal(stageBlend(0.475).system, 1);
  assert.equal(stageBlend(1).product, 1);
});

test("buildStory is deterministic, finite and sized", () => {
  const a = buildStory(3000, 7);
  const b = buildStory(3000, 7);
  const c = buildStory(3000, 8);
  for (const key of ["field", "system", "product"] as const) {
    assert.equal(a[key].length, 9000);
    assert.ok(a[key].every(Number.isFinite), `${key} finite`);
    assert.deepEqual(a[key], b[key]);
  }
  assert.equal(a.scanOrder.length, 3000);
  assert.notDeepEqual(a.field, c.field);
});

test("missing readings are a visible minority kept apart from the network", () => {
  const story = buildStory(3000, 7);
  const missing = story.missing.reduce((sum, m) => sum + m, 0) / 3000;
  assert.ok(missing >= 0.08 && missing <= 0.16, `missing ratio ${missing}`);
  const nodes = Array.from({ length: story.nodeCount }, (_, n) => point(story.nodes, n));
  for (let i = 0; i < 3000; i++) {
    const nearest = Math.min(...nodes.map((node) => distance(point(story.system, i), node)));
    if (story.missing[i]) assert.ok(nearest > 0.6, `missing ${i} too close (${nearest})`);
    else assert.ok(nearest <= 0.4, `captured ${i} too far (${nearest})`);
  }
});

test("product points lie on the Build Core modules", () => {
  const story = buildStory(3000, 7);
  for (let i = 0; i < 3000; i++) {
    const [x, y, z] = point(story.product, i);
    const onModule = coreModules.some((m) => Math.abs(x - m.x) <= 0.47 && Math.abs(y - m.y) <= 0.47 && Math.abs(z - m.z) <= 0.47);
    assert.ok(onModule, `product ${i} off core`);
  }
});

test("network edges connect every node", () => {
  const story = buildStory(3000, 7);
  assert.equal(story.nodeCount, 24);
  assert.equal(story.edges.length % 2, 0);
  const used = new Set<number>();
  for (const index of story.edges) {
    assert.ok(index < story.nodeCount);
    used.add(index);
  }
  assert.equal(used.size, story.nodeCount);
});

test("scan order is normalised field position", () => {
  const story = buildStory(3000, 7);
  assert.ok(story.scanOrder.every((s) => s >= 0 && s <= 1));
  assert.equal(Math.min(...story.scanOrder), 0);
  assert.equal(Math.max(...story.scanOrder), 1);
});

test("heroProgress completes the story within the first 35% of the hero", () => {
  assert.equal(heroProgress(0, 600), 0);
  assert.equal(heroProgress(120, 600), 0);
  assert.ok(Math.abs(heroProgress(-105, 600) - 0.5) < 1e-9);
  assert.equal(heroProgress(-210, 600), 1);
  assert.equal(heroProgress(-900, 600), 1);
  assert.equal(heroProgress(-10, 0), 1);
});
