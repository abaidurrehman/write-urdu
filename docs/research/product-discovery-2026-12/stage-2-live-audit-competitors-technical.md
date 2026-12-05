# Write Urdu Product Discovery — Stage 2: Live Audit, Competitors, Technical Map

**Date:** 2026-12-05
**Status:** Stage 2 of 3 (draft for review). Builds on [stage-1-synthesis.md](stage-1-synthesis.md). No code or data changed.
**Written for:** the founder/product owner, to decide what Stage 3 (opportunities, specs, roadmap) should prioritise.

Evidence labels: **[V]** verified in this stage, **[E]** evidence-backed conclusion, **[H]** hypothesis, **[U]** unverified, **[X]** suggested experiment.

**Correction to Stage 1:** I wrote that Google Analytics did not appear to be used. `urdu-editor.html` contains a Google Analytics gtag block, so GA tags exist on at least some pages. Whether anyone reads GA data is unknown. Telemetry for product decisions is still the first-party D1 rollups [V].

---

## 1. Scope and limits of this stage

**What I did**
- Loaded 20 production routes at three viewports (360×800, 390×844 mobile emulation; 1366×768 desktop) on 2026-12-05 with Playwright/Chromium. Ads and analytics requests were blocked, so no test traffic reached production metrics.
- Per page I recorded: first visible editable field and how much of it is on screen, layout shift (CLS) over the first ~2.5 s, horizontal overflow, count of tap targets under 44 px, console and HTTP errors, and visible "Continue" actions. I took screenshots for the home page, Rich Editor, Card Studio and OCR.
- Fetched competitor pages as text (not rendered) and reviewed them. I did not run their tools.
- Read the source file inventory.

**What I did not do**
- No typing, conversion, voice, OCR upload, or export tests. So Urdu rendering, mixed-script behaviour, PDF/Word/PNG fidelity, poetry layout and cursor/selection behaviour are **not audited yet** [U].
- No screen reader, keyboard-only or text-scaling audit. No real iOS/Android device.
- Each metric is a single run. Lab numbers vary, so treat differences below roughly 0.05 CLS as noise.
- "First editable field" is the first visible textarea/input/contenteditable. On creation tools the intended entry point may be a template picker instead, so those rows are a prompt to look, not a verdict [H].

## 2. Live audit results

### 2.1 What is working [V]

- **Home, mobile:** the writer is first. At 360×800 the editor starts at y≈443 and 357 of 384 px are on screen. CLS is 0.013–0.016. This resolves the October finding (editor at y=1357 then jumping, CLS 1.78 on Android emulation). Input choices ("English letters → Urdu", "Type Urdu directly", "Speak Urdu") sit directly above the editor.
- **Rich Editor, mobile:** the editor starts at y≈448 with 352–367 px visible. CLS is 0.006–0.010.
- **Urdu Keyboard, mobile:** the field starts at y=232 and is fully visible.
- **No horizontal scroll on any of the 60 page loads.**
- All 60 loads returned HTTP 200.

### 2.2 Findings

