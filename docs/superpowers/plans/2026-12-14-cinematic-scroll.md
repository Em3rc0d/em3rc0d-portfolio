# Cinematic Hero Prototype Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A desktop-only 3D hero whose three scroll states each tell part of the story — Field collects a signal, System organizes it (gaps kept visible), Product converges to the Build Core and points to a DECISION — with a comparable static version and evidence to decide whether to keep it.

**Architecture:** Revive the retired lazy Three.js runtime (`src/lib/scene/scene-runtime.ts`) as a particle-morph scene driven by hero scroll progress. Mount it only on home routes, over the existing hero photo, which stays as the static/mobile/fallback rendering. Geometry and stage logic live in a pure module unit-tested with Node's built-in runner.

**Tech Stack:** Next.js 16.3 App Router, React 19, TypeScript, three 0.185, Playwright + axe, Node 22 `node:test` with `--experimental-strip-types`.

**Spec:** `docs/superpowers/specs/2026-12-14-cinematic-scroll-design.md`

## Global Constraints

- No scroll-jacking: no `preventDefault` on wheel/touch, no pinning.
- Scene only when `(min-width: 761px) and (hover: hover) and (pointer: fine)`, no reduced motion, and no `scene=off` query param; otherwise no canvas and the current photo hero.
- h1, lead and the three CTAs are server-rendered, never hidden or covered by the scene (slot is `pointer-events:none`, sits right of the copy column).
- Stage ranges on hero progress p∈[0,1]: field [0,.3), system [.3,.65), product [.65,1].
- Captions (exact copy) — EN: "Raw signal: scattered, noisy, incomplete." / "Organized: sources connected, gaps kept visible." / "A decision you can act on — and what is still unknown." ES: "Señal cruda: dispersa, ruidosa, incompleta." / "Organizada: fuentes conectadas, vacíos visibles." / "Una decisión accionable, y lo que aún no se sabe." PT: "Sinal bruto: disperso, ruidoso, incompleto." / "Organizado: fontes conectadas, lacunas visíveis." / "Uma decisão acionável — e o que ainda não se sabe."
- Scene chunk ≤ 180 000 bytes gzip; all JS < 1 500 000 gzip; 0 models/textures; ~3 000 particles; ≤ 80 draw calls.
- Lab (390×844 throttled, existing test): CLS ≤ .1 and ≤ baseline + .02; LCP ≤ 4000 ms and ≤ baseline × 1.1. Desktop scripted scroll: no long task > 100 ms attributable to the run.
- No other copy, route, locale, flagship or claim changes. PR targets `develop`, draft, not merged.

## Review Focus

1. Fast scroll to the bottom before the scene chunk loads → no page errors; scrolling back up shows the correct stage (Task 2 test).
2. Language switch EN→ES on home → exactly one canvas, ES caption (Task 2 test).
3. Window resized from desktop to < 761 px → scene detaches (canvas hidden), photo visible; back to desktop → re-attaches (Task 2 test).
4. Open a case from home and browser-back → h1 visible, scene ready again (Task 2 test).
5. WebGL unavailable → photo hero, captions still follow scroll (Task 2 test via `addInitScript` stubbing `getContext('webgl2')` to null).

---

### Task 0: Baseline

- [ ] **Step 1:** On the current head, `npm run build`, start `npx next start -p 3000`, run `npx playwright test tests/scene.spec.ts -g "lab performance" --trace off`. Expected PASS.
- [ ] **Step 2:** Save LCP/CLS/DOM numbers into the spec as "Línea base". Commit `docs: record lab baseline`.

### Task 1: Story geometry model (pure)

**Files:** Create `src/lib/scene/morph-model.ts`, `tests/unit/morph-model.test.ts`. Modify `package.json` (`"test:unit": "node --experimental-strip-types --test tests/unit/*.test.ts"`), `playwright.config.ts` (`testIgnore: ['unit/**']`), CI quality workflow (add `npm run test:unit`).

