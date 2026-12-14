# Cinematic Scroll Portfolio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the existing portfolio into a cinematic, scroll-driven experience: a live 3D hero that morphs Field → System → Product, scroll reveals, card→case view transitions, fine-pointer micro-interactions and three UI fixes.

**Architecture:** Revive the retired lazy Three.js runtime (`src/lib/scene/scene-runtime.ts`) as a particle-morph scene driven by hero scroll progress; mount it only on home routes over the existing hero photo, which stays as the static fallback. Reveals use the vanilla `motion` API from one client component that only hides content after JS marks `<html class="motion-ready">`. Project navigation uses React's `ViewTransition` (exported by Next's bundled React) with per-slug shared names.

**Tech Stack:** Next.js 16.3 App Router, React 19 (Next-bundled), TypeScript, three 0.185, motion 12, Playwright + axe, Node 22 `node:test` with `--experimental-strip-types` for pure-geometry unit tests.

**Spec:** `docs/superpowers/specs/2026-12-14-cinematic-scroll-design.md`

## Global Constraints

- No scroll-jacking: never `preventDefault` on wheel/touch, no pinning, no smooth-scroll libraries.
- `prefers-reduced-motion: reduce` → no canvas, no reveal hiding, no view transitions, no magnetic/tilt; static design as today.
- Without JS or WebGL, all content is visible; hero photo `/media/portfolio/builder.webp` remains the fallback.
- Scene chunk ≤ 180 000 bytes gzip; all JS < 1 500 000 bytes gzip; 0 downloaded models/textures.
- Particles: ~3 000 desktop, ~1 200 mobile (`innerWidth < 768`); ≤ 80 draw calls; DPR caps from `scenePolicy`.
- Stage ranges on hero progress p∈[0,1]: field [0, .3), system [.3, .65), product [.65, 1].
- Magnetic offset ≤ 6 px; tilt ≤ 6°; both only under `(hover: hover) and (pointer: fine)`.
- Reveal durations 300–700 ms.
- No changes to copy, routes, locales, flagship selection or claims. EN/ES/PT behave identically.
- Lab perf on 390×844 throttled profile: CLS ≤ baseline + .02 and ≤ .1; LCP ≤ baseline × 1.1 and ≤ 4000 ms.

## Review Focus

1. Fast scroll from top to bottom before the scene chunk loads → no errors, scene attaches at correct stage when scrolled back up (test in Task 2).
2. Browser back from a case page to home mid-transition → home renders with hero visible and scene re-attached, no stuck `::view-transition` overlay (test in Task 4).
3. Language switch on home (EN→ES) → scene persists or re-attaches once; exactly one canvas (test in Task 2).
4. Reduced-motion toggled while on page → canvas hidden, revealed-hidden content becomes visible (test in Task 3).
5. Keyboard user tabbing to a not-yet-revealed card → card is visible when focused (test in Task 3).

---

### Task 0: Record baseline lab metrics