| # | Finding | Device | Evidence | Severity | Note |
|---|---|---|---|---|---|
| A1 | **Desktop layout shift is high on most tools** even though mobile is near zero. At 1366×768: Rich Editor 0.93, Card Studio 0.96, Cards 0.77, Wedding 0.33, Invoice 0.43, QR 0.42, Stylish Text 0.54, WhatsApp 0.50, Instagram 0.45, Keyboard 0.38, Gallery 0.31, Name Art 0.31, Bill 0.29, Writers 0.28. Home is 0.018 and is the exception. | Desktop | Playwright PerformanceObserver, one run each | High [E] | Recorded over the first ~2.5 s with ads blocked, so ad insertion does not explain it. Likely cause is JS building the shell or toolbar after first paint, which the October audit found on the home page. Cause not confirmed [H]. Mobile viewport CLS ≈0 on the same pages is a notable contrast. |
| A2 | **Creation tools: no input in the first mobile screen.** First editable field at y≈ Card Studio 2080, WhatsApp Status 3000, Instagram 1200, Name Art 900, Invoice 1750, Bill 2800–2900, QR 1630, Typing Practice 3000, Writing Templates 5800–5900, OCR 1500, Voice Typing 1500, Cleaner 780–860 (viewport height 800–844). | Mobile | Same | Medium [E] for position, [H] that it hurts completion | Card Studio's screenshot shows a "same design, different format" switcher, then an undo/redo block, then a workspace stack before the Content step. Bottom step bar (Content/Format/Style/Export) is good. Whether users get lost before the text field is unmeasured. Compare with Name Art (a name field is first by design per source). Check each tool's real entry point before acting [U]. |
| A3 | **TinyMCE "Upgrade" promo button appears in the Rich Editor menu bar** (visible in the desktop screenshot, beside File/Edit/View…). The `tinymce.init` in `urdu-editor.html` sets no `promotion` option. | Desktop | Screenshot and source | Medium (trust) [V] | Write Urdu's promise is free core tools. An "Upgrade" button suggests a paid tier that does not exist and links to a third party. Confirm the `promotion` default for the bundled TinyMCE version before fixing [U]. |
| A4 | Anonymous visits trigger **401 responses** from `/api/documents` and `/api/community/submissions` on writer pages. | All | Network log | Low [V] | Console noise for signed-out users. Possibly intended probes for sign-in state. Worth silencing so real errors stand out. |
| A5 | `/tools/image/logo10.png` returns 404 on `/tools/urdu-voice-typing`. | All | Network log | Low [V] | Relative asset path bug. Logo path elsewhere is `/image/logo10.png`. |
| A6 | A console error on `/urdu-writers` says loading the Cloudflare Insights beacon script was blocked. | All | Console | Low [V] that an error occurs, cause [U] | Could be a content-security-policy rule. Check whether this page loses first-party analytics. |
| A7 | **Home, laptop 1366×768:** 237 of 476 px of the editor are visible without scrolling, up from about 116 px in October. | Desktop | Playwright | Medium [V] | Improved. About half the editor is still below the fold. Rich Editor shows 161 of 355 px. |
| A8 | **Small tap targets:** counts of controls under 44×44 px include 11/69 on home (360 px), 44/78 on Rich Editor, and 50–52/75 on Invoice. | Mobile | DOM measurement | Needs review [H] | The count includes inline links, which have looser rules, and the on-screen keyboard keys (64/66 on `/urdu-keyboard`) that are small by design. I did not separate primary controls from links. Do not act on the raw count. |
| A9 | **"Continue…" actions present at page load only on OCR, Cleaner and Voice Typing** ("Continue writing", "Continue in WriteUrdu"). Not present at load on Basic, Rich, Card tools or others. | Both | Visible-text scan | Not a defect on its own [E] | The design reveals continuation after useful text, so absence at load is expected for writers. I did not type text, so whether continuation appears after text, and consistently across tools, is **untested** [U]. |

## 3. Competitive analysis

All data comes from public pages fetched as text on 2026-12-05. These are the sites' own statements, not tested behaviour, and I could not see ads, rendered design or policies. Treat them as claims.

| | Write Urdu (verified in Stage 1/2) | UrduLikho | LipiTools | UrduWriting | Urdu Nigaar | Creaxe | Gboard / Google Input Tools |
|---|---|---|---|---|---|---|---|
| Roman→Urdu | Per-word, as you type | Mapped common words only; unknown words stay Latin; preview then insert | Dedicated tool, plus Hindi/Sindhi variants | Separate page | Dictionary of ≈377 words | No | Yes, on-device (since 2017 per Dawn) |
| Direct keyboard | Yes | Device layout and on-screen pad | Phonetic typing pad | On-screen phonetic, 3 layers | Fixed phonetic map, no autocorrect | No | Native layouts |
| Rich editor / documents | TinyMCE editor, Word/PDF/image export | Ribbon editor with print, Word, PDF (page image), HTML, templates (41 Pakistan documents), library (388 entries), contents/footnotes | No general editor | Single page editor, print/TXT/HTML | Keyboard + Word counter, TXT download | Design editor, login-gated | No |
| Voice | Yes | "Speak" mode | Not on home page | "Voice Type" shown, mechanism unstated | "Voice" button, unexplained | No | Native voice |
| OCR | Yes | Not seen | Yes, with on-device option | Menu link only | Not seen | No | No |
| Spelling/grammar | AI assistant built, not enabled | Small common-spelling list | Spell checker tool | Not seen | Not seen | No | System correction |
| Translation | Voice translator, doc translator planned | Explicitly not offered | English↔Urdu (online service, disclosed) | Not seen | Not seen | No | No |
| InPage ↔ Unicode | Yes | Yes (Unicode ↔ InPage) | Yes, plus PDF→InPage, .inp→Word | Yes | Not seen | No | No |
| Cards / design | Large: Card Studio, Gallery, ready-made cards, social makers, wedding | Not seen | Poetry on image, name calligraphy | Not seen | Text image maker | 17,000+ templates, true Urdu type claimed, AI image/video, paid tier ($1.99/mo shown), Android app, login | No |
| Accounts | Optional | None | None | None, optional newsletter popup | None | Login required for editor | Google services |
| Privacy statement | Local-first, optional sync | "Stored in this browser" | Explicit, names exceptions (OCR, translators) | "No server" for share link | "Data stays in browser" | Not shown | n/a |
| UI languages | English + Urdu | Mixed English/Urdu labels | English + Urdu switch | Mixed, no switch seen | EN/اردو toggle | Multilingual | System |