**Interfaces (Produces):**
- `type Stage = "field" | "system" | "product"`
- `stageFor(progress: number): Stage`
- `stageBlend(progress: number): { field: number; system: number; product: number }` — sums to 1; smoothstep cross-fade half-width .04 around .3 and .65.
- `buildStory(count: number, seed: number): Story` where `Story = { field: Float32Array; system: Float32Array; product: Float32Array; missing: Uint8Array; scanOrder: Float32Array; nodes: Float32Array; edges: Uint16Array; nodeCount: number; decision: [number, number, number] }`.
  - `missing[i]=1` for ~12% of particles (gaps); in `system` they sit in a separate "gap" cluster beside the network, not on nodes.
  - `scanOrder[i]` ∈ [0,1] = normalized field x-position (when the scan line captures it).
  - `nodes` = 24 node centers; `edges` = pairs, each node linked to its 2–3 nearest.
  - `product` = samples on the 27 `coreModules` cube surfaces (half-size .46); `decision` = point at (+3.2, .4, 0).
  - Deterministic (mulberry32 seed). Imports `./core-model` relatively.

- [ ] **Step 1: Failing tests** (`node:test`, `assert/strict`): stage boundaries (`0,.29→field`, `.3,.649→system`, `.65,1.4→product`, `-1→field`); blend sums to 1 for p in 0..1 step .01, `stageBlend(0).field===1`, `stageBlend(.475).system===1`, `stageBlend(1).product===1`; `buildStory(3000,7)` arrays length 9000, no NaN, deterministic per seed, different seeds differ; missing ratio within [.08,.16]; non-missing `system` points within .4 of some node; missing `system` points farther than .6 from every node; every `product` point within .47 on each axis of some module center; `edges` even length, indices < 24, every node used.
- [ ] **Step 2:** `npm run test:unit` → FAIL (module missing).
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npm run test:unit` → PASS.
- [ ] **Step 5:** Commit `feat(scene): story geometry for field/system/product`.

### Task 2: Scene runtime and hero integration

**Files:** Modify `src/lib/scene/scene-runtime.ts`, `src/lib/scene/core-model.ts` (`scenePolicy.particles: 3000`), `src/components/scene/portfolio-scene.tsx`, `src/components/shell/root-document.tsx` (mount `<PortfolioScene/>`), `src/i18n/pages/home.tsx` (slot + captions + `data-stage` on pipeline items), `src/styles/components/cinematic-portfolio.css`, `tests/scene.spec.ts`, `scripts/payload-budget.mjs`.

**Interfaces:**
- Consumes: Task 1 exports.
- Produces (DOM contract):
  - Slot `<div class="cinema-scene-slot" data-scene-slot aria-hidden="true">` in `.cinema-hero`, desktop right ~50% of the hero, hidden < 761px.
  - Hero section attributes: `data-scene-ready="true|false"`, `data-scene-stage="field|system|product"` (stage updated from scroll even when no WebGL).
  - Captions: `<p class="cinema-stage-caption" data-caption="field|system|product">` ×3 inside the hero; CSS shows the one matching `data-scene-stage` (field visible by default without JS).
  - Pipeline items `[data-stage]` styled active via `.cinema-hero[data-scene-stage=X] [data-stage=X]`.
  - Host `.scene-runtime` keeps `data-quality`, `data-frames`, `data-draw-calls`; adds `data-particles`.
  - `.cinema-hero[data-scene-ready=true] .hero-background { opacity: .22 }` with 1.2 s transition; the left shade gradient stays so h1 contrast is unchanged.

- [ ] **Step 1: Rewrite `tests/scene.spec.ts`** (keep lab test; change its `canvasCount` expectation to `0` — it runs at 390 px, where the scene is off — and add baseline LCP/CLS bounds):
  - `desktop hero is readable and actionable before and with the scene` — `/`: h1 text unchanged and visible immediately after `domcontentloaded`; then `[data-scene-ready=true]` within 8 s; canvas count 1; `elementFromPoint` at h1 center and at each CTA center returns that element or a descendant; caption `field` visible.
  - `scroll tells field → system → product` — scroll to .45 and .85 of hero height: `data-scene-stage` system/product, matching caption visible and others hidden, `[data-stage=X]` has active copper color; back to 0 → field.
  - `fast scroll before load recovers` — scroll to bottom right after goto, wait 1 s, scroll to top → ready, stage field, no `pageerror`.
  - `language switch keeps one canvas` — `/` → ES link → `/es`: canvas 1, ES field caption text.
  - `open a case and return home` — click PlacaClara "View project" → h1 `PlacaClara`, canvas 0; `goBack()` → home h1 visible, ready true.
  - `resize detaches and re-attaches` — 1440→600 px: canvas hidden or absent, `.hero-background` opacity > .9; →1440: ready true.
  - `static modes have no canvas` — 390×844, reduced motion, `/?scene=off`, `/systems`, `/about`: canvas 0; `.hero-background` visible on home variants.
  - `no WebGL keeps photo and captions` — init script making `getContext('webgl2')` return null: canvas 0, scroll still changes stage.
  - `scroll stays smooth` — desktop: install a `longtask` observer, `requestAnimationFrame` interval recorder; scroll by 120 px every 50 ms to the end of the projects section; attach `{p50, p95, max, longTasks}`; assert no long task > 100 ms.
- [ ] **Step 2: Budget:** `scripts/payload-budget.mjs` requires ≥ 1 scene chunk and `sceneGzip ≤ 180_000`.
- [ ] **Step 3:** `npm run build && npm run test:budget; npx playwright test tests/scene.spec.ts --trace off` → FAIL.
- [ ] **Step 4: Implement.**
  - `portfolio-scene.tsx`: eligibility = media query above && !reduced motion && `!new URLSearchParams(location.search).has("scene", "off")`; listen to media changes (attach/detach). Independent scroll listener (passive, rAF-throttled) writes `data-scene-stage` on `.cinema-hero` via `stageFor` for every visitor with JS.
  - Runtime: one `Points` with `ShaderMaterial` — attributes `aField`, `aSystem`, `aProduct`, `aMissing`, `aScan`, `aSeed`; uniforms `uBlend vec3`, `uScan float` (field-local progress 0→1 across [0,.3)), `uTime`, `uPointer vec2`, `uPixelRatio`. Field: drift `sin(uTime+aSeed)*.04`; a particle is "captured" (copper, larger) when `aScan < uScan`, else steel `#a6b0ab` dim; missing particles flicker at low alpha in all stages. System: `LineSegments` of `edges` with opacity `uBlend.y*.5` plus a moving pulse (`fract(uTime*.4+edgeOffset)` bright segment, done in shader via per-vertex param); missing particles go to the gap cluster drawn with a dashed ring (`LineLoop`, dashed material) around it. Product: 27 module meshes scale in with `uBlend.z`; a beam `Line` from core to `decision` grows with `uBlend.z`, ending at a small copper octahedron. Pointer: gentle group rotation (existing smoothing) plus field-only repulsion radius .9. Progress = `clamp(-heroRect.top / (heroRect.height * .9), 0, 1)` smoothed .1/frame. Render continuously while visible; stop when offscreen/hidden; keep quality ladder.
  - The DECISION text label is HTML (`.cinema-decision-label`, aria-hidden), positioned by projecting `decision` to screen in the runtime, visible only in product stage.
- [ ] **Step 5:** Step 3 commands → PASS; `npm run lint && npm run typecheck && npm run test:unit`; full `npm test -- --trace off` → PASS (fix any existing test that asserted no WebGL on desktop, keeping its intent for mobile).
- [ ] **Step 6:** Commit `feat(scene): field→system→product story hero (desktop)`.

### Task 3: Comparison evidence and draft PR

- [ ] **Step 1:** Screenshots (deviceScaleFactor 2) at 1440×900: `/?scene=off` and `/` at p=0, .45, .85; mobile 390×844 `/`. ~8 s scroll videos of both variants (Playwright `recordVideo`). Save in the session scratchpad; send to Eduardo.
- [ ] **Step 2:** Record scene gzip, lab LCP/CLS vs. baseline, scroll p95/long tasks in the PR body.
- [ ] **Step 3:** Push; open **draft** PR `feat/cinematic-scroll-3d` → `develop`. Do not merge.
