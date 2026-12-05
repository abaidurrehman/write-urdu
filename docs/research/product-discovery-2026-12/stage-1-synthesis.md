# Write Urdu Product Discovery — Stage 1: Evidence Synthesis & Product Map

**Date:** 2026-12-05
**Status:** Stage 1 of 3 (draft for review). Desk synthesis of existing in-repo evidence plus a source inspection. No code or data changed.
**Written for:** the founder/product owner, to decide what Stages 2 and 3 should investigate.

Evidence labels used throughout: **[V]** verified in source or a dated in-repo audit, **[E]** evidence-backed conclusion, **[H]** hypothesis, **[U]** unverified assumption, **[X]** suggested experiment.

---

## 1. What I could and could not access

| Source | Status |
| --- | --- |
| Full source (≈42 root pages, `/urdu/` locale, `js/` ≈147 files, `functions/`, 23 D1 migrations, ≈215 test files) | Accessible [V] |
| Product Pulse (`os/product-pulse.html`; D1 hourly rollups, no raw events table) | Dashboard code accessible. Live queries not run in Stage 1 [V] |
| Search Console, AdSense | Only through exports and summaries already saved in `docs/` (latest dated Oct–Nov 2026). Live access not confirmed [U] |
| Google Analytics | Correction (Stage 2): a gtag block exists in `urdu-editor.html`, so GA tags are present on at least some pages. Whether GA data is read is unknown. Product decisions use first-party hourly rollups [V] |
| Live site, real devices | Not rendered in Stage 1. The repo's own memory warns that shipped UI is partly built by runtime JS, so any UI claim below is source-level until Stage 2 renders it [H] |
| Moderated user research | None exists in the repo. Every persona/JTBD claim below is desk research, not validated research [V] |

## 2. Key finding: much of this brief has already been researched

The repo holds substantial prior discovery. Re-deriving it would risk proposing features that exist or are deliberately gated. Principal sources:

- Role and journey audits: `WU-ROLE-JOURNEY-AUDIT-2026-08-13`, `WU-V2-PRODUCT-JOURNEY-UX-RESEARCH-2026-08-18`, `WU-PAKISTAN-URDU-USAGE-GAP-ANALYSIS-2026-09-08`, `WU-I001-PRODUCT-AUDIT`.
- Activation and drop-off: `WU-CORE-ACTIVATION-EVIDENCE` (Aug 30, Sep 6), `WU-MOBILE-ACTIVATION-EVIDENCE-2026-09-03`, `WU-FIRST-USE-DROPOFF-AUDIT-2026-10-18`.
- Feature-area research: `WU-AI-001-URDU-AI-DEMAND-RESEARCH`, `WU-URDU-OCR-BENCHMARK`, `WU-FONT-001-MARKET-LICENSE-EVIDENCE`, `WU-INPUT-001A-CAPABILITY-RESEARCH`, `WU-SHAADI-001-EVIDENCE`, `WU-BILL-001-PAKISTAN-BILLING-EVIDENCE`.
- Cards and UX: `docs/audits/urdu-card-studio-ux-2026-10-11`, `docs/audits/ux-seo-ai-2026-10-15`, the Nov 2026 card journey audit.
- SEO/CTR: `docs/research/english-urdu-ctr-2026-10` and `-11`.

**Governance constraint [V]:** `specs/BACKLOG.md` freezes new major unrelated features behind `WU-PLAT-002H` (first value, mobile editor, continuation, CTA arbitration, referral continuity). Security, legal and reliability work are exempt. Recommendations in this discovery must respect that gate or explicitly argue to lift it.

## 3. Current product map (verified from source and specs)

Navigation was reorganised sitewide into four outcome groups (`js/outcome-navigation.js`): **Write / Create / Work / Learn** [V].

**Write**
- Basic Writer `/` — Roman/English letters → Urdu, direct Urdu, Voice.
- Rich Editor `/urdu-editor` (TinyMCE) — Word/PDF export.
- Urdu Keyboard `/urdu-keyboard`.
- Roman Urdu converter page `/roman-urdu-transliteration`.
- Voice typing (`js/urdu-voice-typing.js`), shared "unified input" platform.
- Text Cleaner `/urdu-text-cleaner`, OCR `/urdu-ocr`, InPage ↔ Unicode (`js/inpage-unicode-*.js`).
- Writing Templates `/urdu-writing-templates` (12 templates), phrases page.

**Create**
- Card Studio, Ready-made Cards `/urdu-cards`, Card Gallery `/urdu-card-gallery`, Templates `/urdu-templates`.
- WhatsApp Status, Instagram, Name Art, Stylish Text, Wedding Invitation, write-on-photo.

**Work**
- Invoice Generator (Invoice Studio, WU-IG-004/005), Bill Generator (planned/partly built), QR Generator.

**Learn / trust**
- Typing practice, alphabet, FAQ, font guide, documentation, changelog, 10-years page, Urdu Writers community (`/urdu-writers`, moderated, Product OS at `os/community-writing.html`).

**Platform** [V]
- Optional Auth.js accounts on D1, My Documents (`writing_documents`), public share pages `/s/`, community publishing, AI writing assistant (built, production enablement blocked by a provider-terms gate).

### Handoff architecture (the "Continue with…" concept) [V]

