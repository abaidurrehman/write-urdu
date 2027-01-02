# WriteUrdu — Canonical Active Backlog

**Status:** Active  
**Last reconciled against code + Product Pulse/GSC evidence:** 2026-09-13
**Purpose:** One source of truth for work that is still genuinely open.

The previous long-form backlog is preserved at [`archive/snapshots/BACKLOG-2026-08-30-pre-reconciliation.md`](archive/snapshots/BACKLOG-2026-08-30-pre-reconciliation.md). Completed implementation contracts remain in [`archive/`](archive/README.md).

## Governance

1. Runtime code + regression tests are authoritative for shipped behaviour.
2. This backlog contains only work with a real remaining decision, acceptance gate or implementation slice.
3. `specs/README.md` is the current contract registry.
4. Protect established English-letter → Urdu behavior, ranking URLs, mobile usability and Core Web Vitals.
5. Search Console + AdSense + Product Pulse evidence may reorder growth work; feature enthusiasm does not outrank measured user behavior.
6. Keep active writing/creation surfaces ad-light; monetize around the task, not inside it.
7. **`WU-PLAT-002H` is the current P0 product/UX roadmap gate. Do not start another major unrelated feature until its first-value, reopened mobile-editor acceptance, continuation, CTA-arbitration and referral-continuity gates are materially underway and the backlog is re-reviewed from post-change evidence.**
8. Security, legal, production reliability and external acceptance work are not blocked by that scope freeze.

---

# NOW — P0

## P0.1 — Core Activation & Feature Discovery

**Spec:** [`WU-PLAT-002H`](WU-PLAT-002H-core-activation-feature-discovery.md)  
**State:** Active — founder-priority roadmap gate.  
**Evidence:** [`docs/WU-CORE-ACTIVATION-EVIDENCE-2026-08-30.md`](../docs/WU-CORE-ACTIVATION-EVIDENCE-2026-08-30.md) + [`docs/WU-MOBILE-ACTIVATION-EVIDENCE-2026-09-03.md`](../docs/WU-MOBILE-ACTIVATION-EVIDENCE-2026-09-03.md)

Why it is first:

- 1,000 measured zero-character writing-summary sessions require first-value diagnosis rather than assumption;
- Basic/Rich/Voice/Stylish represent about 92.7% of measured product visits;
- Rich Editor engagement is 85.1% and should be the natural substantial-writing escalation;
- Voice adoption is strong in Rich (20.5%) but extremely low in Basic (~0.2%), suggesting discovery/input-choice friction;
- PDF + Word are 82.9% of exports and should be promoted after value rather than as a pre-value command wall;
- Share loop currently shows 8 reader CTA clicks → 0 referred starts, pointing to post-click continuity/telemetry;
- Card Studio activates users (40 canvas edits) but only 3 exports, so acquisition expansion must wait for completion diagnosis;
- direct user feedback on 2026-09-03 says mobile visitors can struggle to spot the editing area;
- the 2026-09-04 GSC export shows mobile is **67.3% of search impressions (148,783 impressions)**, mobile average position is stronger than desktop (6.43 vs 8.66), and the export predates the Gate B2 implementation;
- latest-14-day impressions are **+60.0%** vs the preceding 14 days, increasing the value of fixing activation before broadening acquisition.

Execution gates:

### P0.1A — First-value measurement

- [x] Validate `writer eligible/visible → focus → first input → first successful Urdu → depth → first outcome`.
- [x] Split at minimum by mobile/desktop, workspace and input mode.
- [x] Distinguish true pre-input loss from non-writing intent/telemetry classification; do not call every zero-char visit abandonment.
- [x] Add continuation and Share-referral destination-ready/meaningful-start measurement.
- [x] Add/validate Card Studio completion funnel.
- [x] Fix misleading dashboard `rate` labels that can exceed 100% because repeated events are used as numerators.

### P0.1B — Basic Writer E0/E1 simplification

**Owner:** revised [`WU-PLAT-004`](WU-PLAT-004-basic-writer-command-toolbar.md)

- [x] Empty state is dominated by simple input choices + writer, not a disabled Share/export command wall.
- [x] Preserve intent language: `English to Urdu Typing`, simple conversion example, no technical acquisition jargon.
- [x] Present `English letters → Urdu`, `Type Urdu directly`, and `Speak Urdu` coherently.
- [x] Reveal Copy/Continue after useful text without interrupting first success.
- [x] Retire duplicate/superseded Basic action UI rather than layering another toolbar.
- [x] Mobile first screen keeps input choice + writer primary.

**Historical note:** this broad simplification shipped. Its mobile acceptance is no longer considered sufficient because fresh direct user feedback reports that the editor remains hard to spot on mobile. The P0.1B2 gate below reopened mobile acceptance without undoing the shipped command-surface work.

### P0.1B2 — Mobile editor visibility & keyboard repair

**Owner:** [`WU-PLAT-002H-MOBILE-ACTIVATION-REPAIR.md`](WU-PLAT-002H-MOBILE-ACTIVATION-REPAIR.md)  
**Acceptance:** [`WU-PLAT-002H-MOBILE-ACCEPTANCE-MATRIX.md`](WU-PLAT-002H-MOBILE-ACCEPTANCE-MATRIX.md)  
**Evidence:** [`docs/WU-MOBILE-ACTIVATION-EVIDENCE-2026-09-03.md`](../docs/WU-MOBILE-ACTIVATION-EVIDENCE-2026-09-03.md)

**State:** M2 Basic Writer first-viewport implementation shipped 2026-09-03; M3 focus/keyboard + M4 Rich Editor hierarchy shipped 2026-09-04. A reproduced 375x667 visibility regression was repaired on 2026-09-09 and the full focused browser matrix passed; medium-laptop task-first fold acceptance was also repaired under the existing V3 visual-quality gate. Remaining work is post-release evidence and real-device/manual closeout — not another speculative redesign.

- [ ] Reconcile a comparable mobile **Product Pulse first-value** baseline around the release. The 2026-09-04 GSC export is a pre-repair acquisition baseline, not an activation substitute. Blocking gap fixed 2026-09-04 (`9c50e85`): `product_hourly_device_metrics` rollup ships mobile-tagged `writer_first_input`/`writer_eligible` counters; deployed same day, data collection started at deploy. Item stays open until post-deploy mobile volume is enough to reconcile (see P0.1G 7-day window).
- [x] Audit actual DOM/runtime-injected content before the editable surface on `/` and `/urdu-editor` during M2–M4 implementation.
- [ ] Reconcile retained baseline screenshots at 360x800, 375x667, 390x844 and 412x915 where evidence is incomplete.
- [x] On `/`, expose the real writer in the initial visual viewport without requiring scroll or panel discovery.
- [x] Enforce the mobile acceptance floors: >=160 CSS px usable editor at 375x667 and >=220 CSS px on required >=800px-tall viewports.
- [x] Demote/move promotional, duplicate hero/action, export/help or other UI that displaced first value on the repaired routes.
- [x] Keep English-letter, direct-Urdu and Voice choices compact; Voice reuses the unified Voice platform.
- [x] Do not autofocus on load merely to improve activation metrics.
- [x] Ship mobile focus/visual-viewport resilience without forced-scroll loops.
- [x] Make the editor visually unmistakable without a broad rebrand.
- [x] Apply equivalent first-action hierarchy to `/urdu-editor` while preserving TinyMCE, exports, handoff and draft protection.
- [x] Audit `/urdu-keyboard`; fix only reproduced violations.
- [x] Preserve `eligible → visible → focus → first input → first Urdu → first outcome` instrumentation by route/device; verify release-marker comparability for closeout.
- [ ] Verify bounded time-to-first-input measurement or add it if no equivalent aggregate exists.
- [ ] Complete real-device/manual iOS Safari and Android Chrome closeout where available.
- [ ] Hold a stable post-change measurement window after 2026-09-04 and record Keep / Iterate / Rollback.

