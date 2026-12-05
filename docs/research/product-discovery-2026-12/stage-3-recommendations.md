# Write Urdu Product Discovery — Stage 3: Opportunities, Specs, Roadmap, Decisions

**Date:** 2026-12-05
**Status:** Draft for review. Builds on [Stage 1](stage-1-synthesis.md), [Stage 2](stage-2-live-audit-competitors-technical.md) and the [B1 investigation](b1-question-mark-investigation.md). No new code beyond the B1 fix noted in §0.
**Written for:** the founder/product owner, so they can choose what to approve. A product designer and engineer should be able to start from §6 once a spec is approved.

Evidence labels: **[V]** verified in source, live site or a dated in-repo document; **[E]** evidence-backed conclusion; **[H]** hypothesis; **[U]** unverified; **[X]** suggested experiment.

**What this report is not.** It is desk research plus a live product audit. No user interviews or usability tests were run. Search Console, AdSense and Product Pulse were read only through exports saved in `docs/` (latest Oct–Nov 2026); I did not query them live. Persona rankings are hypotheses. Where a finding rests on one lab run, it says so.

---

## 0. Status of the B1 fix

On your instruction I implemented option 1 from the B1 investigation. It is **committed locally on branch `fix/urdu-punctuation-mojibake` (worktree `.worktrees/punct-fix`, commit `b91c699`), not pushed, no PR opened.**

- `js/input-mode.js` now repairs the three corrupted sequences into `،` `؛` `؟` for text areas, inputs, content-editable fields and TinyMCE bodies. `google_jsapi.js` is untouched, and a test asserts that.
- New `tests/urdu-punctuation-repair-contract.test.js` is registered in the contract runner. All 158 contract test files pass.
- Verified against a local server with real Google responses: on `/`, `/urdu-card-studio`, `/urdu-card-gallery` and `/urdu-editor`, typing `hai, hai; hai? ` now yields `ہے، ہے؛ ہے؟ `, and typing after or before the marks keeps the cursor in place.
- **Not done:** Playwright browser spec for CI, a test on the Invoice, Bill, Wedding and social makers, a service-worker cache bump (many tests pin `write-urdu-shell-v75`, so I did not bump it; HTML is network-first, but check how cached JS is refreshed before release [U]), and no production deploy.
- The dirty working tree on `docs/english-urdu-ctr-research` was not touched.

---

## 1. Executive summary

**The product is more capable than it looks and less correct than it should be.** The prior in-repo research is right that Write Urdu already contains most capabilities Urdu writers need. This stage confirms it on the live site: the home page now puts the writer first on mobile, exports work, and cards render beautifully. The biggest remaining problems are not missing features. They are:

1. **Text correctness.** Typed punctuation was corrupted (fixed on a branch, B1). Emails and URLs are turned into nonsense (B2). Digits typed in English letters come out in the Arabic-Indic set (`٢٠٢٦`) rather than as the Latin digits (`2026`) the owner has chosen as the default (B3). No test covered any of it. A product whose promise is "proper Urdu" cannot afford silent corruption.
2. **Trust and honesty at the point of use.** Core writing sends each word to Google's transliteration service (verified in network logs). The privacy page says so, but the writing screen does not. Competitor LipiTools names its data exceptions on the page. A TinyMCE "Upgrade" button on the Rich Editor suggests a paid tier that does not exist.
3. **Desktop polish on the creation tools.** Layout shift on most tools at 1366×768 is 0.3 to 0.96 where mobile is near 0, and creation tools put the text field several screens down on mobile (one run).
4. **A well-governed backlog that is also a constraint.** `WU-PLAT-002H` freezes major new features until activation, continuation and referral gates are closed. That is a sensible rule, and most of what follows fits inside it.

