# Portfolio — professional engineering portfolio

## Status and truth

| Field | Value |
| --- | --- |
| Repo + branch | `Em3rc0d/em3rc0d-portfolio` · feature branch from current `main` |
| Live URL | `https://em3rc0d-portfolio.vercel.app` |
| Host | Vercel; merge to `main` is a production release |
| Standards applied | Frontend Bible v1.0 · UI/UX Standard v1.4 · Story UI Framework v1.2 |
| Current release status | REDESIGN CANDIDATE / NOT YET PRODUCTION |

## Brief

- **Story:** a recruiter, engineering leader or potential client needs to understand Eduardo's engineering level quickly; the portfolio should expose a small set of systems and the evidence behind them before asking the visitor to inspect deeper material.
- **Audience:** technical recruiters, engineering leaders, founders and collaborators.
- **Primary journey:** identity → selected evidence → engineering practice → supporting systems → profile → contact.
- **Real content:** existing project records, bounded evidence claims, CV, portrait, public case studies and profile links.
- **Not available:** fabricated adoption metrics, testimonials, revenue claims or universal performance claims.
- **Constraint:** no visual effect may compete with comprehension or imply engineering maturity by decoration alone.

## Identity

- **Mood:** technical, calm, precise, product-oriented.
- **Signature element:** evidence framing — every flagship states what it demonstrates and the boundary of that evidence.
- **Fonts:** existing local Instrument Sans + IBM Plex Mono.
- **3D decision:** NO on the homepage. Three.js may remain in historical/code paths but is not part of the recruiter-first home experience.

### Excluded aesthetics

- no decorative 3D hero;
- no neon/glow or glassmorphism;
- no oversized empty cards;
- no cinematic imagery as the main proof of engineering capability;
- no tiny metadata below 12px;
- no invented metrics, client logos or testimonials.

## Layout

- max content width: 1200px;
- display/H1 max: 56px desktop, 36px mobile;
- body: 16–18px;
- compact 3-column flagship evidence grid on desktop, stacked below 900px;
- supporting systems use a dense 3×2 grid rather than large cards;
- section spacing: 96px desktop / 48px mobile;
- all primary interactive targets at least 44px high.

## Information architecture

1. Hero: Software Engineer / Full Stack / Applied AI, one value proposition, CV and contact.
2. Selected evidence: PlacaClara, AutoPulse, ECHO.
3. Engineering practice: design before code, bounded AI orchestration, truthful state, evidence-based release.
4. Supporting systems: six compact entries.
5. Profile: role, experience, current work and education.
6. Contact.

## Claims boundary

- PlacaClara may be described as a production product.
- AutoPulse may expose physical QA evidence but does not claim public release certification.
- ECHO may expose the controlled Docker MVP while preserving its open field-robustness boundary.
- Supporting projects inherit their canonical system records; the homepage does not strengthen them.

## Responsive and accessibility

- one `h1`, semantic sections, native links;
- 320px minimum width without horizontal overflow;
- no text below 12px; body remains 16px on mobile;
- visible focus remains inherited from global shell rules;
- reduced motion removes non-essential transitions;
- external LinkedIn/GitHub links keep explicit destinations and safe rel attributes.

## Verification

This branch is not production authority until its preview and repository checks pass. Required before merge:

| Check | Status |
| --- | --- |
| Vercel preview build | PASS — `ce8ac39`, preview READY |
| TypeScript / build | PASS — Portfolio CI |
| Portfolio CI / browser suite | PASS — Portfolio CI + V2 Experience Quality |
| 320 / 375 / 768 / 1024 / 1440 visual review | PASS — Playwright screenshots inspected at 320 / 768 / 1440 |
| reduced motion / keyboard / contrast | PASS — browser suite; initial 4.22:1 metadata defect corrected before acceptance |
| production smoke after merge | NOT_APPLICABLE until release |

The prior cinematic/Three.js experiment is historical and not design authority for this candidate.


## Candidate acceptance — 2026-12-18

Exact accepted head before documentation closeout: `ce8ac394cf5d2ebe265520b822168cdcf98683ad`.

Observed gates:

- Portfolio CI: PASS (lint, typecheck, build).
- V2 Experience Quality: PASS (payload, unit, responsive, WCAG 2.2 AA, no-JS/i18n, interaction, release smoke).
- Vercel preview: READY.
- Browser screenshots inspected at 1440, 768 and 320 px: hierarchy, density and responsive stacking accepted.
- First browser run correctly failed on a 4.22:1 profile metadata contrast defect and stale cinematic i18n selectors; both were corrected before acceptance.
- Homepage global Three.js runtime removed from the shell; the new home exposes zero canvas elements.

Production remains unchanged until this PR is merged to `main`.
