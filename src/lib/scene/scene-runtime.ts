import {
  AdditiveBlending, AmbientLight, BoxGeometry, BufferAttribute, BufferGeometry, Color, DirectionalLight, Group, Line, LineBasicMaterial,
  LineDashedMaterial, LineLoop, LineSegments, Mesh, MeshStandardMaterial, OctahedronGeometry, OrthographicCamera, Points, Scene,
  ShaderMaterial, SRGBColorSpace, Vector3, WebGLRenderer,
} from "three";
import { coreModules, scenePolicy } from "./core-model";
import { buildStory, readHeroProgress, stageBlend } from "./morph-model";

export interface SceneRuntime { attach(slot: HTMLElement | null): void; dispose(): void; }
type Quality = "BALANCED" | "LOW" | "STATIC";

const HALF = 4.4;
const COPPER = new Color(0xedaa79);
const STEEL = new Color(0xa6b0ab);
const GAP = new Color(0x7d8a96);
const WARM = new Color(0xf0e3d4);

const pointsVertex = /* glsl */ `
attribute vec3 aField; attribute vec3 aSystem; attribute vec3 aProduct;
attribute float aMissing; attribute float aScan; attribute float aSeed;
uniform vec3 uBlend; uniform float uCaptured; uniform float uScanLine; uniform float uTime;
uniform vec3 uPointer; uniform float uPointerOn; uniform float uPixelRatio; uniform float uSize;
uniform vec3 uCopper; uniform vec3 uSteel; uniform vec3 uGap; uniform vec3 uWarm;
varying vec3 vColor; varying float vAlpha;
void main() {
  vec3 drift = vec3(sin(uTime * .6 + aSeed * 6.283), cos(uTime * .5 + aSeed * 12.1), sin(uTime * .4 + aSeed * 3.7)) * .05;
  vec3 product = mix(aProduct, aSystem, aMissing);
  vec3 pos = aField * uBlend.x + aSystem * uBlend.y + product * uBlend.z + drift * (uBlend.x + .35 * uBlend.y);
  vec3 away = pos - uPointer;
  float reach = smoothstep(.9, 0., length(away));
  pos += normalize(away + 1e-4) * reach * .35 * uPointerOn * uBlend.x;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.);

  float captured = max(step(aScan, uCaptured), 1. - uBlend.x);
  float scan = smoothstep(.05, 0., abs(aScan - uScanLine)) * uBlend.x;
  float flicker = .45 + .35 * sin(uTime * 3. + aSeed * 40.);
  vec3 live = mix(mix(uSteel, uCopper, captured), uWarm, uBlend.z);
  vColor = mix(live, uGap, aMissing) + scan * .35;
  vAlpha = mix(mix(.5, .95, max(captured, scan)), .32 * flicker, aMissing);
  gl_PointSize = uSize * uPixelRatio * (1. + scan * .8) * mix(1., .8, aMissing);
}`;
const pointsFragment = /* glsl */ `
varying vec3 vColor; varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - .5);
  if (d > .5) discard;
  gl_FragColor = vec4(vColor, smoothstep(.5, .1, d) * vAlpha);
}`;
const edgesVertex = /* glsl */ `
attribute float aT; attribute float aOffset; varying float vT; varying float vOffset;
void main() { vT = aT; vOffset = aOffset; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const edgesFragment = /* glsl */ `
uniform float uOpacity; uniform float uTime; uniform vec3 uColor; varying float vT; varying float vOffset;
void main() {
  float pulse = smoothstep(.12, 0., abs(fract(uTime * .35 + vOffset) - vT));
  gl_FragColor = vec4(uColor, uOpacity * (.35 + pulse * .65));
}`;

export function createScene(host: HTMLDivElement): SceneRuntime {
  const canvas = document.createElement("canvas");
  canvas.className = "cinema-scene-canvas";
  // Probe before constructing Three.js so unsupported WebGL keeps the photo hero.
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" });
  if (!context) return { attach() { host.dataset.quality = "STATIC"; host.dataset.reason = "WEBGL_UNAVAILABLE"; }, dispose() {} };
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const camera = new OrthographicCamera(-4.4, 4.4, 4.4, -4.4, .1, 50);
  camera.position.set(7, 5.4, 7); camera.lookAt(0, 0, 0);
  const light = new DirectionalLight(0xf2eee3, 4); light.position.set(2, 7, 4); scene.add(light);
  const rim = new DirectionalLight(0xb8d7ee, 2); rim.position.set(-5, 2, -3); scene.add(rim);
  scene.add(new AmbientLight(0xd5dfd5, 1.6));
  const group = new Group(); scene.add(group);

  const count = scenePolicy.particles;
  const story = buildStory(count, 7);
  host.dataset.particles = String(count);

  // Particles: one geometry, three targets.
  const pointsGeometry = new BufferGeometry();
  pointsGeometry.setAttribute("position", new BufferAttribute(story.field, 3));
  pointsGeometry.setAttribute("aField", new BufferAttribute(story.field, 3));
  pointsGeometry.setAttribute("aSystem", new BufferAttribute(story.system, 3));
  pointsGeometry.setAttribute("aProduct", new BufferAttribute(story.product, 3));
  pointsGeometry.setAttribute("aMissing", new BufferAttribute(Float32Array.from(story.missing), 1));
  pointsGeometry.setAttribute("aScan", new BufferAttribute(story.scanOrder, 1));
  pointsGeometry.setAttribute("aSeed", new BufferAttribute(Float32Array.from({ length: count }, (_, i) => (i * 0.61803) % 1), 1));
  const pointsMaterial = new ShaderMaterial({
    vertexShader: pointsVertex, fragmentShader: pointsFragment, transparent: true, depthWrite: false, blending: AdditiveBlending,
    uniforms: {
      uBlend: { value: new Vector3(1, 0, 0) }, uCaptured: { value: 0 }, uScanLine: { value: 0 }, uTime: { value: 0 },
      uPointer: { value: new Vector3(99, 99, 99) }, uPointerOn: { value: 0 }, uPixelRatio: { value: 1 }, uSize: { value: 3.8 },
      uCopper: { value: COPPER }, uSteel: { value: STEEL }, uGap: { value: GAP }, uWarm: { value: WARM },
    },
  });
  const points = new Points(pointsGeometry, pointsMaterial);
  points.frustumCulled = false;
  group.add(points);

  // System: network edges with travelling pulses.
  const edgeCount = story.edges.length / 2;
  const edgePositions = new Float32Array(edgeCount * 6);
  const edgeT = new Float32Array(edgeCount * 2);
  const edgeOffset = new Float32Array(edgeCount * 2);
  for (let e = 0; e < edgeCount; e++) {
    const a = story.edges[e * 2], b = story.edges[e * 2 + 1];
    edgePositions.set(story.nodes.subarray(a * 3, a * 3 + 3), e * 6);
    edgePositions.set(story.nodes.subarray(b * 3, b * 3 + 3), e * 6 + 3);
    edgeT.set([0, 1], e * 2);
    edgeOffset.fill((e * 0.37) % 1, e * 2, e * 2 + 2);
  }
  const edgesGeometry = new BufferGeometry();
  edgesGeometry.setAttribute("position", new BufferAttribute(edgePositions, 3));
  edgesGeometry.setAttribute("aT", new BufferAttribute(edgeT, 1));
  edgesGeometry.setAttribute("aOffset", new BufferAttribute(edgeOffset, 1));
  const edgesMaterial = new ShaderMaterial({
    vertexShader: edgesVertex, fragmentShader: edgesFragment, transparent: true, depthWrite: false, blending: AdditiveBlending,
    uniforms: { uOpacity: { value: 0 }, uTime: { value: 0 }, uColor: { value: COPPER } },
  });
  const edges = new LineSegments(edgesGeometry, edgesMaterial);
  group.add(edges);

  // Gaps: missing readings are fenced off, never merged into the network.
  const ringPoints = Array.from({ length: 49 }, (_, i) => { const a = (i / 48) * Math.PI * 2; return new Vector3(Math.cos(a) * .62, Math.sin(a) * .62, 0); });
  const ringGeometry = new BufferGeometry().setFromPoints(ringPoints);
  const ringMaterial = new LineDashedMaterial({ color: GAP, dashSize: .08, gapSize: .07, transparent: true, opacity: 0 });
  const ring = new LineLoop(ringGeometry, ringMaterial);
  ring.computeLineDistances();
  ring.position.set(...story.gapCenter);
  ring.quaternion.copy(camera.quaternion);
  group.add(ring);

  // Product: the Build Core, and one beam to the decision it enables.
  const moduleGeometry = new BoxGeometry(.93, .93, .93);
  const metal = new MeshStandardMaterial({ color: 0x74827b, metalness: .72, roughness: .32, transparent: true });
  const alternate = new MeshStandardMaterial({ color: 0x9da79f, metalness: .65, roughness: .38, transparent: true });
  const copper = new MeshStandardMaterial({ color: 0xe3a170, emissive: 0x6c3114, emissiveIntensity: .35, metalness: .6, roughness: .3, transparent: true });
  const modules = coreModules.map((m) => {
    const mesh = new Mesh(moduleGeometry, m.core ? copper : m.index % 3 === 0 ? alternate : metal);
    mesh.position.set(m.x, m.y, m.z); mesh.scale.setScalar(.001); group.add(mesh); return mesh;
  });
  const decision = new Vector3(...story.decision);
  const beamStart = new Vector3(.95, 1.25, -.95);
  const beamGeometry = new BufferGeometry().setFromPoints([beamStart, beamStart.clone()]);
  const beamMaterial = new LineBasicMaterial({ color: COPPER, transparent: true, opacity: 0 });
  const beam = new Line(beamGeometry, beamMaterial);
  group.add(beam);
  const markerGeometry = new OctahedronGeometry(.22);
  const marker = new Mesh(markerGeometry, copper);
  marker.position.copy(decision); marker.scale.setScalar(.001); group.add(marker);

  // Field: a scan line sweeps the readings; what it crosses is captured.
  let minX = Infinity, maxX = -Infinity;
  for (let i = 0; i < count; i++) { minX = Math.min(minX, story.field[i * 3]); maxX = Math.max(maxX, story.field[i * 3]); }
  const scanGeometry = new BufferGeometry().setFromPoints([new Vector3(0, -2.4, 0), new Vector3(0, 2.4, 0)]);
  const scanMaterial = new LineBasicMaterial({ color: COPPER, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false });
  const scanLine = new Line(scanGeometry, scanMaterial);
  group.add(scanLine);

  // Every object stays in the scene (product parts at near-zero scale) and every program is compiled
  // up front, so reaching a new stage never compiles shaders or uploads buffers mid-scroll.
  let compiled = false;
  void renderer.compileAsync(scene, camera).catch(() => undefined).then(() => { compiled = true; request(); });

  let slot: HTMLElement | null = null;
  let hero: HTMLElement | null = null;
  let decisionLabel: HTMLElement | null = null;
  let gapLabel: HTMLElement | null = null;
  let frame = 0, rendered = 0, slowFrames = 0, start = performance.now();
  let visible = false, lost = false, disposed = false;
  let quality: Quality = "BALANCED";
  let progress = 0, target = 0;
  let pointerX = 0, pointerY = 0, currentX = 0, currentY = 0, pointerInside = false;
  let sizeKey = "";
  const pointerWorld = new Vector3();
  const projected = new Vector3();
  const resize = new ResizeObserver(() => { size(); request(); });
  const intersection = new IntersectionObserver((entries) => { visible = entries.some((entry) => entry.isIntersecting); if (visible) request(); else cancel(); });

  function cancel() { cancelAnimationFrame(frame); frame = 0; }
  function setReady(ready: boolean) {
    if (slot) slot.dataset.sceneReady = String(ready);
    if (hero) hero.dataset.sceneReady = String(ready);
  }
  function size() {
    if (!slot || disposed) return;
    const rect = slot.getBoundingClientRect();
    const dpr = quality === "LOW" ? 1 : Math.min(devicePixelRatio || 1, scenePolicy.desktopDpr);
    const key = `${Math.round(rect.width)}:${Math.round(rect.height)}:${dpr}`;
    if (key === sizeKey || rect.width <= 0 || rect.height <= 0) return;
    sizeKey = key;
    renderer.setPixelRatio(dpr); renderer.setSize(rect.width, rect.height, false);
    pointsMaterial.uniforms.uPixelRatio.value = dpr;
    const aspect = rect.width / rect.height;
    camera.left = -HALF * aspect; camera.right = HALF * aspect;
    frameCamera();
  }
  /** Keep the story centred in the part of the hero still on screen (below the sticky header). */
  function frameCamera() {
    if (!slot) return;
    const rect = slot.getBoundingClientRect();
    const header = document.querySelector(".site-header")?.getBoundingClientRect().bottom ?? 0;
    const top = Math.max(rect.top, header), bottom = Math.min(rect.bottom, innerHeight);
    const band = Math.max(1, bottom - top);
    const shiftPx = (top + band / 2) - (rect.top + rect.height / 2);
    const fit = Math.min(1, Math.max(.62, band / Math.min(rect.height, innerHeight)));
    const half = HALF / fit, shift = shiftPx * (2 * HALF / rect.height);
    // Sit the story a little left of the slot centre, clear of the caption column on the right.
    const aspect = rect.width / rect.height, shiftX = .1 * 2 * half * aspect;
    camera.top = half + shift; camera.bottom = -half + shift;
    camera.left = -half * aspect + shiftX; camera.right = half * aspect + shiftX;
    camera.updateProjectionMatrix();
  }
  function readScroll() {
    if (!hero) return;
    target = readHeroProgress(hero);
  }
  function request() {
    if (!compiled || !slot || !visible || document.hidden || lost || disposed || quality === "STATIC") return;
    if (!frame) frame = requestAnimationFrame(render);
  }
  function placeLabel(label: HTMLElement | null, point: Vector3, opacity: number) {
    if (!label || !slot) return;
    projected.copy(point).applyMatrix4(group.matrixWorld).project(camera);
    const x = (projected.x + 1) / 2 * slot.clientWidth, y = (1 - projected.y) / 2 * slot.clientHeight;
    label.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    label.style.opacity = opacity.toFixed(3);
  }
  function render(now: number) {
    frame = 0;
    if (!slot || !visible || document.hidden || lost || disposed || quality === "STATIC") return;
    const before = performance.now();
    const time = (now - start) / 1000;
    progress += (target - progress) * .1;
    if (Math.abs(target - progress) < .0005) progress = target;
    const blend = stageBlend(progress);
    frameCamera();
    const fieldLocal = Math.min(1, progress / .3);
    const u = pointsMaterial.uniforms;
    u.uBlend.value.set(blend.field, blend.system, blend.product);
    u.uTime.value = time;
    u.uCaptured.value = fieldLocal;
    // At rest the scan line keeps sweeping (collecting); once scrolling it follows the story.
    u.uScanLine.value = fieldLocal > .01 ? fieldLocal : (time * .12) % 1.2 - .1;
    scanLine.position.x = minX + u.uScanLine.value * (maxX - minX);
    scanMaterial.opacity = blend.field * (u.uScanLine.value > 0 && u.uScanLine.value < 1 ? .55 : 0);
    edgesMaterial.uniforms.uOpacity.value = blend.system * .55 + blend.product * .12;
    edgesMaterial.uniforms.uTime.value = time;
    ringMaterial.opacity = (blend.system + blend.product) * .7;

    const build = Math.max(0, Math.min(1, (blend.product - .2) / .8));
    const grown = 1 - Math.pow(1 - build, 3);
    modules.forEach((mesh) => { mesh.scale.setScalar(Math.max(.001, grown)); });
    [metal, alternate, copper].forEach((material) => { material.opacity = grown; });
    const reach = Math.max(0, Math.min(1, (progress - .75) / .2));
    const end = beamGeometry.attributes.position as BufferAttribute;
    end.setXYZ(1, beamStart.x + (decision.x - beamStart.x) * reach, beamStart.y + (decision.y - beamStart.y) * reach, beamStart.z + (decision.z - beamStart.z) * reach);
    end.needsUpdate = true;
    beamMaterial.opacity = reach;
    marker.scale.setScalar(reach > .95 ? 1 : .001);
    marker.rotation.y = time * .8;

    currentX += (pointerX - currentX) * .08; currentY += (pointerY - currentY) * .08;
    group.rotation.y = currentX * .22 + Math.sin(time * .15) * .04 * blend.field;
    group.rotation.x = currentY * .1;
    group.updateMatrixWorld();
    if (pointerInside) {
      pointerWorld.set(pointerX * 2, -pointerY * 2, 0).unproject(camera);
      const direction = camera.getWorldDirection(new Vector3());
      pointerWorld.addScaledVector(direction, -pointerWorld.dot(direction));
      group.worldToLocal(pointerWorld);
      u.uPointer.value.copy(pointerWorld);
    }
    u.uPointerOn.value += ((pointerInside ? 1 : 0) - u.uPointerOn.value) * .1;

    renderer.render(scene, camera);
    placeLabel(decisionLabel, decision, reach > .95 ? 1 : 0);
    placeLabel(gapLabel, new Vector3(story.gapCenter[0], story.gapCenter[1] - .85, story.gapCenter[2]), Math.min(1, blend.system + blend.product));

    if (rendered === 0) setReady(true);
    host.dataset.quality = quality; host.dataset.frames = String(++rendered);
    host.dataset.drawCalls = String(renderer.info.render.calls); host.dataset.dpr = String(renderer.getPixelRatio());
    const cost = performance.now() - before;
    host.dataset.frameCostMs = cost.toFixed(2);
    slowFrames = cost > 28 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
    if (slowFrames > 12) {
      slowFrames = 0;
      if (quality === "BALANCED") { quality = "LOW"; sizeKey = ""; size(); }
      else { quality = "STATIC"; setReady(false); canvas.style.opacity = "0"; host.dataset.quality = "STATIC"; return; }
    }
    frame = requestAnimationFrame(render);
  }

  const onScroll = () => { readScroll(); };
  const onPointer = (event: PointerEvent) => {
    if (!slot || event.pointerType === "touch") return;
    const r = slot.getBoundingClientRect();
    pointerInside = event.clientX >= r.left && event.clientX <= r.right && event.clientY >= r.top && event.clientY <= r.bottom;
    pointerX = pointerInside ? (event.clientX - r.left) / r.width - .5 : 0;
    pointerY = pointerInside ? (event.clientY - r.top) / r.height - .5 : 0;
  };
  const onVisibility = () => { if (document.hidden) cancel(); else request(); };
  const onContextLost = (event: Event) => { event.preventDefault(); lost = true; cancel(); setReady(false); canvas.style.opacity = "0"; host.dataset.quality = "STATIC"; };
  const onContextRestored = () => { lost = false; rendered = 0; canvas.style.opacity = ""; request(); };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("pointermove", onPointer, { passive: true });
  document.addEventListener("visibilitychange", onVisibility);
  canvas.addEventListener("webglcontextlost", onContextLost);
  canvas.addEventListener("webglcontextrestored", onContextRestored);

  return {
    attach(next) {
      if (slot === next) { request(); return; }
      cancel();
      if (slot) { setReady(false); resize.unobserve(slot); intersection.unobserve(slot); }
      canvas.remove();
      slot = next; hero = next?.closest<HTMLElement>(".cinema-hero") ?? next; visible = false; sizeKey = "";
      if (!next) return;
      decisionLabel = next.querySelector(".cinema-decision-label");
      gapLabel = next.querySelector(".cinema-gap-label");
      next.prepend(canvas);
      readScroll(); progress = target; start = performance.now(); rendered = 0;
      size(); resize.observe(next); intersection.observe(next);
    },
    dispose() {
      disposed = true; cancel(); resize.disconnect(); intersection.disconnect();
      removeEventListener("scroll", onScroll); removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("webglcontextlost", onContextLost); canvas.removeEventListener("webglcontextrestored", onContextRestored);
      [pointsGeometry, edgesGeometry, ringGeometry, moduleGeometry, beamGeometry, markerGeometry, scanGeometry].forEach((g) => g.dispose());
      [pointsMaterial, edgesMaterial, ringMaterial, metal, alternate, copper, beamMaterial, scanMaterial].forEach((m) => m.dispose());
      renderer.dispose(); renderer.forceContextLoss(); canvas.remove(); setReady(false);
    },
  };
}