**Recommended direction:** make Write Urdu the place where Urdu text is *correct, private and ready to use*, then extend that into the destinations people actually reach for (a document, a card, a form). Win on the task after typing, because on-phone typing is dominated by native keyboards (Gboard has offered Roman→Urdu since 2017 [Dawn](https://www.dawn.com/news/1351175)).

**What to do first (all within the existing gate):** ship the B1 fix, then protect emails/URLs/numbers and make typed digits come out as Latin `2026` (owner decision), remove the TinyMCE promo, stabilise desktop layout shift, and add point-of-use privacy language. Then run two evidence experiments (private on-device conversion benchmark; card-completion diagnosis) before committing to the larger bets.

---

## 2. Current product map (condensed)

Full inventory is in Stage 1 §3. Summary of how the parts relate:

- **Write** (Basic Writer, Keyboard, Rich Editor, Voice, Roman converter, Cleaner, OCR, InPage↔Unicode, Writing Templates) → handoffs to **Create** (Card Studio, Gallery, Ready-made Cards, WhatsApp/Instagram/Name Art/Stylish/Wedding) and **Work** (Invoice, Bill, QR). Handoffs are declared in one registry (`js/workspace-journey-registry.js`) [V].
- **Overlap worth examining [H]:** Card Studio, Gallery, Ready-made Cards and Templates are four entry points to one job ("make a card from my words"); WhatsApp Status and Instagram makers overlap with Card Studio's format switcher (the mobile screenshot shows a "same design, different format" box with all three). The Wedding maker is a separate large module. The role audit (Aug) found these were consolidated into one "Create" nav group; Stage 2 did not test whether users can tell them apart.
- **Continuation after text (Basic, live) [V]:** "Format this as a document", "Create a card", "Make a QR code", "Start from a template". Reasonable and context-aware; four cards versus a documented cap of three.

---

## 3. Personas and jobs to be done

Evidence is desk-only. The Pakistan analysis states there is no trustworthy national split, so these are priorities to test, not measured shares. Ranking is by evidence strength [E/H]:

| # | Persona | Core job | Evidence | Where Write Urdu stands | Invest? |
|---|---|---|---|---|---|
| 1 | Casual communicator / social poster | "Get proper Urdu into WhatsApp/Facebook fast" | Strongest: Basic+Rich+Voice+Stylish ≈ 92.7% of visits; mobile ≈ 67% of search impressions (Aug–Sep exports) | Strong for typing; weak against native keyboards on phone | Yes: correctness, speed, handoff |
| 2 | Poetry, quote and greeting creator | "Make this Urdu look good enough to share" | Medium–strong: large card library, gallery; Card Studio 40 edits vs 3 exports (Aug–Sep) | Strong assets; completion unclear | Yes: completion |
| 3 | Student / office writer | "Produce a formal, submit-ready document" | Medium: Rich Editor engagement 85.1%, Word+PDF 82.9% of exports | Good editor; fewer templates than UrduLikho (12 vs 41) | Yes: guided documents |
| 4 | Small business owner | "Bill or invoice in Urdu" | Medium; founder-directed investment (Invoice Studio, Bill planned) | Invoice shipped, Bill partial | Maintain; add amount-in-words |
| 5 | Print / InPage specialist | "Move between InPage, Unicode, Word, PDF" | Small but high value | InPage converters exist; competitor LipiTools is deeper | Maintain |
| 6 | Diaspora, learner, parent/teacher | Various | Weak / unmeasured | Typing practice, alphabet exist | Observe, do not build for |

**Jobs-to-be-done matrix (condensed)**

| Job | Frequency [H] | Current path | Friction observed |
|---|---|---|---|
| Write a message in Urdu | Very high | Basic Writer → Copy | Punctuation corruption (B1), emails/URLs mangled (B2), words go to Google (disclosure) |
| Make a card from my words | High | Gallery / Card Studio / Ready-made | Text field far below the fold on mobile (A2); desktop layout shift (A1) |
| Format and export a document | Medium–high | Rich Editor → Word/PDF/PNG | "Upgrade" promo (A3); desktop layout shift 0.93; one Urdu digit set |
| Fill a standard letter/application | Medium | Writing Templates (12) | Fewer templates than competitor; no guided fill |
| Bill/invoice in Urdu | Medium | Invoice Studio | Small tap targets (many); amounts typed, not in words |
| Pull Urdu out of an image | Medium–low | OCR → Continue to writer | Correction workflow not evaluated live [U] |
| Speak instead of type | Medium | Voice | Basic adoption ≈ 0.2% vs Rich ≈ 20.5% (Aug–Sep) [E], reason unknown |

---

## 4. UX audit (prioritised)

Severity: P0 broken or untrustworthy; P1 high value; P2 polish. Complexity: S/M/L. "Evidence" cites Stage 2 / B1 numbers. All lab results are single runs.

| ID | Area / device | Problem | Evidence | Sev | User impact | Recommended change | Cx |
|---|---|---|---|---|---|---|---|
| U1 | Basic, Rich, Card tools / all | Typed `, ; ?` become garbage | B1 reproduced on 4 pages [V] | P0 | Every question or list is corrupted; users must find "Insert Urdu question mark" | Fix shipped on branch; add browser spec and cover all transliteration pages | S |
| U2 | Basic / all | Emails and URLs typed live are transliterated (`ابک@ٹیسٹ.کوم`) | B2 [V]; protected-token code exists for paste only | P1 | Unusable for contact details, a common message element | Extend protected-token handling to per-word typing | M |
| U3 | Basic, Rich / all | Digits typed as `٢٠٢٦` (Arabic-Indic) | B3 [V] | P1 | Typed years and numbers come out in a digit set the owner did not choose; PDF too | **Owner decision 2026-12-05: Latin digits (`2026`) are the default.** Convert Arabic-Indic output to Latin digits; keep the existing "123 → ۱۲۳" button for users who want Urdu digits | S |
| U4 | Rich Editor / desktop | TinyMCE "Upgrade" promo | A3 screenshot [V] | P1 | Suggests a paid tier; erodes "free core tools" trust | Disable promotion in TinyMCE config (verify option for bundled version) | S |
| U5 | Creation tools / desktop | Layout shift 0.3–0.96 on Rich Editor, Card Studio, Cards, Stylish, WhatsApp, Instagram, Invoice, Keyboard | A1, 1 run each [V] | P1 | Content jumps while the user starts typing | Reserve space for late-built shell (same method as the home page's first-paint reserve), then re-measure | M |
| U6 | Creation tools / mobile | No text field in the first screen (Card Studio y≈2080, WhatsApp ≈3000) | A2 [V position, H impact] | P1 | Users may not know what to do first | Per-tool check of intended entry; add a visible "Start here" at top where text is the first step | M |
| U7 | Basic / mobile | After typing, Create/Share buttons clipped | B4, 1 viewport [V] | P1 | Primary next actions partly unreachable | Fix action row wrap/scroll at 360–390 px | S |
| U8 | Writers / all | No point-of-use disclosure that English-letter typing sends words to Google | Network log + privacy page [V] | P1 | Mismatch with "writing is private by default" principle | One-line disclosure by the mode switch, link to privacy; see Concept 2 | S |
| U9 | Basic / mobile | 12 tab stops before the editor; no skip link; Rich page lacks `<main>` | B6/B7 [V] | P2 | Slower keyboard and screen-reader entry | Skip link, landmark, group draft banner | S |
| U10 | Voice / Basic | Voice used in ≈0.2% of Basic sessions vs ≈20.5% in Rich (Aug–Sep) | Saved evidence [E] | P2 | Possible discoverability gap [H] | Experiment, see roadmap | S |
| U11 | Console / all | 401s on `/api/documents`, `/api/community/submissions` for signed-out; 404 `logo10.png` on voice page; Cloudflare beacon error on Writers | A4–A6 [V] | P2 | Noise hides real errors | Silence expected 401s; fix path; check CSP | S |
| U12 | Basic / all | Four next-step cards vs cap of three | B5 [V] | P2 | Minor clutter | Decide whether Template Library is a continuation | S |
| U13 | Unaudited | Poetry layout, mixed English/Urdu paragraphs, Word contents, screen reader, text scaling, real devices | Stage 2 §6.3 [U] | — | Unknown | Complete before building anything in these areas | M |

---

## 5. Competitive summary

Details and sources are in Stage 2 §3. What matters for decisions:

- **Closest on documents:** UrduLikho (Word/PDF/HTML export, 41 Pakistan document templates, 388-entry writing library). Weak: PDF is page images; Roman conversion limited.
- **Broadest:** LipiTools (27 tools: OCR, spell check, number-to-Urdu-words, PDF→Word, text compare, application writer). Strong on privacy honesty; weak on fragmentation.
- **Simplest:** UrduWriting (editor on first screen, share via link).
- **Design:** Creaxe (login-gated, paid, no Urdu poetry feature on its homepage).
- **Baseline for typing:** Gboard / Google Input Tools.
- **Avoid copying:** feature-count marketing, contradictory claims, off-topic partner links (Urdu Nigaar), subscribe pop-ups.
- **Write Urdu's distinctive combination [E]:** guest-first writing + real Urdu text input inside a card studio + exports in Word, PDF and PNG + optional accounts. None of the five competitors shows all of these.

---

## 6. Opportunity catalogue (22 items)

Format per item: problem → persona → exists? → proposal / MVP → dependencies / privacy → complexity (S/M/L) → confidence → how to validate. "Gate" means `WU-PLAT-002H` applies. Priority classes are defined in §8.

**Fix and strengthen what exists (P0/P1)**

1. **Urdu punctuation correctness.** Typed `, ; ?` corrupted. Persona 1. Exists: fix on branch. MVP: merge, add browser spec, cover Invoice/Bill/Wedding/social makers. Future: option to type `.` as the Urdu full stop `۔`. S. Confidence high [V]. Validate: automated test; check support mail for prior reports.
2. **Protected tokens in live typing.** Emails, URLs, handles, numbers stay as typed. Persona 1. Exists: paste path only. MVP: reuse protected-token logic per word. M. Confidence high [V]. Validate: benchmark fixtures from `WU-JOURNEY-001B` plus new typed-input cases.
3. **Latin digits by default (owner decision).** Persona 1, 3. Exists: manual "123 → ۱۲۳" converts to Urdu digits on request. Today live typing outputs Arabic-Indic digits (`٢٠٢٦`), which is neither Latin nor the Urdu set, so "keep 2026" needs a change: convert Arabic-Indic output to Latin. MVP: same repair hook as punctuation, with the existing button as the opt-in. S. Confidence high [V on current output; decision made]. Validate: automated test; check that the PDF/Word/PNG exports keep Latin digits.
4. **Remove the TinyMCE "Upgrade" promo.** Persona 3. S. Confidence high [V]. Validate: screenshot check.
5. **Desktop layout stability for tools.** Personas 1–3. M. Confidence medium [V symptom, H cause]. Validate: re-measure CLS across routes after fix, target under 0.1.
6. **Task-first mobile entry on creation tools.** Personas 2, 4. M. Confidence medium [H]. Validate: per-tool entry-point check, then first-action time in Product Pulse.
7. **Accessibility bundle.** Skip link, landmarks, clipped actions, focus order, screen-reader smoke test. Cross-persona. S–M. Confidence high for items found [V], unknown for the rest [U]. Validate: manual screen-reader pass plus axe-style check (not currently in test suite [V]).
8. **Console, telemetry and asset hygiene.** 401 noise, 404 asset, beacon CSP. S. Confidence high [V].

**Trust and privacy (P1/P2)**

9. **Point-of-use privacy line.** "English-letter typing sends each word to Google's service. Direct typing stays on your device." Link to a per-tool "what leaves your device" table in the privacy page. All personas. S. Confidence high [V on the facts]. Privacy: positive. Validate: copy test with five users; guardrail on activation.
10. **Private (on-device) conversion mode.** See Concept 2. L, strategic.

**Writing intelligence (P2, gated)**

11. **Optional "Improve this Urdu" (Fix / Simplify / Tone) in the editor.** See Concept 4. Exists: built through slice C, blocked on provider terms. M (to unblock), then L.
12. **Spelling variants and a personal "my spelling" list.** Problem: phonetic output gives variants ("mohabbat" → `موحبّت`, common form `محبت`) [V]. Proposal: on-device list that remembers a user's preferred spelling per word, plus a small curated common-words table. Exists: per-word suggestions (Backspace) [V from Stage 1 notes]. M. Privacy: stored locally only. Confidence low–medium [H]. Validate: benchmark share of common words that need correction.
13. **Urdu-to-Roman and dual-script companion.** Exists as spec on hold (`WU-JOURNEY-001G`). Keep on hold [H].

**Documents and Work (P1/P2)**

14. **Guided Urdu documents.** See Concept 5. M.
15. **Amount in words.** Insert "Rs. 12,500" as "بارہ ہزار پانچ سو روپے" into invoice, bill, Rich Editor. Persona 4, 3. Exists: not found [U]. LipiTools offers a number-to-words tool (their site claims lakh/crore). S–M. Privacy: on-device. Confidence medium [H on demand]. Validate: GSC/search demand and invoice usage first.
16. **Urdu PDF → text/Word.** Exists: OCR and `WU-DOC-001*` plans. Competitor offers PDF→Word. L. Hold behind the OCR decision [H].
17. **Local "recent work" across tools.** Problem: work is local per tool; guests cannot find yesterday's draft. Exists: My Documents (signed in), draft Restore banners. Proposal: guest-only, on-device list of recent drafts and exports across tools. M. Privacy: local. Confidence medium [H]. Validate: draft-restore usage in Product Pulse.

**Create (P1/P2)**

18. **Card completion path.** See Concept 3. M.
19. **Poetry-aware layout.** Verse/couplet breaks, attribution, balanced Nastaliq line lengths, "sher" presets. Persona 2. Exists: attribution field, auto-fit [V]. M. Confidence medium [H]. Validate: ten real poems rendered; compare against competitor "poetry on image".
20. **All-sizes export.** One design → Status, Instagram post, story, Facebook in one click. Exists: format switcher, per-format export [V from screenshot]. S–M. Confidence medium [H].
21. **Wedding suite (invitation + envelope + event cards).** Exists: wedding maker + Royal Mughal suite. Hold until the wedding evidence (`WU-SHAADI-001-EVIDENCE`) has post-launch usage [H].

**Input (P2)**

22. **Hard-case OCR workspace.** Side-by-side image and text, low-confidence highlighting, multi-page PDF. Exists: OCR with a benchmark (`WU-URDU-OCR-BENCHMARK`). L. Decision needed: browser, cloud or hybrid. Competitor LipiTools offers an on-device-only toggle for OCR, which is a useful pattern [Stage 2]. Persona 3, 5. Confidence medium [H].

**Explicitly not recommended now:** see §11.

---

## 7. Top five concepts

### Concept 1 — Trustworthy Urdu text (correctness pack)

**Problem.** Typed output can be wrong in ways users do not expect: punctuation corrupted, emails/URLs mangled, digits in a non-preferred set, no Urdu full stop. **Target user:** everyday communicators, students (personas 1, 3). **User story:** "When I type a sentence with a question mark, an email address and a year, I get clean Urdu text I can send."

**Solution.** Merge the B1 fix; extend protected tokens to live typing (emails, URLs, @handles, numbers with units); keep Latin digits (`2026`) as the default by converting the Arabic-Indic digits that live typing produces, leaving the existing "123 → ۱۲۳" button as the opt-in; offer `.` → `۔` as an option (default decision needs user input); add a punctuation row to the Basic mobile toolbar that already has Urdu punctuation buttons.

**Main screen / flow.** No new screen. Behaviour change in all writers. Digits stay Latin; the existing "123 → ۱۲۳" button remains for Urdu digits. An optional "Full stop: ۔ / ." setting under "More improvements" is still undecided.

**States.** Default: Urdu punctuation marks and Latin digits. Edge: user pastes mixed English/Urdu; protected tokens remain Latin. Error: if Google is unreachable, existing "conversion is not responding" alert applies [V].

**Mobile.** Settings reachable with one tap on 360 px; no new fixed UI.

**Accessibility.** Toggles are native buttons with `aria-pressed`; announce changes via the existing live region.

**Technical.** Reuses `input-mode.js` repair hook (done), `batch-transliteration.js` protected-token regex, `roman-urdu-local.js` digit logic [U on the latter]. No backend. No external service beyond the existing one.

**Acceptance criteria.** (1) Typing `hai, hai; hai?` yields `ہے، ہے؛ ہے؟` on every page that loads `google_jsapi.js`. (2) Typing `abc@test.com` and `https://write-urdu.com` keeps them Latin. (3) Typing `2026` outputs Latin `2026` (not `٢٠٢٦`); the existing "123 → ۱۲۳" button still converts on request; PDF/Word/PNG exports keep whichever digits are in the text. (4) Cursor stays in place when editing mid-text. (5) Browser spec runs in CI for Basic, Rich, Card Studio, Gallery.

**Validation.** Automated tests plus the existing 106-fixture benchmark (`WU-JOURNEY-001B`) as a regression control; interview five Urdu writers on full stops (digits are decided).

**Success metrics.** Share of sessions that use "Insert Urdu question mark" or "123 → ۱۲۳" (should fall), copy success after text (should not fall). **Guardrails:** first-input latency; conversion failure rate; no change to English-letter → Urdu word conversion.

### Concept 2 — Private mode: on-device conversion with honest disclosure

**Problem.** Typing in English letters sends every word to Google's transliteration service [V network log]. The privacy page discloses it, but the writing screen does not, and it conflicts with the stated principle of writing private by default. People writing sensitive text (health, legal, family) have no private choice. **Target user:** everyone, especially students and professionals; personas 1, 3, 4. **User story:** "I want to know when my words leave my device and be able to keep them local."

**Solution.** Two parts. (a) Disclosure: a one-line note beside the mode switch ("English letters → Urdu sends each word to Google's typing service. Type Urdu directly to stay fully on this device"). (b) Private mode: use the existing on-device engine for English-letter conversion when selected, labelled with honest quality ("works best for common words"). Fall back to Google only if the user opts in per session.

**Main screen / flow.** On Basic/Rich: the existing three buttons gain a small "Private" toggle or a fourth option under "More". First use shows a one-time explanation. Quality notice appears only if a word is not recognised (same pattern UrduLikho uses: unrecognised words stay Latin).

**States.** Default stays Google-backed until benchmark results justify changing it. Empty: no words typed. Error: unrecognised word stays as typed and is underlined; user can switch to Google for that word.

**Mobile.** Toggle is one tap and fits the existing first-screen reserve [V: reserve measured in `home first-paint` tests].

**Accessibility.** Toggle announces its state; disclosure text is real text, not a tooltip.

**Technical.** `js/roman-urdu-local.js` (≈814 lines) already powers the Invoice generator's on-device mode, with Google opt-in [V from IG-005 spec text]. Needs: a quality benchmark of on-device vs Google on the 106 fixtures (Google-backed batch scored 71.8% after improvement [V from spec]); wiring in Basic/Rich; per-word fallback UX. No backend. Maintenance: the dictionary becomes a product asset to maintain.

**Acceptance criteria.** (1) Benchmark result recorded before any default change. (2) Private mode produces zero network requests to `inputtools` or `google.com` while typing (checked by test). (3) Disclosure appears on Basic, Rich and Card tools and matches the privacy page. (4) Switching modes keeps text intact. (5) Unrecognised words remain visible and editable.

**Validation.** [X] Benchmark first. If on-device scores far below Google, ship the disclosure only and keep Private mode as an opt-in "basic" mode [H]. Five-user comprehension test of the copy.

**Metrics.** Opt-in rate; Urdu-success ÷ viewed per mode; copy rate. **Guardrails:** activation of default flow must not fall; time to first Urdu.

### Concept 3 — Card completion path: from words to a finished card

**Problem.** Card Studio drew 40 canvas edits but 3 exports in an Aug–Sep window [E, saved evidence; later fixes under `WU-UXR-002` and the Nov audit are in flight and not re-measured here]. On mobile the text field sits several screens down [V]. People who just want a nice card face a studio. **Target user:** poetry/greeting creators (persona 2), social posters (1). **User story:** "I paste my sher and get three good-looking cards in one tap, then send or save one."

**Solution.** Keep Studio for control, but front it with a result-first step: the user enters text once, sees 3–6 text-length-aware previews (the Gallery already compares designs against the user's text [V]), picks one, then downloads for the destination format (Status, Instagram, Facebook) in one step. Add poetry layout (verse breaks, attribution) and all-sizes export.

**Main screen.** Top: text field with the Roman/Urdu input. Below: grid of live previews (reuses `card-gallery.js` and `card-background-registry.js`). Selected card opens a sheet with "Download for WhatsApp Status / Instagram post / Facebook", "Edit in Studio", "Share link". On mobile the sheet is bottom-docked.

**States.** Empty: example sher with "Use this". Loading: skeleton previews. Error: if a background fails, fall back to a plain preset and show a one-line notice. Overflow: warn and auto-fit (exists as `fitWarning` [V]).

**Accessibility.** Previews are buttons with accessible names; focus returns to the grid after closing the sheet; no motion required.

**Technical.** Heavy reuse (Gallery, Studio, `social-maker-core.js`, share/publish). New: poetry layout presets, "download all sizes", and measurement events. No new backend.

**Acceptance criteria.** (1) From first keystroke to downloaded PNG in at most three taps on 390 px. (2) Preview grid renders without layout shift above 0.1. (3) Poetry mode keeps line breaks and balances line lengths on 10 real poems. (4) All-sizes export produces the right dimensions per format. (5) No user text leaves the device unless Publish & Share is chosen (existing privacy line preserved [V]).

**Validation.** First re-measure the export funnel in Product Pulse to confirm the 40→3 gap still holds [U]. Then a five-user task test (Task 4 in §9).

**Metrics.** Export completion ÷ canvas-open sessions; time to first export. **Guardrails:** share-page referral starts; Core Web Vitals; no extra ads in the studio (backlog rule).

### Concept 4 — "Improve this Urdu": optional, reviewable AI help in the editor

**Problem.** Users who write formal Urdu (applications, letters, posts) cannot easily check spelling, clarity or tone. Competitors offer small spelling lists (UrduLikho) or a spell-check tool (LipiTools); none shows an in-editor review-and-accept flow. **Target user:** students, office writers (persona 3). **User story:** "I select a paragraph, ask for a simpler or more formal version, see the change, and accept or reject it."

**Solution.** Already specified as `WU-AI-001` with slices A–C built and tested; production is blocked by a provider-terms gate (`WU-AI-001-PROVIDER-TERMS-MATRIX`). Home screens already show an "AI writing AI" button [V]. This concept is therefore to **close the gate decision and ship a narrow MVP**: Fix, Simplify and Formal on the selected text, each as a diff the user must accept, with an age gate and per-request consent that names what is sent.

**Flow.** Select text → "Improve" → choose action → consent line ("This sends the selected text to <provider>. Not saved.") → side-by-side result with accept/reject → undo-able change.

**States.** Empty selection: disabled with hint. Loading: inline spinner and cancel. Error: plain message, text unchanged. Offline: action hidden.

**Mobile.** Bottom sheet; the selected paragraph stays visible.

**Accessibility.** Result is real text in a live region; accept/reject are buttons; keyboard shortcut optional.

**Technical.** Existing `js/ai-writing-assistant.js`, `ai-writing-age-gate.js`, `ai_writing_usage` table (migration 0011) and `/api/` backend. Needs the provider-terms decision and a quality benchmark (`scripts/ai-writing-benchmark`). External service required. Cost and abuse controls already specified [U on current limits].

**Acceptance criteria.** (1) Nothing is sent until the user clicks the action and sees the consent line. (2) Original text is never overwritten without an accept. (3) Benchmark results recorded for Fix and Simplify before launch. (4) The assistant is hidden when the provider is unavailable. (5) No text content in analytics.

**Validation.** Provider terms review first (blocking). Then a task test with 8 users on Fix and Simplify; compare edit-accept rates.

**Metrics.** Accept rate, repeat use, task-success rating. **Guardrails:** complaints about wrong Urdu, cost per active user, no drop in non-AI flows.

### Concept 5 — Guided Urdu documents: applications, letters and notices

**Problem.** Students and office users search for "leave application in Urdu", "complaint letter" and similar. Write Urdu has 12 ready templates [V]; UrduLikho lists 41 Pakistan document types (court, police, stamp paper, utilities) [Stage 2]. A template still leaves the user to find and fill each field. **Target user:** students, office workers, parents (personas 3, 6). **User story:** "I choose 'leave application', answer five questions, and get a correctly formatted Urdu letter I can edit and export."

**Solution.** A guided fill-in layer on top of existing templates and the Rich Editor: short form → generated document in the editor with Urdu digits, correct address block, date and signature, then export. Content stays local. Start with the 12 existing templates; add new ones only where search or usage data justifies them (follows `WU-JOURNEY-001D`).

**Main screen.** Left (or top on mobile): 4–6 labelled fields with Urdu and English labels and Roman input per field. Right/below: live document preview. Button: "Open in editor". Includes amount-in-words and date helpers (items 15 and 3).

**States.** Empty: example values. Error: field validation with plain text. Partial: any field can be skipped; placeholders remain highlighted in the editor.

**Mobile.** One field per screen with a persistent preview button; keyboard does not cover the preview.

**Accessibility.** Real labels, error messages tied to fields, logical focus order.

**Technical.** Reuses `template-library-core.js`, `urdu-writing-templates.html` data, the Rich Editor and handoff runtime. New: field schema per template. No backend. Avoid thin per-template SEO pages (backlog rule).

**Acceptance criteria.** (1) From template choice to finished document in under two minutes on mobile. (2) All fields support Roman input and direct Urdu. (3) Output exports to Word/PDF with correct RTL and digits. (4) No content leaves the device. (5) Each added template passes `templates:check`.

**Validation.** Query demand from Search Console exports for each document type; five-user task test (Task 7).

**Metrics.** Template-to-export completion; time to export. **Guardrails:** Rich Editor engagement; no thin-page indexing.

---

## 7a. Technical assessment (summary)

- **Reusable foundations [V]:** workspace/handoff registry; `input-mode.js` as a cross-page hook (used by B1); shared card background registry and art kit; template library core; share/publish pipeline; account and document APIs on D1; AI assistant slices A–C; on-device Roman engine.
- **Constraints [V]:** protected `google_jsapi.js` (cannot change); heavy per-tool modules (Wedding ≈1,147 lines, Invoice ≈1,155, Card Studio ≈689) with separate cores; no automated accessibility test; layout shift originates after first paint on desktop (cause unconfirmed [H]).
- **Duplication candidates [H]:** several transliteration adapters (`card-gallery-transliteration.js`, `wedding-invitation-urdu-input.js`, `bill-generator-urdu-input.js`) around one control; confirm before building private mode so it is added once.
- **Backend needs:** none for Concepts 1, 2, 3, 5; Concept 4 needs the existing provider route and rate limits.
- **Performance:** B1 repair adds a capture-phase listener per document and a one-time scan on input; negligible. Concept 3 adds preview rendering cost, which must stay within current Card Gallery budgets [U].
- **Maintenance:** Private mode adds a dictionary asset; guided documents add per-template schemas; both are testable offline.

---

## 8. Prioritisation

Method: user value, frequency × reach, completion impact, cognitive load, differentiation, feasibility, effort, confidence, upkeep. I did not compute numeric RICE scores because most inputs are hypotheses; ranking is judgement, with UX weighted highest.

**P0 — broken or untrustworthy**
- U1 punctuation (fix ready on branch)
- U2 protected tokens in live typing
- U4 TinyMCE "Upgrade" promo (trust)
- U8 point-of-use disclosure of Google conversion (trust)

**P1 — high-value, low-to-medium complexity**
- U3 Latin digits (`2026`) instead of Arabic-Indic
- U5 desktop layout stability
- U6 task-first mobile entry (after per-tool check)
- U7 clipped actions; U9 accessibility bundle
- Concept 3 diagnosis (re-measure export funnel), then its MVP
- Item 17 local recent work (after usage check)

**P2 — strategic**
- Concept 2 private mode (benchmark-gated)
- Concept 4 AI improve (gated on provider terms)
- Concept 5 guided documents
- Items 12, 15, 19, 20, 22

**P3 — future or hold**
- Items 13, 16, 21 and the ideas in §11.

---

## 9. Roadmap

Everything respects the `WU-PLAT-002H` gate: items 1–30 days are bug fixes, trust and measurement; new capabilities start only after the gate's evidence review.

**First 30 days — correctness, trust, stability**

| Item | Benefit | Pri | Effort | Depends | Main risk | Validation |
|---|---|---|---|---|---|---|
| Merge B1 fix; add browser spec; cover Invoice/Bill/Wedding/social | Correct punctuation everywhere | P0 | S | Review of branch | Cached old JS (sw cache) [U] | Browser spec; prod check after deploy |
| Protected tokens in live typing | Emails/URLs survive | P0 | M | `WU-JOURNEY-001B` fixtures | Regressions to word conversion | Benchmark control stays at ≥ current score |
| Remove TinyMCE promo | Trust | P0 | S | Confirm option | None | Screenshot |
| Point-of-use Google disclosure | Honest privacy | P0 | S | Copy review | Activation dip | Guardrail in Product Pulse |
| Convert typed digits to Latin `2026` (owner decision) | Predictable numbers | P1 | S | Same hook as B1 | Users who expect Urdu digits | Automated test; existing button remains |
| Desktop CLS investigation then fix | Stable editing surfaces | P1 | M | Root-cause check | Fixing symptom only | Re-measure all 14 routes |
| Clipped mobile actions; a11y bundle; console hygiene | Reach and polish | P1–P2 | S | None | None | Viewport tests |
| Re-measure card export funnel; per-tool entry-point check | Evidence for Concepts 3 and U6 | P1 | S | Product Pulse access | None | Report |

**Days 30–90 — workflows**

| Item | Benefit | Pri | Effort | Depends | Main risk | Validation |
|---|---|---|---|---|---|---|
| Concept 3 MVP (preview-first card flow, all-sizes export) | More cards finished and shared | P1 | M | Funnel re-measure | Duplicates Gallery/Studio | Task test 4 |
| Private-mode benchmark and disclosure | Evidence for the strategic bet | P2 | M | Fixtures, local engine | On-device quality low | Benchmark report |
| Concept 5 on the 12 existing templates | Faster formal documents | P2 | M | Search demand check | Thin content, SEO risk | Task test 7 |
| Local recent-work list | Fewer lost drafts | P1 | M | Draft-restore usage | Privacy copy | Interviews |
| Resolve AI provider-terms decision | Unblock or retire Concept 4 | P2 | S | Legal review | Terms not acceptable | Decision memo |

**Months 3–6 — strategic launches (only if validated)**

| Item | Benefit | Pri | Effort | Depends | Main risk | Validation |
|---|---|---|---|---|---|---|
| Private mode launch (if benchmark supports) | Distinct privacy position | P2 | L | Benchmark | Maintenance of dictionary | A/B on opt-in and activation |
| AI Improve MVP (Fix, Simplify, Formal) | Quality for formal writers | P2 | L | Provider terms, benchmark | Cost, trust, wrong Urdu | Task test, accept rate |
| Guided documents beyond 12 templates | Breadth | P2 | M | Demand evidence | Low-value templates | GSC + completion |
| OCR correction workspace | Better extraction | P2 | L | Cloud/browser decision | Cost, privacy | OCR benchmark |

Keep the roadmap small. If only three things ship in six months, they should be Concept 1, the disclosure, and Concept 3.

---

## 10. Measurement and validation

### 10.1 Quality indicators (user-benefit, not vanity)

- Time to first useful Urdu; Urdu-success ÷ viewed (already the trusted metric [V from Oct audit]).
- Copy success; export success and failure (migration 0021 exists [V]).
- Share link created and opened; referred meaningful start (`WU-SHARE-001R`).
- Card export ÷ canvas-open sessions.
- Draft restore success; draft loss reports.
- Repeat use of the same task within 30 days (local counter, aggregate only).
- User-reported satisfaction (see below), accessibility issues resolved.
- A *negative* indicator: use of "Insert Urdu question mark" and "123 → ۱۲۳" buttons should fall after Concept 1.

### 10.2 Event taxonomy (privacy-safe)

Aggregate counts only. No text, names, file contents, images or free-form strings. Reuse the existing allow-listed rollup pipeline (`functions/api/events.js`). Names illustrative.

| Event | Purpose | Allowed fields |
|---|---|---|
| `input_mode_selected` | Mode choice incl. private | mode, route, device class |
| `punctuation_repaired` | How often B1-type repair fires | route, device class (count only) |
| `protected_token_kept` | Emails/URLs preserved | token class (email/url/handle), route |
| `text_copied` / `export_completed` / `export_failed` | Completion | format, route, error category |
| `tool_handoff_completed` | Cross-tool flow | from, to, edge id |
| `card_preview_selected` / `card_export_completed` | Concept 3 funnel | preset id, size id |
| `doc_template_started` / `doc_exported` | Concept 5 funnel | template id, format |
| `ai_action_requested` / `ai_change_accepted` | Concept 4 | action id, accepted/rejected |
| `draft_restored` | Loss recovery | route |
| `satisfaction_response` | One optional question after a completed task | score 1–5 only |

Gaps seen: no in-product satisfaction signal; no event for text-quality outcomes; hourly rollups cannot be de-duplicated by session [V from Oct audit].

### 10.3 Usability tasks (8)

Run with 5–8 participants each from the target personas, on their own phones where possible. Not yet conducted.

| # | Task | Start | Observe | Success | Likely friction | Ask afterwards |
|---|---|---|---|---|---|---|
| 1 | First-time user types a short Urdu message ending in a question | Home, mobile | Where they tap first; mode choice; punctuation | Correct Urdu text with `؟`, copied | Disclosure, mode names | "What did you think the three buttons do?" |
| 2 | Convert a longer Roman paragraph with an email and a year | Home | Edits needed; protected tokens; digits | Text usable without manual repair | B2/B3 | "Would you send this as it is?" |
| 3 | Speak instead of type | Home | Voice discovery, permission prompt | Accepted spoken text | Permission, mode | "How did you decide to speak?" |
| 4 | Make a greeting or poetry card and save it | Card Gallery | Entry, preview choice, export | PNG saved in under 3 minutes | Entry point, format sizes | "Which design did you want and why?" |
| 5 | Create a wedding invitation | Wedding maker | Fields, language, export | Print-ready export | Choice overload | "What was missing?" |
| 6 | Extract text from an Urdu image | OCR | Upload, correction, continue | Corrected text in writer | Accuracy, correction UI | "How did you know what to fix?" |
| 7 | Student writes an application and exports a PDF | Writing Templates / Rich | Template choice, fields, export | PDF with correct Urdu | Fields, digits | "Would you submit this?" |
| 8 | Save writing and return the next day | Basic → sign in or local | Findability of draft | Draft reopened | Guest vs account | "Where did you expect it to be?" |

**Interview script (10 minutes).** (1) What do you use to write Urdu now, on phone and on computer? (2) Tell me about the last time you needed Urdu text for something. (3) What did you do with it afterwards? (4) What annoyed you? (5) After the task: "What did you expect to happen when you tapped …?" (6) "If text were sent to another company to convert it, would you want to be told? Where?" (7) "What would make you come back?" Record only notes and task outcomes. No recordings of their writing.

---

## 11. What we should NOT build (now)

1. **A generic AI chatbot or an AI "tools directory."** Prior research (`WU-AI-001`) reaches the same view; the value is inside the editor.
2. **A Canva-style open design editor.** Creaxe covers that space with paid tiers and a login; Write Urdu's edge is fast, text-first Urdu cards.
3. **Dozens of thin template or keyword landing pages.** Violates the backlog's SEO guidance and the brief's rule against page-count growth.
4. **Mandatory sign-in or sign-up prompts for core tools.** Contradicts the guest-first principle.
5. **Gamified streaks and points in typing practice.** Weak evidence; adds engagement for its own sake.
6. **Community expansion (profiles, follows, challenges) before moderation, copyright and cost are costed.** `WU-COMMUNITY-001` acceptance is still pending.
7. **A fourth or fifth card entry point.** Consolidate before adding.
8. **Copying LipiTools' 27-tool breadth.** Add a utility (such as amount-in-words) only when demand evidence exists.
9. **Silent AI or server processing of user text.** Everything must be opt-in and named at the point of use.
10. **A browser extension or full offline PWA now.** No evidence of demand; a service worker and manifest already exist [V].

Also consider **simplifying**: merge or clarify the overlap among Card Studio, Gallery and Ready-made Cards (one flow, different starting points) once Concept 3 is validated.

---

## 12. Decision document

**Five most important problems to solve**
1. Corrupted or mangled typed text (punctuation, emails/URLs, digits).
2. Honesty about where writing goes (Google conversion) at the point of use.
3. Unstable, cluttered desktop surfaces (layout shift, promo button).
4. Card creation that stalls before export, and text fields far down on mobile.
5. No evidence on Urdu rendering, accessibility and real-device behaviour beyond what this audit covered.

**Five strongest new opportunities**
1. Private on-device conversion mode (benchmark-gated).
2. Result-first card flow with poetry layout and all-sizes export.
3. Guided Urdu documents on existing templates.
4. Optional, reviewable AI improve (provider-terms-gated).
5. Amount-in-words for invoices, bills and documents.

**Five improvements to existing tools**
1. Merge the punctuation fix and add the browser spec.
2. Protect emails and URLs in live typing.
3. Remove the TinyMCE "Upgrade" button.
4. Fix clipped mobile actions and add a skip link and landmarks.
5. Make desktop layout stability a release check across all tools.

**Three strategic bets for the next six months**
1. Be the most trustworthy Urdu writing surface: correct text and visible privacy.
2. Make finishing a card or document a two-minute job.
3. Add AI help only where users can review it and see what is sent.

**Three things to stop or avoid**
1. Adding tools for count or SEO.
2. Treating mobile as done: only the home page and Rich Editor are verified mobile-first.
3. Shipping text-handling changes without a typed-input test (B1 went unnoticed because none existed).

**The single most important product direction.** *Make every Urdu word the user writes correct, private and one step from where it is going.*

---

## 13. Open questions for you

1. ~~Default for digits~~ **Decided 2026-12-05: Latin `2026`.** Still open: the Urdu full stop `۔` (type `.` as `۔` or leave as `.`).
2. Should the B1 branch be pushed and a PR opened, and do you want a service-worker cache bump in the same release?
3. Can you give access to Product Pulse or a recent export, so the card funnel and Voice-adoption numbers (both Aug–Sep) can be refreshed before Concept 3 and the Voice experiment are specified further?
4. Which of the five concepts do you want specified to a designer/engineer-ready level first?