**Sources:** [UrduLikho](https://urdulikho.com/), [Urdu Nigaar](https://www.urdu-nigaar.com/), [LipiTools](https://lipitools.com/), [UrduWriting](https://urduwriting.com/), [Creaxe](https://creaxe.com/), [Google Input Tools](https://www.google.com/inputtools/try/), [Gboard help](https://support.google.com/gboard/answer/6380730), and [Dawn on Gboard Roman Urdu](https://www.dawn.com/news/1351175) (2017). I found no 2026 Gboard Urdu changelog. A web search could not surface urdulikho, urdu-nigaar or lipitools by name, so those entries rely only on fetches of their own pages.

### What each does well, what to learn, what to avoid

- **UrduLikho** is the closest rival to Write Urdu's document side. Strengths: 41 Pakistan-specific document templates in 11 categories (court, police, stamp paper, utilities, school), a writing library, Urdu digit conversion, footnotes. Weakness: its PDF is page images and Roman conversion is limited. *Learn:* breadth of everyday formal templates (Write Urdu ships 12). *Avoid:* a dense ribbon with ten tabs.
- **LipiTools** is the breadth competitor: 27 tools around InPage, PDF/Word conversion, OCR, spell check, text compare, number-to-Urdu-words, an application writer, poetry on image. Its privacy copy names what leaves the device. *Learn:* the honest exception labelling ("OCR and translators send data online") and a per-tool "Report a conversion problem". *Avoid:* a 27-tool catalogue with overlapping names, which is the fragmentation your brief warns against.
- **UrduWriting** is a single-screen writer with Urdu/Arabic/Farsi, on-screen keyboard, dark mode and share-by-link. *Learn:* instant editor on first screen. *Avoid:* a subscribe popup and crowded duplicate navigation.
- **Urdu Nigaar** is a font/blog site with a small tools section. Its own pages contradict each other (Google Translate vs dictionary; 200+ vs 377 words). Its FAQ recommends four third-party "partner platforms" that look like gaming sites. *Avoid:* contradictory claims and off-topic partner links, which erode trust.
- **Creaxe** is a general design studio with Urdu type claims, paid tiers and a login wall. Its homepage shows no Urdu poetry or quote feature. *Learn:* nothing to copy wholesale. *Differentiation:* Write Urdu's guest-first, poetry/greeting-focused flow with real Urdu text input inside the design tool is something its homepage does not show.
- **Gboard / Google Input Tools** set the on-device baseline for typing Urdu on a phone. This is the real competitor for messaging. Write Urdu's value must come from tasks a keyboard cannot do: documents, images, export, sharing, cleaning, conversion.

### Preliminary implications [H]
1. Typing alone will not win against native keyboards. Document, design and conversion workflows are the differentiators.
2. Breadth of Pakistan-specific formal templates is a visible gap against UrduLikho (12 vs 41). Check against existing Search Console evidence (`WU-JOURNEY-001D`) before building more, to avoid thin template pages.
3. Utility tools LipiTools offers that Write Urdu may lack: number-to-Urdu-words, text compare, PDF→Word for Urdu, Gurmukhi↔Shahmukhi. Each needs a demand check. None is evidenced yet.
4. Explicit privacy exceptions per tool is a trust practice worth matching. Write Urdu's Card Studio already says what stays on-device.

## 4. Technical map (from the file inventory; behaviour not yet read)

[V] for names and sizes, [U] for how modules actually behave.

- **Stack:** static HTML pages plus a large set of plain JS modules (`js/`, ≈147 files, ≈38,500 lines), Cloudflare Pages Functions for the API, D1 for telemetry, accounts, documents, share artifacts and community publishing (23 migrations). Auth.js on D1.
- **Shared handoff layer:** `workspace-journey-registry.js`, `workspace-handoff.js`, `workspace-next-step.js`, plus `core-continuity.js`, `text-handoff.js`, `growth-request-arbiter.mjs`. The registry is the single definition of which tool leads to which. Reuse for any new "Continue with" edge.
- **Possibly overlapping modules [H]:**
  - Transliteration entry points: `roman-urdu-local.js` (814 lines), `roman-urdu-converter.js`, `batch-transliteration.js`, `card-gallery-transliteration.js`, `bill-generator-urdu-input.js`. This is probably one engine with adapters. Worth confirming before adding input features.
  - Document generators: `invoice-generator.js` (1,155 lines), `bill-generator.js` (729), `invoice-document.js`, `invoice-pdf-text.js`, `bill-generator-core.js`. Shared renderer exists for invoices per the spec. Bill reuse level is unverified.
  - Card family: `card-studio.js`, `card-gallery.js`, `social-maker-core.js`, `social-direct-workspace.js`, `name-art.js`, `urdu-wedding-invitation-maker.js` (1,147 lines) with `wedding-design-library.js` (1,193). Shared pieces: `card-background-registry.js`, `card-art-kit.js`.
- **Offline:** service worker `sw.js` (cache v75) pre-caches 14 pages plus CSS. The manifest exists. Offline coverage of editing tools beyond the shell is unknown [U].
- **Testing:** about 215 test files and a Playwright suite. I did not find an automated accessibility test (no axe or similar by filename) [V for the filename search only].
- **Accessibility signals:** `aria-live` regions exist on several tools; `role="dialog"` appears once on the Rich Editor and not on the home page's HTML. Reduced-motion rules appear in about ten CSS files but not as inline rules on the pages I checked. A real audit is still to do [U].
- **TinyMCE:** self-hosted in `/tinymce`. The "Upgrade" button (A3) comes from this component.

## 5. What Stage 2 changes about the opportunity list

- **Raise:** desktop layout stability across creation tools and Rich Editor (A1). It is measurable and affects the most-used pages, but it needs a root-cause check first.
- **Raise:** removing the TinyMCE "Upgrade" button (A3). Small fix with a real trust payoff.
- **Keep, with caution:** creation tools' mobile first screen (A2), but verify the intended entry point per tool before treating it as a defect.
- **Hold:** most new-tool ideas inspired by LipiTools until demand data exists.
- **Still blind:** Urdu rendering and export quality, accessibility, real-device behaviour, and whether continuation works end to end after text is entered.

## 6. Interaction audit (run 2026-12-05, production, ads and analytics blocked)

Method: Playwright typed Roman text through the real keyboard path on `/` (390×844 mobile and 1366×768 desktop), on `/urdu-editor` (desktop) and on `/urdu-card-studio` (desktop). It then exported Word, PDF and PNG and recorded the visible follow-on actions and keyboard focus order. One run per case. A second isolated run re-checked the "?" issue. Exports were opened as images or PDF, but the Word file was not opened (3.7 KB, saved only).

### 6.1 Findings

| # | Finding | Evidence | Severity |
|---|---|---|---|
| B1 | **Typing "?" produces garbage text instead of the Urdu question mark "؟".** "kya hal hai? " gives code points `… 6c1 6d2 c3 2dc c5 b8`, shown on screen as `ہےÃ˜Å¸`. It happens on Basic (mobile and desktop) and in the Rich Editor. Google's service was asked only for the word "hai", so the "?" is converted client-side. The mojibake sequence exists in `google_jsapi.js`, the vendored Google library, unchanged since the initial commit (Jul 2024). `Ã˜Å¸` is the UTF-8 bytes of "؟" decoded twice as Windows-1252. | Screenshot, code points, network log, grep | **P0 candidate [V].** Every question typed with "?" is corrupted, and the product's own toolbar offers a separate "Insert Urdu question mark" button. I did not determine whether this ever worked or when it started. `google_jsapi.js` is a protected file (do not touch/reorder/rewrite), so any fix must live outside it, for example output post-processing in site code. Needs an engineer decision. |
| B2 | **Emails and URLs typed in the writer are transliterated into nonsense.** `abc@test.com` → `ابک@ٹیسٹ.کوم`; `https://write-urdu.com` → `ہتتپس://ورتے-اردو.کوم`. `batch-transliteration.js` has a protected-token pattern for URLs/emails, which suggests protection exists on the batch/paste path but not on live per-word typing. | Typed output | Medium [V] for typed input. Paste path not tested [U]. Matches the known gap in `WU-JOURNEY-001B`. |
| B3 | **Digits come out as Arabic-Indic (`٢٠٢٦`, U+0660–0669), not the Urdu/Extended Arabic-Indic set (`۲۰۲۶`, U+06F0–06F9).** The shapes of 4, 5 and 6 differ between the sets. The PDF also shows `٢٠٢٦`. The toolbar has a "123 → ۱۲۳" action. | Code points, PDF | **Decision 2026-12-05: Latin digits (`2026`) stay the default**, so the Arabic-Indic output should be converted to Latin. Not yet implemented. Medium [V] for what is produced. That Urdu readers prefer the extended set is established typographic convention, but I have no Write Urdu user evidence [H]. |
| B4 | **Mobile, after typing: the Create and Share buttons are clipped at the right edge** ("Create", "Shar…") in the 390×844 screenshot. | Screenshot | Medium [V], one viewport. |
| B5 | **After text, four next-step cards appear** ("Format this as a document", "Create a card with this text", "Make a QR code", "Start from a template"). BACKLOG P0.1C caps visible continuation actions at 3. | DOM text | Low [V]. Clarify whether Template Library counts as a continuation. Registry edges themselves are 3. |
| B6 | Mobile focus order: the editor is the 12th tab stop, after logo, menu, sign-in, language, two draft Restore/Discard buttons, More and three mode buttons. There is **no skip link**. | Tab walk | Low–Medium [V] |
| B7 | **Rich Editor page has no `<main>` landmark** (the editor iframe is titled "Rich Text Area"; one `<h1>`). Home has `main`, one `h1`, no unlabeled fields or unnamed buttons, and every tab stop showed a 3 px focus outline. | DOM | Low [V] |
| B8 | **Phonetic spelling variants** reach the output: "mohabbat" → `موحبّت`, "zindabad" → `زندباد` (the common forms are محبت and زندہ باد). Whether suggestion/correction UI covers this is not tested. | Card Studio export | Hypothesis [H]. Write Urdu uses Google transliteration, so spelling quality is partly outside its control. |

### 6.2 What worked [V]

- English-letter → Urdu typing produces correct words for common phrases ("mera khayal hai", "aap kaise hain", "dil se dil tak"). Multi-line input preserves line breaks, and the editor is RTL with Nastaliq-first fonts.
- **Rich Editor exports all worked:** Word (3.7 KB), PDF (31 KB), PNG (45 KB). The PDF renders correct shaping and RTL with a small Write Urdu footer. It does not show Latin-text bidi issues because I did not test mixed content in Rich.
- **Card Studio PNG export worked** (83 KB). Nastaliq rendering on the card is clean and the watermark is legible. After typing, it offers WhatsApp Status, Instagram Post and Publish & Share.
- Continuation on Basic is present and context-aware once text exists, so the Stage 2 audit's "A9" concern is mostly resolved for Basic. Rich and Card Studio offer other next steps rather than the same list.

### 6.3 Still not done [U]

- Poetry with long lines and diacritics, mixed English/Urdu paragraphs in Rich and Card Studio, and PDF/Word text selection and copy-paste behaviour.
- Voice, OCR upload and the text cleaner flow end to end.
- Screen-reader, text scaling, reduced-motion, and real iOS/Android devices.
- Word file contents.
- Whether B1 is a recent regression. Git history for `google_jsapi.js` has only the initial commit, and Product Pulse or support mail might show reports.

## 7. Next step

Stage 3 can proceed now. B1 is serious enough to flag before the report: it is a corrupted-output bug, so P0 under the brief's own definition. A scoped, evidence-first investigation is warranted before any roadmap work. If you want me to do that, say so: I'd keep it read-only, find which code path maps "?", and check whether a fix is possible outside the protected file.