**Measurement discipline:** mobile Search CTR (2.66% in the pre-repair export) and the `english to urdu typing` CTR opportunity are acquisition evidence owned with `WU-SEO-CTR-001`. They do not prove landing-page UX causality. Gate B2 closes on Product Pulse first-value activation + viewport/manual acceptance + guardrails.

**Gate rule:** do not intensify major homepage/SERP acquisition experiments until the shipped mobile writer entry experience has a stable post-change review. Do not churn M2–M4 from pre-release GSC numbers.

### P0.1C — Contextual continuation

- [x] Maximum three visible continuation actions.
- [x] Promote Basic → Rich for substantial writing with safe state transfer.
- [x] Promote PDF/Word for substantial writing based on observed output usage.
- [x] Measure recommendation → click → destination ready → meaningful start, not click alone.
- [x] No private text inspection for recommendation logic.

### P0.1D — Growth CTA arbitration

**Related:** `WU-GROWTH-002`, `WU-COMMUNITY-001`, `WU-SHARE-001`

**State:** Shared runtime arbitration and Product Pulse diagnostics shipped 2026-09-06 and were reconciled against runtime/tests on 2026-09-09. The remaining growth decision is post-change evidence, not another competing prompt layer.

- [x] One growth request at a time: Keep vs Share vs Publish.
- [x] Substantial unsaved writing normally prioritizes `Keep this writing`.
- [x] Normal task commands remain available without signup.
- [x] Signed-in users never see account-acquisition copy.
- [x] Distinguish `Share link` from `Publish to Urdu Writers`.
- [x] Community publishing appears only when eligible/appropriate and not stacked with a higher-priority request.

### P0.1E — Share/referral continuity

**State:** Transport, aggregate counters and Product Pulse stages are shipped; explicit reader-to-destination browser acceptance is still open and remains the next P0 acceptance slice.

- [ ] Trace reader CTA → destination response → referral/handoff recognized → workspace ready → first creation input → meaningful start.
- [ ] Verify `Use this text` restores public text where promised without putting content in URL.
- [ ] Verify `Create your own` opens the correct ready workspace.
- [ ] Do not increase CTA prominence merely because referred starts are zero; current tiny sample already shows high CTA click-through.

### P0.1F — Card Studio completion

**State:** Completion funnel instrumentation is shipped in Product Pulse; diagnosis and any Quick-path experiment remain open. Acquisition expansion stays blocked until the completion evidence is understood.

- [x] Instrument visit → role/preset → content → canvas edit → export attempt → export complete.
- [ ] Diagnose the drop before redesigning.
- [ ] If complexity is implicated, test an outcome-first Quick path (`what are you making? → text → preset → preview → Download`).
- [ ] Keep Advanced capability available.
- [ ] **No major Card Studio acquisition expansion before this gate.**

### P0.1G — Post-change review

- [ ] Capture at least a 7-day comparison where volume supports it; use longer windows for low-volume Card/community flows.
- [ ] Include the reopened mobile first-value/viewport release marker in the review.
- [ ] Record keep / iterate / rollback decisions.
- [ ] Reorder this backlog from Product Pulse + GSC + current AdSense evidence before ending the feature-breadth freeze.

Supporting contracts:

- [`WU-PLAT-002H-IMPLEMENTATION-CHECKLIST.md`](WU-PLAT-002H-IMPLEMENTATION-CHECKLIST.md)
- [`WU-PLAT-002H-METRICS-CONTRACT.md`](WU-PLAT-002H-METRICS-CONTRACT.md)
- [`WU-PLAT-002H-UX-STATE-MATRIX.md`](WU-PLAT-002H-UX-STATE-MATRIX.md)
- [`WU-PLAT-002H-ACCEPTANCE-SCENARIOS.md`](WU-PLAT-002H-ACCEPTANCE-SCENARIOS.md)
- [`WU-PLAT-002H-MOBILE-ACTIVATION-REPAIR.md`](WU-PLAT-002H-MOBILE-ACTIVATION-REPAIR.md)
- [`WU-PLAT-002H-MOBILE-ACCEPTANCE-MATRIX.md`](WU-PLAT-002H-MOBILE-ACCEPTANCE-MATRIX.md)
- [`WU-PLAT-002H-SCOPE-FREEZE.md`](WU-PLAT-002H-SCOPE-FREEZE.md)

## P0.2 — Mature-domain growth baseline and authority/revenue map

**Spec:** [`WU-GROWTH-001`](WU-GROWTH-001-search-adsense-growth-system.md)  
**State:** Active commercial control plane; runs in parallel with P0.1 because the founder target is $5/day AdSense.

- [ ] Create useful AdSense URL/custom channels.
- [ ] Configure Auto-ads page exclusions/excluded areas around active workspaces. _2026-10-15 production evidence: in-page Auto Ads render inside `/`'s hero (`.editor-page-intro`, `.home-account-hero-layout`) and inside `section.wu-basic-command-surface`; the editor starts at 852–1056 px on 375–390 px phones vs 459–556 px locally without ads. This is the largest current first-screen defect and needs the account-side fix in `docs/WU-MOBILE-ADSENSE-CORE-WRITE-PAGE-EXCLUSIONS-2026-08-19.md`. See `docs/audits/ux-seo-ai-2026-10-15/`._
- [ ] Capture a comparable current post-restoration baseline by earnings/page RPM/pageviews/country/device/format where available.
- [ ] Finish the full GSC query/page/country/device opportunity map using the current exports.
- [ ] Join query → route → page type → observed/proxy RPM.
- [ ] Calculate required monetizable pageviews/day for $5/day from **observed** RPM, not an assumed RPM.
- [ ] Re-rank defend / near-win / CTR / expand / consolidate / observe / reject opportunities.

Commercial guardrail: an ad experiment is not a win if task completion, accidental-click safety, mobile UX or CWV materially worsens.

## P0.3 — Production SEO verification

- [ ] Smoke-test homepage English-letter-to-Urdu typing in production.
- [ ] Validate important JSON-LD.
- [ ] Confirm `/llms.txt`, `/robots.txt`, `/sitemap.xml` and `/.well-known/security.txt` are reachable.
- [ ] Request recrawl for established authority routes after meaningful changes.
- [ ] Complete production source-view spot checks.
- [ ] Coordinate mobile first-screen changes with `WU-SEO-CTR-001`; do not repeatedly rewrite metadata while experiments are unmeasured.

## P0.4 — Community staged-launch acceptance