**Files:**
- Create: `verification-output/baseline-lab.json` (gitignored output; numbers copied into the spec's "Verificación" section)
- Modify: `docs/superpowers/specs/2026-12-14-cinematic-scroll-design.md`

- [ ] **Step 1:** On current branch head (before code changes), `npm run build` then `npx playwright test tests/scene.spec.ts -g "lab performance" --trace off` with `reuseExistingServer`. Expected: PASS; attachment `lab-performance` written.
- [ ] **Step 2:** Copy `lcp`, `cls`, `domElements` into the spec under a "Línea base (2026-12-14)" bullet.
- [ ] **Step 3:** Commit: `docs: record lab baseline before cinematic work`.

### Task 1: Morph geometry model (pure, unit-tested)

**Files:**
- Create: `src/lib/scene/morph-model.ts`
- Create: `tests/unit/morph-model.test.ts`
- Modify: `package.json` (script `"test:unit": "node --experimental-strip-types --test tests/unit/*.test.ts"`), `.github/workflows/*` quality job (add `npm run test:unit` after build), `playwright.config.ts` (`testIgnore: ['unit/**']`)

**Interfaces:**
- Consumes: `coreModules` from `./core-model` (relative import, no `@/` alias, so Node can run it).
- Produces:
  - `type Stage = "field" | "system" | "product"`
  - `stageFor(progress: number): Stage`
  - `stageBlend(progress: number): { field: number; system: number; product: number }` — weights sum to 1, smoothstep cross-fade width .08 around .3 and .65.
  - `buildMorphTargets(count: number, seed: number): { field: Float32Array; system: Float32Array; product: Float32Array; edges: Uint16Array; nodeCount: number }` — each position array length `count*3`; `system` places particles on/around `nodeCount` (=24) network nodes; `edges` pairs of node indices (each node connected to its 2–3 nearest); `product` places particles on the surfaces of the 27 `coreModules` cubes (half-size .46). Deterministic for a given seed (mulberry32).

- [ ] **Step 1: Write failing tests** in `tests/unit/morph-model.test.ts` using `node:test` + `node:assert/strict`:
  - `stageFor(0)==="field"`, `stageFor(.29)==="field"`, `stageFor(.3)==="system"`, `stageFor(.649)==="system"`, `stageFor(.65)==="product"`, `stageFor(1.4)==="product"`, `stageFor(-1)==="field"`.
  - `stageBlend(p)` sums to 1 (±1e-6) for p in 0..1 step .01; `stageBlend(0).field===1`; `stageBlend(1).product===1`; `stageBlend(.475).system===1`.
  - `buildMorphTargets(3000, 7)`: arrays length 9000; no NaN; same seed → identical arrays; different seed → different `field`.
  - every `product` point lies within .5 of some `coreModules` center on each axis (|dx|,|dy|,|dz| ≤ .47 after a 1.0 scale).
  - `edges.length % 2 === 0`, all indices < `nodeCount`, and each node appears in ≥ 1 edge.
- [ ] **Step 2:** `npm run test:unit` → FAIL (module not found).
- [ ] **Step 3:** Implement `morph-model.ts`. Field = points in an ellipsoid (radii 4.2, 2.6, 3) with slight clustering; system = node positions on a loose sphere radius 2.6 plus jitter .12 per particle around its node; product = random cube-surface samples.
- [ ] **Step 4:** `npm run test:unit` → PASS.
- [ ] **Step 5:** Commit `feat(scene): deterministic field/system/product morph targets`.

### Task 2: Morph scene runtime + hero integration (PROTOTYPE MILESTONE)

**Files:**
- Modify: `src/lib/scene/scene-runtime.ts` (replace box-only render with morph scene; keep lifecycle, quality ladder, context-loss, dispose)
- Modify: `src/lib/scene/core-model.ts` (`scenePolicy` add `particlesDesktop: 3000, particlesMobile: 1200`)
- Modify: `src/components/scene/portfolio-scene.tsx` (mount only when a `[data-scene-slot]` exists; keyed so language switch re-attaches)
- Modify: `src/i18n/pages/home.tsx` (hero: add `<div className="cinema-scene-slot" data-scene-slot data-scene-stage="field" aria-hidden="true"/>`; pipeline items get `data-stage="field|system|product"`), `src/components/shell/root-document.tsx` (render `<PortfolioScene/>` after `<SiteHeader/>`)
- Modify: `src/styles/components/cinematic-portfolio.css` (slot: right 55% desktop, full-bleed behind copy at opacity .55 under 760px; `.cinema-hero[data-scene-ready=true] .hero-background{opacity:.18}` transition 1.2s; `.cinema-pipeline [data-active=true]` copper highlight), `src/styles/motion.css` (keep `.scene-runtime{display:none}` under reduced motion)
- Modify: `tests/scene.spec.ts`, `scripts/payload-budget.mjs`

**Interfaces:**
- Consumes: Task 1 exports.
- Produces (DOM contract used by tests and Task 3):
  - host `.scene-runtime` with `data-quality`, `data-frames`, `data-draw-calls`, `data-particles`.
  - slot `[data-scene-slot]` with `data-scene-ready="true|false"` and `data-scene-stage="field|system|product"` (also set when STATIC, from scroll, so legend works without WebGL).
  - `.cinema-hero` gets `data-scene-ready` mirrored for the photo-dim CSS.
  - pipeline `[data-stage]` items get `data-active="true"` for the current stage.

- [ ] **Step 1: Rewrite `tests/scene.spec.ts`** (keep the lab test, change its canvas expectation to `toBeLessThanOrEqual(1)` and add CLS/LCP vs. baseline constants from Task 0):
  - `home renders the live 3D hero` — desktop `/`: `canvas` count 1; `[data-scene-slot]` reaches `data-scene-ready="true"`; `data-scene-stage="field"`; h1 text unchanged; `.cinema-project` count 3.
  - `scroll morphs field → system → product` — scroll to 40% of hero height → stage `system` and `[data-stage=system][data-active=true]`; to 80% → `product`; back to 0 → `field`.
  - `fast scroll before scene loads recovers` — `page.goto('/')`, immediately `window.scrollTo(0, document.body.scrollHeight)`, wait 1s, scroll to 0 → ready `true`, stage `field`, no `pageerror`.
  - `language switch keeps exactly one canvas` — `/` → click ES → `/es`: canvas count 1, ready `true`.
  - `mobile 3D sits behind copy without overflow` — 390×844: canvas 1, `data-particles="1200"`, primary CTAs visible and clickable (`elementFromPoint` at CTA center is the CTA or its child), overflow ≤ 1.
  - `reduced motion shows the static hero` — emulate reduce: canvas 0, `.hero-background` visible with computed opacity > .9.
  - `non-home routes have no canvas` — `/systems`, `/about`: canvas 0.
- [ ] **Step 2: Update `scripts/payload-budget.mjs`**: require `scene.length >= 1` and `sceneGzip <= 180_000`, else throw with the measured number.
- [ ] **Step 3:** `npm run build && npm run test:budget && npx playwright test tests/scene.spec.ts --trace off` → FAIL (no canvas; budget throws "scene missing").
- [ ] **Step 4: Implement runtime.** One `Points` with `ShaderMaterial` (attributes `aField`, `aSystem`, `aProduct`, `aSeed`; uniforms `uBlend: vec3`, `uTime`, `uPointer: vec2`, `uPixelRatio`, colors copper `#edaa79` and steel `#a6b0ab`); vertex mixes the three targets by `uBlend`, adds field-only drift `sin(uTime+aSeed)*.04` and pointer repulsion (radius .9, strength .35, desktop only); additive blending, round soft points. `LineSegments` from `edges` with opacity `uBlend.y*.55`. The 27 module meshes (existing materials) scale in with `uBlend.z` (0→1, ease-out). Progress = `clamp(-rect.top / (rect.height*.9), 0, 1)` of the hero section (slot's closest `.cinema-hero`), smoothed toward target at .1/frame. Keep render loop running while visible (field drift needs continuous frames) but cap to rAF and stop when offscreen/hidden. Write `data-scene-stage` on slot via `stageFor`, only when it changes. Stage attribute must also update in STATIC mode via a scroll listener in `portfolio-scene.tsx`.
- [ ] **Step 5:** Re-run Step 3 commands → PASS. Also `npm run lint && npm run typecheck`.
- [ ] **Step 6: Prototype evidence.** Screenshots (deviceScaleFactor 2) of desktop at p=0/.45/.85 and mobile at p=0, plus a ~6 s scroll video (Playwright `recordVideo`) into the session scratchpad; send to Eduardo.
- [ ] **Step 7:** Commit `feat(scene): live field→system→product hero` and push.
- [ ] **Step 8: STOP — wait for Eduardo's feedback on the prototype before Task 3.**

### Task 3: Scroll reveals

**Files:**
- Create: `src/components/motion/reveal-runtime.tsx` (client, renders null)
- Modify: `src/components/shell/root-document.tsx` (mount `<RevealRuntime/>`), `src/i18n/pages/home.tsx` and `src/i18n/pages/systems.tsx` (add `data-reveal="lines|media|stagger"` attributes), `src/styles/motion.css`
- Test: `tests/reveal.spec.ts`

**Interfaces:**
- Consumes: none from Task 2 beyond layout.
- Produces: `<html class="motion-ready">` set by `RevealRuntime` only when reduced motion is not requested; `[data-reveal]` elements get `data-revealed="true"` once animated. CSS hides `[data-reveal]:not([data-revealed])` only under `.motion-ready`.

- [ ] **Step 1: Write `tests/reveal.spec.ts`:**
  - `sections reveal on scroll` — `/`: `.cinema-deeper [data-reveal]` initially lacks `data-revealed`; after `scrollIntoViewIfNeeded` → `data-revealed="true"` and computed opacity `1` within 1.5 s.
  - `no JS keeps everything visible` — `javaScriptEnabled:false`: every `[data-reveal]` has computed opacity `1`.
  - `reduced motion never hides content` — emulate reduce: `html` lacks `motion-ready`; all `[data-reveal]` opacity 1; toggling reduce → `no-preference` → reduce at runtime removes `motion-ready` and leaves content visible.
  - `keyboard focus reveals unrevealed cards` — Tab until a `.cinema-mini-project` is focused (without scrolling programmatically) → it is `data-revealed="true"` and opacity 1.
  - `case page reveals work in ES` — `/es/systems/placaclara`: scroll to `#evidence` → its `[data-reveal]` revealed.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3: Implement** with `inView(selector, cb, { margin: "0px 0px -10% 0px" })` from `motion` and `animate` (lines: per-line `y: 24→0, opacity 0→1`, 600 ms, `--ease`; media: `clipPath inset(8% 0 8% 0 round 3px)→inset(0)` + `scale 1.04→1`, 700 ms; stagger: children 60 ms apart, 400 ms). Also reveal on `focusin`. Re-scan on pathname change.
- [ ] **Step 4:** Run tests + full `npm test` → PASS.
- [ ] **Step 5:** Commit `feat(motion): scroll reveals with no-JS and reduced-motion safety`.

### Task 4: Card → case view transitions

**Files:**
- Create: `src/components/motion/project-transition.tsx` (exports `ProjectMedia` and `ProjectTitle` wrappers)
- Modify: `src/i18n/pages/home.tsx` (flagship background image + h2, deeper card art + h3), `src/i18n/pages/systems.tsx` (catalog cards and case hero `ProjectIdentity` + h1), `src/styles/motion.css` (`::view-transition-group(*){animation-duration:.55s;animation-timing-function:var(--ease)}`; reduced motion → `animation:none`)
- Possibly modify: `next.config.ts` (create with `experimental: { viewTransition: true }` if Next requires it)
- Test: `tests/transition.spec.ts`

**Interfaces:**
- Produces: `ProjectMedia({ slug, children })` and `ProjectTitle({ slug, children })` — wrap children in React `ViewTransition` with `name={`project-media-${slug}`}` / `project-title-${slug}`. Only one element per name may be rendered per page (home renders deeper cards for slugs not in flagships, so no duplicates).

- [ ] **Step 1: Write `tests/transition.spec.ts`:**
  - `flagship card opens case` — `/` click PlacaClara "View project" → URL `/systems/placaclara`, h1 `PlacaClara`, no `pageerror`.
  - `shared names exist on both ends` — on `/` an element with computed `view-transition-name` `project-title-placaclara` exists; on `/systems/placaclara` too.
  - `back returns cleanly` — after opening the case, `page.goBack()` → h1 is home title, `[data-scene-slot]` ready `true` within 3 s, no element matching `::view-transition` lingering (`document.getAnimations().length` settles to ≤ scene/reveal count after 1 s; assert hero h1 visible and clickable).
  - `unsupported browser navigates normally` — `addInitScript(() => { delete Document.prototype.startViewTransition })` → clicking card still navigates.
  - `localized pt` — `/pt` click AutoPulse → `/pt/systems/autopulse`.
- [ ] **Step 2:** Run → FAIL (no names).
- [ ] **Step 3: Implement** with `import { ViewTransition } from "react"`. If the build reports it unavailable, add `next.config.ts` with `experimental.viewTransition`; if still unavailable, fall back to a `TransitionLink` client component calling `document.startViewTransition(() => router.push(href))` and setting `style.viewTransitionName` — tests stay the same.
- [ ] **Step 4:** Run tests + full `npm test` → PASS.
- [ ] **Step 5:** Commit `feat(motion): card to case view transitions`.

### Task 5: Magnetic buttons and image tilt

**Files:**
- Create: `src/components/motion/pointer-effects.tsx` (client, renders null; event delegation on `document`)
- Modify: `src/components/shell/root-document.tsx`, `src/styles/motion.css`
- Test: `tests/pointer.spec.ts`

**Interfaces:**
- Produces: `.button.primary` and `.cinema-hero .button` get CSS vars `--mx/--my` (px); `.cinema-product-preview, .cinema-phone-preview, .cinema-mini-project` get `--rx/--ry` (deg). CSS applies `translate(var(--mx),var(--my))` / `perspective(900px) rotateX(var(--rx)) rotateY(var(--ry))`.

- [ ] **Step 1: Write `tests/pointer.spec.ts`:**
  - `primary button follows pointer within 6px` — hover near right edge of "Explore the work" → parsed `--mx` in (0, 6]; mouse leave → returns to 0 within 400 ms.
  - `cards tilt within 6deg` — hover corner of a `.cinema-mini-project` → |`--rx`|, |`--ry`| ≤ 6 and ≠ 0.
  - `touch devices get no effects` — context with `hasTouch:true, isMobile:true`: tap card → `--mx`/`--rx` unset.
  - `reduced motion disables effects` — emulate reduce → vars unset after hover.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement (rAF-throttled `pointermove`, guarded by `matchMedia("(hover: hover) and (pointer: fine)")` and reduced-motion). **Step 4:** Tests + full suite → PASS. **Step 5:** Commit `feat(motion): magnetic buttons and image tilt`.

### Task 6: UI fixes

**Files:**
- Modify: `src/components/shell/site-header.tsx`, `src/styles/components/shell.css`, `src/styles/layout.css` (paper section), `src/i18n/pages/home.tsx` (mini-art)
- Create: `src/components/systems/mini-art.tsx` (client; `<Image>` with `onError` → renders `SystemArtifact`)
- Test: add to `tests/experience.spec.ts`

- [ ] **Step 1: Tests:**
  - `CV nav item is one control` — `nav#primary-navigation` link with accessible name `CV` count 1; its bounding box contains the arrow glyph (single inline element, `white-space:nowrap`); no nav child whose text is only `↓`.
  - `broken project image falls back to artifact` — `page.route('**/drive.google.com/**', r => r.abort())` → every `.cinema-mini-art` contains `img` that loaded (`naturalWidth>0`) or a `.system-artifact` svg; no broken img.
  - `paper section enters with a gradient edge` — `/systems/placaclara`: `#evidence` computed `background-image` contains `linear-gradient`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement (nav: wrap label+arrow in one `<span className="nav-cv">`, nowrap; paper: `background: linear-gradient(to bottom, var(--carbon) 0, var(--paper) 120px)` with top padding compensation — keep text contrast AA; mini-art: client fallback). **Step 4:** PASS incl. axe. **Step 5:** Commit `fix(ui): single CV nav item, softer paper edge, image fallback`.

### Task 7: Full verification and PR

- [ ] **Step 1:** `npm run lint && npm run typecheck && npm run build && npm run test:budget && npm run test:unit && npm test -- --trace off` → all PASS; record scene gzip and lab LCP/CLS vs. Task 0 baseline.
- [ ] **Step 2:** Final screenshots (desktop/mobile, EN/ES) and scroll video; send to Eduardo.
- [ ] **Step 3:** Push and open PR `feat/cinematic-scroll-3d` → `main` with evidence table (budget, lab metrics, test counts). Do not merge.
