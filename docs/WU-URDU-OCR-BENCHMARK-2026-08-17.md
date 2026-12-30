# Urdu OCR preflight benchmark — 2026-08-17

Status: Engineering preflight, not a production accuracy guarantee
Spec: `WU-TOOLS-EXPANSION-003`

## Purpose

Before exposing browser Urdu OCR as a supported WriteUrdu tool, verify that the underlying Urdu Tesseract model is useful enough for ordinary printed/screenshot text to justify a browser MVP.

This preflight intentionally answers a narrow question: can an Urdu Tesseract pipeline recover clean Unicode Urdu from representative synthetic printed images with low infrastructure cost?

It does **not** prove quality on arbitrary real-world Nastaliq, handwriting, newspapers or mobile photographs.

## Engine available in the engineering environment

The local benchmark environment contained:
- Tesseract 5.5.0;
- Urdu language data (`urd`);
- English and Hindi models also installed but not used for the Urdu-only benchmark.

The public browser MVP pins Tesseract.js 7.0.0 at the top-level browser loader and requests the Urdu language model. Browser results must be treated as a separate validation surface because Tesseract.js/runtime defaults can differ from the command-line build.

## Fixture method

Synthetic test images were generated from known ground-truth strings with an Urdu-capable Naskh font. Fixtures covered:
- short clean Urdu;
- a longer clean sentence;
- Urdu with numbers;
- Urdu with English code-switching;
- punctuation;
- lower-resolution rendering;
- small rotation/skew;
- blur.

Character Error Rate (CER) and Word Error Rate (WER) were compared against the known strings.

## Preflight results

### Page segmentation mode 6 — uniform text block

- clean short Urdu: CER 0 / WER 0;
- clean sentence: CER 0 / WER 0;
- low-resolution sample: CER 0 / WER 0;
- rotated sample: CER 0 / WER 0;
- blurred sample: CER 0 / WER 0;
- punctuation sample: approximately CER 0.021 / WER 0.091, mainly punctuation variation;
- mixed English: poor enough that it should not be advertised as a strength;
- one mixed-number fixture unexpectedly returned no useful output under this segmentation mode.

### Page segmentation mode 11 — sparse text

- clean short Urdu: CER 0 / WER 0;
- clean sentence: CER 0 / WER 0;
- mixed-number fixture: CER 0 / WER 0;
- punctuation sample: approximately CER 0.021 / WER 0.091;
- low-resolution sample: CER 0 / WER 0;
- blurred sample: CER 0 / WER 0;
- rotated sample: approximately CER 0.20 / WER 0.20;
- mixed English: approximately CER 0.33 / WER 0.40.

## Decision

Proceed with a transparent browser MVP using sparse-text segmentation as the initial default.

The supported promise is deliberately narrow:

> Best for clear screenshots and ordinary printed Urdu. OCR can make mistakes; review names, numbers and punctuation. Complex Nastaliq layouts, handwriting, newspapers, skewed photographs and mixed English may require substantial correction.

Do not claim:
- perfect Nastaliq recognition;
- handwriting support;
- general document-layout preservation;
- perfect Urdu/English mixed-script recognition;
- benchmark accuracy percentages for production traffic.

## Browser MVP architecture

- Tesseract.js is lazy-loaded only after the user starts OCR.
- The selected image is processed in the browser.
- Initial supported input: PNG, JPEG, WebP.
- File-size and pixel-count limits guard browser memory.
- Very large dimensions are downscaled locally before recognition.
- Result remains editable and can hand off to Text Cleaner or the core editor.
- No paid OCR API is required.

## Licensing/provenance gate

Before changing distribution strategy, verify the exact license/version of:
- Tesseract.js runtime;
- Tesseract core assets;
- Urdu traineddata.

The implementation should prefer self-hosted, pinned runtime/model assets once the MVP is validated and traffic justifies the maintenance cost. The first MVP may use a pinned CDN loader under the tool specification's allowed prototype path.

## Remaining validation after release candidate

Before broad quality claims, add real-world fixtures that may legally be retained for testing:
- clean mobile screenshot;
- WhatsApp/social screenshot;
- printed Naskh page;
- common Nastaliq article;
- photographed page;
- low-resolution/compressed social image;
- newspaper/multi-column page;
- Urdu + English;
- Urdu + Western/Eastern numerals;
- rotated/skewed input.

Also measure browser-side:
- first-load model/runtime weight;
- median and p95 processing time on representative desktop/mobile hardware;
- memory failures/crashes;
- qualitative `good / usable with correction / poor` outcome.

## Product gate

The MVP can ship as a free browser utility because the preflight shows credible utility on clean printed Urdu and the UI makes limitations explicit. Further OCR expansion must be driven by real fixture quality and product usage rather than stronger marketing claims.

## Browser re-benchmark — 2026-12-30

Why: Product Pulse showed 260 Image to Text visits in 30 days with 0 recorded outcomes. In a live phone probe, one clean Arial (Naskh-style) image, 900×260 px with two lines, came back as only `ہے۔` under PSM 11. The page still reported success.

Method: `benchmarks/urdu-ocr/browser-psm-benchmark.js` runs Tesseract.js 7.0.0 with `urd` and the LSTM engine in Chromium, which is the same runtime the page uses. It used 26 fixture types, each rendered in Arial and in the site's Noto Nastaliq Urdu: 13 tight crops and 13 padded variants with a large blank area below the text. The fixture types are short, sentence, two lines, paragraph, Western numerals, Eastern numerals, mixed English, punctuation, low resolution (16 px), dark screenshot, chat bubble, 2° rotation and blur.

Mean character error rate (each fixture capped at 1), with fixtures above CER 0.5 listed:

| Mode | Naskh | Nastaliq |
|---|---|---|
| PSM 11 sparse (default) | 0.126 — rotated+pad | 0.299 — mixed English, short+pad, mixed English+pad, rotated+pad |
| PSM 3 auto | 0.159 — low-res, low-res+pad | 0.386 — 9 fixtures |
| PSM 6 block | 0.167 — chat bubble ×2, rotated+pad | 0.336 — 6 fixtures |

Findings:

- PSM 11 stays the best single default. PSM 3 is clearly worse on Nastaliq.
- Automatic two-mode selection was not a reliable win. Picking by confidence, by length, or by confidence × length gained a little on Naskh, lost a little on Nastaliq, and doubled the reading time.
- Tesseract confidence does not flag dropped lines: the `ہے۔` fragment scored 92.

Decision: keep PSM 11. After a sparse result the page offers "Text missing? Read as a full page", which re-reads the image with PSM 3 when the person asks. On the failing image above, that returned both lines.