**Spec:** [`WU-COMMUNITY-001`](WU-COMMUNITY-001-moderated-urdu-writing-publishing.md)  
**State:** A–F shipped; public discovery is live as of 2026-08-30.

Human/product gates:

- [ ] Review Community Guidelines / Terms wording before broad promotion.
- [ ] Decide eventual ad-density policy for community reading pages.
- [ ] Verify production rollback flags/toggles.
- [ ] Coordinate writer-prompt timing with P0.1D; do not add independent competing publish banners.

## P0.5 — Voice platform acceptance closeout

**Specs:** `WU-VOICE-PLAT-001`, `WU-VOICE-PLAT-001D`, `WU-GROWTH-003`

- [ ] Preserve the shipped unified Voice engine; Basic Writer activation must reuse it.
- [ ] Complete short-form demonstration assets only when scheduled.
- [ ] Keep dedicated keyword expansion under Search Console evidence gates.
- [ ] Under P0.1, improve discovery/measurement and understand Voice failures before broad promotion.

## P0.7 — InPage↔Unicode Developer API & npm package (founder-directed P0.1-freeze exception)

**Specs:** [`WU-API-001`](WU-API-001-inpage-unicode-developer-api.md), [`WU-API-001A`](../docs/WU-API-001A-INPAGE-UNICODE-NPM-BETA-IMPLEMENTATION-PLAN-2026-09-06.md)
**Skill:** `.claude/skills/wu-inpage-unicode-api/SKILL.md`
**State:** Planned; explicitly approved 2026-09-06 as an exception to rule 7 because it is additive-only against the already-shipped `WU-TOOLS-EXPANSION-005` engine, has negligible compute cost, and does not touch any `WU-PLAT-002H`-owned file or surface.

- [ ] Phase A — publish `@write-urdu/inpage-unicode` npm package (no server, no cost).
- [ ] Phase B — ship beta API route (`/api/v1/inpage-unicode/convert`) behind a single shared secret.
- [ ] Add cross-sell link on the existing `/tools/inpage-unicode-converter/` page only.
- [ ] Hold real API keys/quota/billing/docs-portal work until Phase A/B show real external usage.

**Guardrail:** if implementation ever requires touching a Basic/Rich Editor, mobile-activation, or telemetry file, stop — the isolation assumption behind this exception has broken and the work must be re-filed under normal backlog review.

## P0.8 — Pakistan Everyday Billing Toolkit Slice 1 (founder-directed P0.1-freeze exception)