- One declarative registry, `js/workspace-journey-registry.js`, defines workspaces and their `next` edges (type `handoff`, `transformation`, `embedded`).
- A v2 runtime, `js/workspace-handoff.js`, carries text via short-lived session storage with a one-time consume. `js/workspace-next-step.js` renders the next actions.
- Caps and rules (from BACKLOG P0.1C): maximum 3 visible continuations, no private-text inspection for recommendations.
- Tested by `tests/core-continuity-contract.test.js`.

**Open question for Stage 2:** the registry is consistent. Whether every surface actually renders it consistently, and whether users discover it, is not yet verified live.

## 4. What the existing evidence says about users

Only the segments with evidence are listed. All persona rankings are hypotheses [H], not measured shares. The Pakistan analysis itself states there is no trustworthy national split.

**Measured behaviour [E]** (Aug–Sep 2026 evidence, pre-repair):
- Basic, Rich, Voice and Stylish ≈ 92.7% of product visits.
- Mobile ≈ 67.3% of search impressions.
- PDF + Word ≈ 82.9% of exports.
- Voice use is high in Rich (≈20.5%) but ≈0.2% in Basic. This points to discovery or input-choice friction [H].
- Card Studio had 40 canvas edits but 3 exports in that window, a completion gap [E].
- Share loop: 8 reader CTA clicks → 0 referred starts. Transport has since been fixed, but acceptance is still open [V].

**The trustworthy activation metric** is Urdu-success ÷ visits (Oct 18 audit [V]). Earlier "0 characters" figures were inflated by measurement bugs fixed in PR #277/#279. In the Oct audit, mobile activation was materially weaker than desktop (about 8–19% vs 35–41%), with a small post-fix mobile sample. The later Nov refresh reportedly shows mobile Basic input→Urdu around 60% vs desktop 88% (from project memory; not re-verified here) [U].

**Proven technical UX problems at that audit [V]:** homepage CLS 1.78 (Android emulation) and 0.93 (desktop); the mobile editor first paints at y≈1357 then jumps to y≈446; about 116 px of the editor visible at 1366×768; 19 s first paint on a slow network. Later work (first-paint reserve, M2–M4) targeted these. **Their current state needs a live re-measure in Stage 2** [U].

### Persona prioritisation (hypothesis)

| Segment | Evidence strength | Note |
| --- | --- | --- |
| Casual communicators and social posters | Strong (search demand, traffic mix) | Core job: Roman/voice → usable Urdu → copy |
| Poetry/quote and greeting creators | Medium-strong (card gallery/cards demand) | Core job: text → shareable image |
| Students and formal writers | Medium (templates, Rich Editor use, export mix) | Core job: Word/PDF-ready document |
| Small business owners | Medium, with a founder-directed investment (invoice/bill) | Distinct, durable value |
| Print/InPage specialists | Small but high-value | Specialist workflow, already built in part |
| Diaspora, learners, parents/teachers | Weak or unmeasured | Do not invest on this basis alone |

## 5. Preliminary opportunity themes

For Stage 3 to develop. Each is flagged for whether the capability already exists. None should be built before the live audit.

1. **Intent-led entry** — the Pakistan analysis concludes the gap is journey, not capability: "input however comfortable → usable Urdu → finish the destination job." Needs live check of what the homepage chooser actually does (the role audit says no in-page task chooser existed as of Aug) [E].
2. **Mobile first-value and Voice discovery in Basic** — largest measured gap. Mostly measurement/closeout under the existing P0 gate, not a new feature [E].
3. **Card completion** — creation without export. Audits exist. Fixes are in flight (UXR-002 slices) [E].
4. **Urdu writing assistant inside the editor** — built through slice C, production blocked on provider terms. Not a new idea. The question is the legal/privacy unblock [V].
5. **Hard-case OCR (Nastaliq, multi-page PDF, correction UI)** — benchmark exists. Cloud-vs-browser decision not made [V].
6. **Publishing/community** — moderation, copyright and operating cost gate it. Likely P3 [H].

Features that should be tested against "already exists" before being proposed: spelling/grammar assist (WU-AI-001), Roman↔Urdu dual-script (WU-JOURNEY-001G, on hold), document translator (WU-DOC-001, planned), My Documents/cloud drafts (shipped), PWA (`manifest.webmanifest`, `sw.js` present, scope unverified).

## 6. Measurement gaps seen so far [V]

- Rollups are hourly aggregates with no session dedupe, so funnel *rates* need care.
- `pagehide` summaries are unreliable on mobile.
- No in-product satisfaction signal was found. There is a feedback page but no task-level success prompt.
- Export success versus failure was instrumented only recently (migration 0021).
- No event for text-quality outcomes such as the user correcting a transliteration.

## 7. Proposed Stage 2 (needs your go-ahead)

1. **Live audit** at 360×800 and 390×844 (also 1366×768) with ads and analytics blocked. Cover Basic, Rich, Voice, Cleaner, OCR, Card Studio/Gallery/Cards, Social makers, Wedding, Invoice, Typing Practice, Writers. Include Urdu-specific checks (RTL, mixed numerals/URLs, poetry, Nastaliq export to PDF/Word/PNG).
2. **Competitor research** on urdulikho, urdu-nigaar, lipitools, urduwriting, creaxe, Google Input Tools and Gboard, plus new entrants. Use current web evidence with source links.
3. **Technical reuse map**: duplicated editors and state logic, handoff coverage per tool, accessibility and test gaps.
4. Optionally read the latest Product Pulse export if you can provide one or authorise a live query. Otherwise I stay with the saved evidence.

Stage 3 would then produce the 15–25 feature opportunities, the top 5 specs, roadmap, validation plan, "what not to build", and the decision document.