**Spec:** [`WU-BILL-001`](WU-BILL-001-pakistan-everyday-billing-toolkit.md)
**Architecture:** [`WU-BILL-001-ARCHITECTURE-CONTRACT.md`](WU-BILL-001-ARCHITECTURE-CONTRACT.md)
**Execution:** [`WU-BILL-001-IMPLEMENTATION-CHECKLIST.md`](WU-BILL-001-IMPLEMENTATION-CHECKLIST.md)
**State:** Slice 0 shipped 2026-09-12 (`fa248a9`, #180). Slice 1 explicitly approved 2026-09-12 as an exception to rule 7: it builds an isolated `/urdu-bill-generator` route reusing no `WU-PLAT-002H`-owned file and does not touch `/urdu-invoice-generator` or any protected invoice file. Founder-directed release-gate exception recorded 2026-09-12: nav-link and public promotion approved ahead of P0.1 gate close, on the same isolation basis as the rest of this exception (no `WU-PLAT-002H`-owned file touched to add the link; Tools nav group item and sitemap/registry entries only).

- [x] Slice 1 — standalone `/urdu-bill-generator` route, Bill mode only, local preview, print/PDF output, content-free telemetry (see implementation checklist Slice 1).
- [x] Public promotion/nav link approved 2026-09-12 as a separate release-gate exception (see State above): added to the Tools nav group (`js/outcome-navigation.js`), `sitemap.xml`, `write-urdu-sitemap.html`, `llms.txt`, `docs/WU-PUBLIC-PAGE-REGISTRY.csv` and `changelog.html`; `seo.config.js` flipped to `indexable: true`.
- [ ] Invoice regression tests must remain green; no protected invoice file may change.

**Guardrail:** if implementation ever requires touching a Basic/Rich Editor, mobile-activation, invoice-protected, or telemetry-allowlist file beyond an additive route registration, stop — the isolation assumption behind this exception has broken and the work must be re-filed under normal backlog review.

## P0.9 — Card design family indexing and cross-linking (founder-directed P0.1-freeze exception)

**Specs:** [`WU-CARD-GALLERY-001`](WU-CARD-GALLERY-001-live-urdu-card-gallery.md), [`WU-CARD-GALLERY-001-ARCHITECTURE-CONTRACT.md`](WU-CARD-GALLERY-001-ARCHITECTURE-CONTRACT.md)
**Skill:** `skills/wu-card-gallery-001/SKILL.md`
**State:** Founder-directed exception recorded 2026-09-13 to the P0.1F Card Studio completion gate: `/urdu-card-studio`, `/urdu-card-gallery` and `/urdu-cards` become indexable and cross-linked ahead of the P0.1F diagnosis, on the basis that each page owns a distinct, non-cannibalizing intent:

- `/urdu-card-studio` — full editor / primary creation acquisition owner (unchanged, already indexed, `priority: .92`).
- `/urdu-card-gallery` — "compare your own Urdu text live across many designs" (distinct from the editor; no text input exists on Card Studio's landing intent).
- `/urdu-cards` — "browse ready-made/pre-written Urdu cards" (distinct from both; no live typing, curated content).

- [x] `seo.config.js` flipped `urdu-card-gallery` and `urdu-cards` to `indexable: true` with the distinct titles/descriptions above.
- [x] `docs/WU-PUBLIC-PAGE-REGISTRY.csv` updated to `index`/`yes`/`keep` for both rows.
- [x] `js/outcome-navigation.js` Create group/footer group gained `urdu-card-gallery` and `urdu-cards` entries (single nav source of truth; propagates via `npm run shell:sync`).
- [x] Reciprocal on-page links added between all three routes (not nav-only).
- [x] `js/workspace-journey-registry.js` status flipped from `planned` to `current` for `card-gallery` and `urdu-cards`.
- [x] Post-change Search Console review (28-day export, 2026-10): `/urdu-card-studio` grew to 141 clicks/1,331 impressions (pos 4.49) vs ~126 clicks/2,806 impressions over the prior 3-month window — accelerating, not losing ground. `/urdu-cards` (5 clicks/78 impr) and `/urdu-card-gallery` (3 clicks/50 impr, incl. variants) also grew over the same 28 days vs their prior 3-month totals. All three pages trending up together; zero "card"-containing queries appear in the top 500 site queries for either window, so impressions come from generic/long-tail terms, not competing branded queries. No cannibalization observed — additive, not stolen, volume.

**Guardrail:** this exception covers indexing/nav/cross-linking only. It is not permission to change Card Studio's canvas/export/renderer, to duplicate the background registry, or to add live-canvas-per-preview architecture to the Gallery/Cards pages. If evidence later shows cannibalization, retitle/re-scope rather than de-index without a decision.

## P0.10 — Cards retention programme first release (founder-directed P0.1/P0.1F exception)

**Specs:** [`WU-CARD-RETENTION-001`](WU-CARD-RETENTION-001-card-retention-sharing-engine.md), [`WU-CARD-CONTENT-001A`](WU-CARD-CONTENT-001A-recurring-social-content-library.md), [`WU-CARD-GALLERY-001A`](WU-CARD-GALLERY-001A-social-background-collection-expansion.md)
**State:** Founder-directed implementation exception recorded 2026-09-13. This permits one compact homepage card after the writer, the first recurring-content batch, eight original daily/Jumma backgrounds, shared public-card publishing and the exact Card Studio handoff. It does not close or erase P0.1F.

- [x] Preserve one shared background registry, one ready-made-card registry, one share publisher and one Card Studio renderer.
- [x] Add only one homepage card with exactly Share and Open in Card Studio; keep it after the core writer.
- [x] Add deterministic browser-local morning/daytime/evening/night selection with Friday override.
- [x] Add first source/rights-validated morning/night/Jumma/reflection content batch.
- [x] Add and validate eight original lightweight daily/Jumma backgrounds without removing shipped IDs.
- [ ] Review at least seven days of writer activation, featured-card engagement, Card Studio continuation/export, share reliability and homepage performance before expanding another batch.

**Guardrail:** this exception permits the defined first integrated release only. Favorites, shuffle, homepage filters/carousels, another content/background batch, new card SEO routes or broader Card Studio acquisition still require acceptance evidence and a fresh backlog decision. Writer first-value and Card Studio completion remain guardrail metrics.

## P0.11 — Persona UX review remediation

**Spec:** [`WU-UXR-001`](WU-UXR-001-persona-ux-review-remediation.md)
**State:** Planned 2026-10-10 from a five-persona browser review of `main` at `2e776ec`. Sequencing only; behaviour stays with each slice's owner spec.

- [ ] Slice 0 — verify sandbox-uncertain findings on production (headings, PDF shaping, transliteration, TinyMCE promotion).
- [x] Slice A — regression hotfixes: homepage `<h1>` overwriting 7 pages, InPage→editor link, two runtime errors, card accessible names (A6 dropped as a review false positive). Not frozen (maintenance).
- [x] Slice B1 — failed word/passage conversion now shows the input-mode alert ("not responding … your next word will try again" + Type Urdu directly) and clears on recovery, with zero editor movement. B2 dependency recorded; any provider change routes to `WU-JOURNEY-001B` §B5. Not frozen (reliability).
- [x] Slice C (re-scoped under `WU-PLAT-002H` mobile §15) — fixed the homepage ad sitting between the editor and its own tools, and the duplicated passage-conversion confirmation; C2 not reproducible, C3 superseded by `WU-PLAT-004C`; C1 (D-5), C4 and C6 await a decision or post-release evidence.
- [x] Slice D (inside P0.1F) — card exports keep a couplet's written lines whole, poetry backgrounds default to Nastaliq with Nastaliq line spacing, the accent bar no longer runs off the canvas in white, and untouched text stays inside each background's artwork-free safe area; D5–D6 mobile layout deferred pending Card funnel evidence.
- [ ] E–H follow `WU-JOURNEY-001F`, unified input, `WU-BILL-001` and `WU-JOURNEY-001E` gates; Slice I waits for backlog re-review.
- [ ] Founder decisions D-1 (Send as text vs `WU-PLAT-004A`), D-2 (single-language labels), D-3 (`.docx`), D-4 (transliteration fallback), D-5 (returning-draft visibility).

## P0.12 — Card Studio UX remediation (2026-10-11 field study)

**Spec:** [`WU-UXR-002`](WU-UXR-002-card-studio-ux-remediation.md) · **Checklist/prompts:** [`WU-UXR-002-IMPLEMENTATION-CHECKLIST.md`](WU-UXR-002-IMPLEMENTATION-CHECKLIST.md) · **Evidence:** [`docs/audits/urdu-card-studio-ux-2026-10-11/`](../docs/audits/urdu-card-studio-ux-2026-10-11/01-executive-summary.md)
**State:** Planned 2026-10-11 from an 8-persona browser study of `main` @ `7a14bde` (39 findings, 8 × P1). Continues `WU-UXR-001` Slice D. One slice per PR; tests first.

- [ ] Slice 0 — production verification + harness baseline; WhatsApp preview device check (input to D-UX2-2). _2026-10-11: harness baseline (local) and read-only production runs done; all 8 P1 findings confirmed (001, 003, 004, 005, 008 on production; 002, 006, 012 by code parity). Open: owner Android + iPhone WhatsApp preview check for D-UX2-2._
- [x] Slice A — bidi-safe canvas text (reversed phone numbers). Not frozen (output correctness). _2026-10-11: `isolateBidiRuns` in `card-studio-core.js` wraps Latin and number runs in LTR isolates for measuring and drawing only; stored text and payloads are unchanged. Branch `claude/wu-uxr-002a-bidi`, SW v62._
- [x] Slice B — truthful feedback: real sample text, persistent errors, separate save indicator, label/privacy copy, filename. Not frozen. _2026-10-11: real sample texts per use case, quiet autosave indicator, sticky errors plus a six-second refusal toast, plain publish errors with Download picture, one Roman Urdu status during an outage, convert button under the field (Card Studio and both makers), `urdu-<use case>-<date>.png` filenames. Branch `claude/wu-uxr-002b-feedback`, SW v63._
- [x] Slice C — never overwrite a saved card on hand-off; Recent cards on this device. Not frozen (data loss). _2026-10-11: a hand-off, template link or incoming text starts a new card and the saved card keeps its own id; "Recent cards on this device" (thumbnails, en/ur, local-only note) opens any of the last 20 cards per scope; older cards and their images are pruned. Optional D-UX2-4 line on `/urdu-cards` not done (decision not recorded). Branch `claude/wu-uxr-002c-recent-cards`, SW v64._
- [x] Slice D — legible attribution; no template frame on designer backgrounds. Not frozen (output quality, P0.1F lineage). _2026-10-11: the credit follows the design (colour, Nastaliq, ≥ 0.5 size) and sits inside the safe area; no template motif, frame or accent on designer backgrounds; typing an author switches the credit on; author field visible on both makers. Branch `claude/wu-uxr-002d-attribution`, SW v65._
- [x] Slice E — reachability fixes (step panels sync/scroll, 360 px overflow, skip link). Not frozen (defect/a11y); no hierarchy change. _2026-11-16: the background collection now waits for the Format step, so the text box is the first thing in Content (harness: `#cardText` top 3,102 → 2,060 px on a 360 px phone, visible controls in the workspace 98 → 33); step taps scroll to and focus their panel; no overflow or cut-off toolbar labels at 360–393 px; a skip link reaches the text box; "Back to your writing" shows only when the text came from a writer and returns there. The M-3 rider was already fixed on `main` (fedfe38) and is only guarded by a test here. Branch `claude/wu-uxr-002e-reachability`, SW v76._
- [ ] Slice-1 gate — re-run personas locally + production subset; 7-day Product Pulse; decide D-UX2-1.
- [x] Slice F — consent/manage/dedupe for ready-made "Shareable link" (also homepage featured card: D-UX2-3); personaliser "Get link". Not frozen (privacy). _2026-11-16: a ready-made card asks once per browser (the same answer as Card Studio) before it makes a public page, reuses the link it already made for the same words (checked with HEAD before reuse), lists it under Manage links where it can be deleted, and no longer sends the design name as an author. The personaliser has Get link with the URL and Copy on screen. Homepage featured card asks the same question and keeps its two actions. Rider: `/urdu-cards` picture shares, downloads, links and Card Studio hand-offs are now counted with event names the server already rolls up. `js/share-publish-core.js` is new; Card Studio still keeps its own copy of the same storage keys (follow-up). Branch `claude/wu-uxr-002f-ready-made-consent`, SW v77._
- [x] Slice G — undo for all edits and Reset; photo-aware text; template keeps photo. Not frozen. _2026-11-16: every panel edit is one undo step (typing grouped until a pause or blur, a slider until released, a designer background as one batch); Reset no longer asks and offers Undo, photo included (each upload keeps its own stored image, up to 6 per card); a template or use-case choice keeps an uploaded photo and offers "Use template background"; an upload picks light or dark text from the photo under the text box and the lightest overlay that reaches 4.5:1, unless the person chose a colour; one "Text readability" slider in Quick mode. Branch `claude/wu-uxr-002g-safe-editing`, SW v78._
- [x] Slice H — Send sheet (Picture vs Link; WhatsApp/Facebook links). _2026-11-28: after publishing, the dialog offers WhatsApp, Facebook and Copy link (plain `wa.me` / `facebook.com/sharer` links from `share-publish-core.js`, no third-party script) and keeps Share link primary only where a share sheet exists; "Share image only" is now Send picture with a one-line Picture vs Link chooser in Export (en/ur); the recipient `/s/` page opens the same three routes when there is no share sheet. Branch `claude/wu-uxr-002h-send-sheet`, SW v81._
- [ ] Slice I — lightweight og:image preview. **Needs D-UX2-2.**
- [x] Slice J — remix designer backgrounds ("Edit this design"); Your published cards. Not frozen. _2026-11-28: a card on any of the 55 designer backgrounds is published with `background: {type:'library', id}` (checked against `functions/_lib/card-background-ids.js`, generated from the registry with `npm run card-backgrounds:ids`); a person's own photo is still never sent. Edit this design reapplies the same background, then puts back the card's words, colours, layout and overlay. Manage published links is now Your published cards: a small picture (≤ 8 KB, this device only), the first words, the date, and Make a new version (reopens the card on this device, or the design from its page). Branch `claude/wu-uxr-002j-remix-library`, SW v82._
- [x] Slice K — Urdu UI completeness; focus ring; storage guard; long tokens. Not frozen (a11y). _2026-11-16: the steps, modes, toolbar groups, use cases, announcements, Publish & Share, its notes and all publish dialogs come from en/ur copy tables and follow a language switch, so `/urdu/urdu-card-studio` shows no English control label (brand and format names aside); every control gets a solid 3 px focus ring and guidance is 14 px on phones; the hand-off layer no longer throws when privacy settings block storage; long links break after / . - _ ? wherever they fall in a line; the fit warning says so honestly when auto-fit is on. Branch `claude/wu-uxr-002k-urdu-a11y`, SW v79._
- [x] Slice L — Greeting vs Notice defaults; emphasised first line. _2026-11-28: Greeting / Announcement is split into **Greeting** (1080×1080, Royal Mughal Emerald designer background unless the person has their own photo, Nastaliq) and **Notice** (1080×1350, minimal-white, Naskh), both with an emphasised first line; saved `announcement` cards open as Notice. `text.emphasis` (`none` | `first-line`) sets the first written paragraph at 1.4× in layout, auto-fit and drawing, travels in published links, and has a "Make the first line a heading" switch in Style (en/ur, one undo step). Branch `claude/wu-uxr-002l-defaults`, SW v83._
- [x] Slice M — WhatsApp/Instagram maker parity. _2026-11-28: a new WhatsApp Status starts on Moonlit Poetry Night and a new Instagram post on Ink Wash Poetry as a 1080×1350 portrait, both in Nastaliq with the text inside the platform safe area (no warning on untouched defaults); saved cards, photos and the person's own background choices are left alone, and a saved Instagram square stays square. Both makers have Get link beside Download with the same consent, send sheet and Your published cards; their privacy note now says Get link makes a public page only after confirming. "Open the full Urdu Card Studio" carries the text and design through the format-switch hand-off. Branch `claude/wu-uxr-002m-maker-parity`, SW v84._
- [ ] Slice N — ready-made tile simplification; Birthday + occasion depth. **Content-owner gates.** _2026-11-29 tile part done: each ready-made card shows ♡, Make it mine and Send; Send opens Send picture · Get link · WhatsApp Status (the one-tap Status picture) · Instagram (opens the Instagram maker); the duplicate WhatsApp maker and Card buttons are gone; labels follow the page language; ≥ 14 px text and ≥ 44 px targets at 360 px. Branch `claude/wu-uxr-002n-tiles`. Content part (Birthday, Eid and Congratulations ≥ 8 each) stays open for the content owner._
- [ ] Slice O 🔒 — mobile hierarchy (sticky preview, finish row, ⋯ More). **Gated: production evidence + D-UX2-1.**
  - D-UX2-1 (2026-12-06): approved for the **WhatsApp Status maker only** (mobile 0.125 exports/visit vs Instagram 0.628; Card Studio rule not met). Branch `claude/wu-uxr-002o-whatsapp-mobile`: phones get the writing workspace before the ready-made browser and format switcher. Card Studio and Instagram remain locked.
  - D-UX2-1 extension (2026-12-25): Card Studio on phones only (≤ 767 px). Branch `claude/wu-uxr-002o-mobile-hierarchy`: a compact card preview stays in view, the size switcher moves into the Format step, and a finish row holds Download, Publish & Share and More. The text box moved from y≈3,250 to y≈1,080 in the audit harness at 393 px. Instagram is still locked, and the real-device keyboard check is pending.
- [ ] Slice P — later: performance, recipient font/CTA, word-level Roman correction, homepage hand-off copy. _2026-11-29 P2 font part done: the shared-card page draws its Urdu words in a self-hosted Noto Nastaliq Urdu (Google's Arabic-script WOFF2 subset, 239 KB, OFL licence in `/fonts/`), with `font-src 'self'` in its CSP and a one-year immutable cache; no third-party font request. The "Make your own" destination stays with WU-SHARE-001R. Branch `claude/wu-uxr-002p2-share-font`._ _2026-11-29 P1 first step: Card Studio now loads batch transliteration and the voice trio after the editor is ready (18 scripts before ready, was 22). Slow-3G + 4× CPU, local harness, median of 3: editor ready 19.25 s → 18.26 s (−5%). The −30% target needs work outside this slice: `google_jsapi.js` (203 KB, blocking; not to be touched) and the site-wide header, locale, telemetry and SEO scripts. Branch `claude/wu-uxr-002p1-speed`._ _2026-12-05 P4 done: the post-writing card hand-off already shipped in #294 (Create a card beside Format for 20–499 characters, about one screen below the editor on a phone), and the featured card already rotates Jumma/morning/night. The featured card now speaks one language per page with the tile words: Send and Make it mine (ur: بھیجیں, اپنی مرضی سے بنائیں), titled "Today's Urdu card". No layout or homepage metadata change. Branch `claude/wu-uxr-002p4-home-card`._

**Decision lines** (add one dated line here before starting H, L, M or N):

- _2026-12-05 — Slice P4 (founder): approved — copy only on the homepage card entries, no hierarchy or metadata change._
- _2026-11-29 — Slice P1 (founder): approved — defer Card Studio's voice and passage-conversion scripts until the editor is ready and measure before/after._
- _2026-11-29 — Slice P2 (founder): self-host Noto Nastaliq Urdu for the shared-card page; the "Make your own" destination is left to WU-SHARE-001R._
- _2026-11-29 — Slice N (founder): build the tile part now — Make it mine plus one Send panel, with WhatsApp Status as the one-tap Status picture and Instagram opening the Instagram maker; the WhatsApp maker button leaves the tile. New Birthday/Eid/Congratulations content waits for content-owner approval._
- _2026-11-28 — Slice M (founder): approved as specified — designer defaults on both makers (Status: story-safe night design; Instagram: portrait poetry design) in Nastaliq, author visible, Get link beside Download, and "Open the full Urdu Card Studio" carrying text and design._
- _2026-11-28 — Slice L (founder): approved as specified — split Greeting / Announcement into Greeting (square, designer background, Nastaliq) and Notice (1080×1350, Naskh), both with an emphasised first line; add "Make the first line a heading"; saved `announcement` cards open as Notice._
- _2026-11-28 — Slice H (founder): approved as specified — WhatsApp, Facebook and Copy link after publishing (plain share links only, no new scripts or tracking), "Share image only" renamed Send picture, a one-line Picture vs Link hint, and the recipient-page fallback menu._
- _2026-11-16 — D-UX2-3 (founder): keep a `/s/` page per ready-made share, with the one-time consent dialog and dedupe, and apply the same rule to the homepage featured card._

## P0.13 — UX, SEO and AI-discovery initiative (2026-10-15)

**Evidence/backlog:** [`docs/audits/ux-seo-ai-2026-10-15/`](../docs/audits/ux-seo-ai-2026-10-15/README.md)
**State:** Baseline + LLM-citation Slices 2–3 implemented on branches 2026-10-15. The founder chose the unfrozen slice; homepage layout changes (X-7/X-8, spec 03) stay gated behind P0.1G or a dated founder exception.

- [x] LLM audit Slice 2 (A-2) InPage explainer — branch `claude/llm-slice2-inpage-explainer`.
- [x] LLM audit Slice 3 (A-5, A-6, A-7) Voice FAQ, WhatsApp answer, phrases links — branch `claude/llm-slice3-voice-whatsapp-phrases` (stacked on Slice 2).
- [ ] X-1 AdSense in-page Auto Ads out of the core Write task (founder, account-side; see P0.2).
- [ ] X-2 `www` → apex 301 (founder, Cloudflare; LLM audit A-1).
- [ ] X-5 voice device checklist PASS records, then name browsers in the voice passage.
- [ ] X-6 multi-engine AI baseline from Pakistan before Slices 2–3 deploy (one-engine US baseline recorded: WU in 0/10).
- [ ] X-7/X-8 homepage post-text action hierarchy and hero — **gated**; prompt in `07-next-implementation-prompt.md`.

## P0.14 — Invoice Studio redesign (founder-directed exception, 2026-10-16)

**Spec:** [`WU-IG-004`](WU-IG-004-invoice-studio-redesign.md)
**State:** Redesign merged (PR #273, 2026-10-16); follow-ups in review. The founder explicitly requested a full redesign of `/urdu-invoice-generator`, which overrides the "Broad Invoice/QR expansion" HOLD item for this slice only. The route, metadata, ad boundary and telemetry contracts are unchanged.

- [x] Shared document renderer, three templates, pagination, mobile Edit/Preview, local history, share fallback.
- [x] Follow-ups ([`WU-IG-005`](WU-IG-005-invoice-studio-follow-ups.md), branch `feat/invoice-studio-next`): units and per-item tax, backup/restore/CSV, selectable PDF text, on-device Roman Urdu, Urdu editor labels.
- [ ] Founder visual review of the three templates on real devices (Android Chrome, iOS Safari).
- [ ] Post-release check of export telemetry (`export_completed` pdf/png) against the pre-change baseline.

## P0.6 — AI production external gate

**Spec:** [`WU-AI-001`](WU-AI-001-urdu-ai-writing-assistant-platform.md)  
**State:** Slices A–C built/tested; production remains behind provider terms/retention gate.

- [ ] Close provider terms/ZDR/retention decision or choose acceptable fallback.
- [ ] Enabling already-built code may proceed after the external gate closes.
- [ ] **Do not pull later AI expansion ahead of P0.1 merely because the provider gate closes.**

---

# NEXT — P1 (after activation evidence review)

## P1.1 — Defend and expand proven search demand

**Specs:** [`WU-SEO-CTR-001`](WU-SEO-CTR-001-serp-intent-optimization.md) + [`WU-SEO-CTR-001A`](WU-SEO-CTR-001A-pakistan-search-capture.md)
**Execution:** [`WU-SEO-CTR-001A traffic action checklist`](WU-SEO-CTR-001A-IMPLEMENTATION-CHECKLIST.md)

- [ ] A0: capture query→page, host→date and dated release baseline; exclude the 2026-09-26 outlier.
- [ ] A1: verify live apex/`www` and legacy-path contracts; repair only a proven defect while protecting the three highest-click pages.
- [ ] A2: run one rank-moving homepage relevance/internal-link/task-proof slice for `urdu typing` / `urdu writing`; do not bundle a title test.
- [ ] A3: resolve keyboard host ownership, then strengthen the existing direct-input page with a useful shared-mapping key reference.
- [ ] A4: convert the Roman page into a working task after its query mix is confirmed; measure against Roman demand, not all page impressions.
- [ ] A5: identify and protect the current `online InPage` winner before changing the bidirectional converter's direction emphasis.
- [ ] A6: extend font intent on the proven stylish page before considering a standalone fonts product.
- [ ] A7: run one homepage SERP variable only after indexed-state and Pakistan SERP evidence; use 0.2–0.5% as the plausible scenario range.
- [ ] Keep voice acquisition, typing-test clones, generic translation, keyword-clone routes and broad backlink work on hold until new evidence supports them.

## P1.2 — Page-type AdSense experiments

Blocked until P0.2 baseline/exclusions exist.

- [ ] Test Learn-page placement variants one at a time.
- [ ] Consider desktop side rail / true-content-end Multiplex / mobile anchor only where UX supports it.
- [ ] Evaluate revenue together with task completion and CWV.
- [ ] Keep active editors/controls/results excluded.

## P1.3 — One evidence-backed Urdu-writing topic cluster

- [ ] Select one cluster from GSC/external demand after current-route wins are prioritized.
- [ ] Build only 1–3 strong owner/support pages.
- [ ] Preserve one clear query owner; no thin doorway variants.

Candidate themes: English-to-Urdu typing support, Urdu keyboard/reference, fonts, Urdu in WhatsApp/Word/Google Docs, creation/status jobs, punctuation/numerals/RTL.

## P1.4 — Creation-tool investment decision

- [ ] Re-score Stylish Text, Name Art, Card Studio, social makers, QR and Invoice using current impressions/clicks, product completion, repeat/session-depth value, maintenance cost and RPM/proxy RPM.
- [ ] Stylish/Name may receive investment if evidence remains strong.
- [ ] Card Studio acquisition remains gated by P0.1F.
- [ ] Invoice/QR remain maintenance/observe unless new evidence emerges.

## P1.5 — English to Urdu Document Translator

**Specs:** `WU-DOC-001` + A/B/C/D  
**State:** Planned, but **not the next major feature while P0.1 is open**.

After the activation review:

- [ ] Re-evaluate its commercial/search opportunity against proven-route CTR and retention work.
- [ ] If still justified, execute bounded ingestion/translation foundation, workspace/handoffs, truthful growth page and separately gated scanned/image R&D.

## P1.6 — AI expansion after production evidence

**Spec:** `WU-AI-001`

- [ ] Later polish/continuations/integrations only if core usage and provider evidence support them.
- [ ] No novelty acquisition routes without query + usage evidence.

## P1.7 — Full Urdu product expansion

**Specs:** `WU-I18N-001`, `WU-I18N-001D`

- [ ] Use Phase 1 search/product evidence to decide expansion.
- [ ] Do not bulk-generate locale pages merely for coverage.

## P1.8 — Urdu typing practice/test evaluation

- [ ] Check GSC/external demand.
- [ ] Write a feature contract only if demand/product fit are strong.
- [ ] Otherwise remain Hold.
- [ ] `WU-TYPING-001` desktop first-screen layout ([spec](WU-TYPING-001-typing-practice-desktop-first-screen.md)): read the desktop engagement baseline on 2027-01-05 (early read 49%), then build if the case holds. Judge 7 days after release: keep at +8 points.

## P1.9 — Multimodal Urdu Input & Conversion Platform

**Spec:** [`WU-INPUT-001`](WU-INPUT-001-multimodal-urdu-input-conversion-platform.md)  
**Evidence:** [`docs/WU-INPUT-001-API-EVIDENCE-2026-09-11.md`](../docs/WU-INPUT-001-API-EVIDENCE-2026-09-11.md)  
**State:** Founder-approved / planned behind the activation evidence review. Planning and benchmarks may proceed without relaxing the core-UI freeze.

- [ ] Slice 0 — reconcile ownership and build benchmark fixtures/harnesses without changing production UI.
- [ ] Extend `WU-JOURNEY-001B` rather than duplicating the Roman Urdu resilience corpus.
- [ ] Benchmark the current Roman Urdu engine against Microsoft transliteration before any provider change.
- [ ] Benchmark true English→Urdu translation using Cloudflare IndicTrans2, Microsoft Translator and any approved incumbent path; preserve the translation/transliteration distinction.
- [ ] Benchmark current local Urdu OCR against Gemma 4 and Google Vision on real Nastaliq, screenshot, photo, mixed-script and handwriting fixtures.
- [ ] Prototype bounded uploaded-audio/voice-note → Urdu with Whisper only after cost/privacy/quality gates are defined; do not replace live browser Voice.
- [ ] Keep `WU-AI-001` as the owner of Fix/Improve Urdu and `WU-DOC-001` as the owner of file/document translation.
- [ ] Require provider-neutral server adapters, feature quotas, kill switches, content-free telemetry and local/manual fallbacks.
- [ ] Do not add new acquisition routes until product quality passes and `WU-SEO-CTR-001` confirms canonical ownership/no cannibalization.

**Guardrail:** this epic coordinates proven/missing input modes around one editable Urdu destination. It is not permission for a new homepage command wall, generic chatbot, multiple converter doorway pages, or silent paid compute.


## P1.10 — Pakistan Wedding Invitation Platform

**Spec:** [WU-SHAADI-001](WU-SHAADI-001-pakistan-wedding-invitation-platform.md)  
**Architecture:** [WU-SHAADI-001-ARCHITECTURE-CONTRACT.md](WU-SHAADI-001-ARCHITECTURE-CONTRACT.md)  
**Execution:** [WU-SHAADI-001-IMPLEMENTATION-CHECKLIST.md](WU-SHAADI-001-IMPLEMENTATION-CHECKLIST.md)  
**Acceptance:** [WU-SHAADI-001-ACCEPTANCE-MATRIX.md](WU-SHAADI-001-ACCEPTANCE-MATRIX.md)  
**Evidence:** [docs/WU-SHAADI-001-EVIDENCE-2026-09-18.md](../docs/WU-SHAADI-001-EVIDENCE-2026-09-18.md)  
**Skill:** skills/wu-shaadi-001/SKILL.md  
**State:** Founder-approved specification / planned behind the activation evidence review. Slice 0 research, domain-schema work, fixtures and architectural proof may proceed without shipping a new public route.

- [ ] Slice 0 — lock WeddingProject, event/host/programme/guest-household contracts; validate local-first privacy and renderer reuse.
- [ ] Slice 1 — local structured invitation composer for Urdu/English/bilingual Pakistani wedding events.
- [ ] Slice 2 — receiver-quality PNG/PDF/print output with optional Card Studio fine-tuning.
- [ ] Slice 3 — household personalization, Roman/Latin-name → Urdu review, event assignment and bounded bulk generation.
- [ ] Slice 4 — explicit private personalized links using opaque noindex guest URLs and WU-SHARE-001 security patterns.
- [ ] Slice 5 — maps/calendar and optional culturally natural RSVP.
- [ ] Slice 6+ — print system, lifecycle/retention and animated invitations only from evidence.
- [ ] Never make a canvas or rendered card the canonical wedding record; one structured wedding must regenerate every dependent output.
- [ ] Keep guest lists/browser-local projects off the server until explicit publication and never put names, phone numbers, addresses or private wording in telemetry.
- [ ] Preserve one product route; do not pre-create Nikah/Baraat/Walima SEO doorway makers.
- [x] Event-specific SVG backgrounds — Riwaayat pack (PR #231) shipped Nikah/Mehndi/Baraat/Walima/Mayun/Dholki; Rukhsati/Engagement added 2026-09-20 (`docs/WU-SHAADI-001-SVG-ART-PACK-01-RIWAAYAT.md`). All 8 non-`custom` event types now covered. Remaining art work (a second visual-language suite, a minimal contemporary suite) tracked in that doc's "Next design round" section, not here.
- [ ] Wording-registry expansion — expand `js/wedding-wording-registry.js` content with event-tone-aware wording variants per the palette/motif research in `docs/superpowers/specs/2026-09-18-wu-shaadi-001-slice-1-logic-design.md` §5; copy production, not engineering, and not required before the shipped Slice 1 logic/UI work.
- [x] Visual composer (founder-directed 2026-10-13) — `/urdu-wedding-invitation-maker` rebuilt as Event → Design → Details → Share with a hero of real rendered cards, 16 original procedural-SVG designs with per-event colourways (`js/wedding-design-library.js`), a structured Urdu/English/bilingual layout composer (`js/wedding-invitation-layout.js`) and one canvas renderer shared by hero, thumbnails, live preview and PNG/print export (`js/wedding-invitation-canvas.js`). Multi-event suites share a design with event colourways. Riwaayat pack and blob wording registry remain in the repo but are no longer used by the page.
- [x] Bismillah toggle — founder supplied and approved the exact text `بِسْمِ ٱللّٰهِ ٱلرَّحْمٰنِ ٱلرَّحِيمِ` on 2026-10-13 (`reviewedBy`/`reviewedAt` recorded on `bismillah-standard`). Opt-in, off by default, rendered verbatim; unapproved entries still fail closed.
- [ ] Hosted invitation links / recipient page with "Create your own" attribution — still Slice 4 (opaque noindex links, explicit Publish); the composer currently downloads/shares images only.
- [x] Slice 1 UI design open question — resolved 2026-09-19: `event.wordingOverride` (`{text, isOverridden, generatedFrom}`) is its own field on the event, alongside `wordingTemplateId`/`wordingTone`, not folded into `customWording`. Shipped in `docs/superpowers/plans/2026-09-19-wu-shaadi-001-slice-1-ui-implementation.md` Task 1 and consumed by the composer at `/urdu-wedding-invitation-maker`.

**Guardrail:** this programme is not a generic wedding planner, vendor marketplace or second Card Studio. It digitizes the Pakistani invitation/envelope workflow around structured wedding data, guest households and WhatsApp/print outputs. If implementation permission is unclear, Slice 0 only.

## P1.11 — Urdu Typography & Font Discovery Platform

**Spec:** [`WU-FONT-001`](WU-FONT-001-urdu-typography-font-discovery-platform.md)  
**Architecture:** [`WU-FONT-001-ARCHITECTURE-CONTRACT.md`](WU-FONT-001-ARCHITECTURE-CONTRACT.md)  
**Skill:** `skills/wu-font-001/SKILL.md`  
**State:** Founder-approved specification on 2026-09-13. Slice 0 evidence/licensing/performance work may proceed without launching a new public acquisition route. Existing-tool convergence is planned; `/urdu-fonts` indexing/promotion remains a later explicit release decision.

**Progress (recorded when this spec was rescued from stale PR #199):** Slices 0, 1 and 1B shipped — see `docs/WU-FONT-001-SLICE-0-BASELINE-2026-09-14.md`, `docs/WU-FONT-001-SLICE-1-FOUNDATION-2026-09-14.md` and `docs/WU-FONT-001-SLICE-1B-CONVERGENCE-2026-09-14.md`. Next is Slice 1C; no `/urdu-fonts` public route exists yet.

- [x] Slice 0 — audit every current Urdu font declaration/list, reconcile runtime vs documentation, preserve authoritative license evidence, capture real Urdu shaping fixtures and establish a font-request/byte baseline.
- [x] Slice 1 — introduce one shared stable-ID Urdu font registry + deduplicated loader; preserve current default behavior and legacy Card Studio project compatibility.
- [x] Slice 1B — converge Card Studio, Name Art and Rich Editor on the governed registry without redesigning those tools.
- [ ] Slice 1C — add the first newly approved Pakistani web-font candidate only after authoritative redistribution/web-embedding evidence and shaping/performance acceptance; Mehr Nastaliq Web is the first research priority, not an automatic approval.
- [ ] Slice 2 — build browser-local `/urdu-fonts` compare MVP using DOM text and truthful Web Font / This Device availability; keep it gated/noindex until acceptance.
- [ ] Slice 3 — hand off selected text + stable `fontId` into Card Studio, Name Art and supported Rich Editor paths without text in URL/telemetry.
- [ ] Slice 4 — add focused 2–4 font comparison and deterministic use-case guidance; no AI needed.
- [ ] Slice 5 — only after acceptance, re-check intent ownership against `/urdu-fonts-nastaliq-vs-naskh` and `/stylish-urdu-text-generator`, then make an explicit index/nav/sitemap decision.
- [ ] Slice 6 — expand the catalog/individual guides only where license + demand + unique value justify it; no thin font-page factory.

**Guardrails:** do not commit famous font binaries from mirrors; do not label Noto fallback as Jameel Noori or another unavailable system face; do not load the catalog globally; do not break Urdu OpenType shaping during optimization; do not treat raw font downloads as the success metric. The strategic loop is `type once → compare real fonts → choose → create/share/export`.

---

# LATER — P2

## P2.1 — V2 release closure

- [ ] Finish remaining extensionless internal-link migration where needed.
- [ ] Validate canonicals/sitemap/redirects.
- [ ] Publish release notes and capture post-release GSC/AdSense baselines.

## P2.2 — Asset/code/performance cleanup

- [ ] Build asset-reference report.
- [ ] Remove only confirmed-unused code/assets.
- [ ] Measure ad/script contribution to LCP/CLS/INP on high-traffic pages.

## P2.3 — Answer-ready content backlog

Evidence-gated candidates: common English-letter/Roman Urdu phrases, Urdu in WhatsApp/Word/Docs, status/card creation, QR mechanics, browser compatibility, privacy guidance, punctuation/numerals/RTL.

---

# HOLD / CURRENT FREEZE

While P0.1 is open, keep these behind it unless new evidence materially changes priority:

- `WU-TOOLS-EXPANSION-006` Urdu/Hindi Script Converter.
- New unrelated mini-tools.
- Broad Invoice/QR expansion.
- New export formats.
- Bulk Urdu-locale expansion.
- Generic AI novelty/calligraphy routes.
- New community social mechanics (likes/follows/comments) before the reader → writer loop works.
- Card Studio acquisition expansion before completion diagnosis.
- Another homepage/global tools directory.
- Another toolbar layered over legacy toolbars/actions.
- Site-wide maximum Auto Ads load.
- Ads inside active editor/control/result/share/download areas.
- Transliteration provider/initialization changes without compelling reason.
- Separate doorway pages for near-identical typing/writing variants.
- Removing established URLs merely because they look visually old.

---

# Revenue-order view toward $5/day AdSense

The commercial sequence is now:

1. **P0.1 first-value/mobile visibility/continuation/referral activation** — improve the traffic already arriving and prove useful session depth.
2. **P0.2 current AdSense RPM/earnings baseline + exclusions** — know the real denominator for $5/day.
3. **P1.1 CTR wins on already-earned high-impression demand** — especially English-to-Urdu typing/mobile opportunities, after the first mobile action is stable.
4. **P1.2 page-type AdSense experiments** — primarily non-active content surfaces, measured against UX/CWV.
5. **P1.3 one evidence-backed content cluster** — only after current-route wins.
6. **P1.4 invest in proven creation winners** — not the whole tool catalog.
7. Reconsider major new features only from the combined Product Pulse + GSC + AdSense opportunity map.

Do not chase the target through intrusive editor ads, artificial pageview friction or thin pages.

## Grooming rule going forward

Every merged implementation should update its owning active contract and this backlog when state/priority changes. If no real work remains, archive the detailed spec rather than leaving a completed checklist in the active queue.

Every core-UI PR during P0.1 must state the hypothesis, governed state, removed/demoted UI, primary metric, guardrails, release marker and rollback path.
