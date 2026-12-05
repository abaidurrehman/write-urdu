# B1 Investigation: "?", "," and ";" are corrupted in English-letters → Urdu typing

**Date:** 2026-12-05
**Status:** Read-only investigation. Nothing in the repo was changed apart from this note.
**Written for:** the founder/product owner and whoever will fix it.

Evidence labels: **[V]** verified by reproduction or by reading code, **[E]** evidence-backed conclusion, **[H]** hypothesis, **[U]** unverified.

## Summary

When a user types a comma, semicolon or question mark in English-letters mode, the writer inserts garbage characters instead of the Urdu marks `،` `؛` `؟`. This happens on production in the Basic Writer, the Rich Editor, Card Studio and Card Gallery. The cause is in the vendored Google transliteration library `google_jsapi.js`, whose non-ASCII string literals are corrupted. The corruption is reversible and deterministic.

## What happens [V]

Production check on 2026-12-05 (Chromium, real keystrokes, ads blocked). Typed `hai` followed by each punctuation mark. Result code points after `ہے` (`6c1 6d2`):

| Typed | Expected | Got (code points) | Shown as |
|---|---|---|---|
| `,` | `،` U+060C | `c3 2dc c5 2019` | `Ã˜Å’` |
| `;` | `؛` U+061B | `c3 2dc e2 20ac ba` | `Ã˜â€º` |
| `?` | `؟` U+061F | `c3 2dc c5 b8` | `Ã˜Å¸` |
| `.` `!` `:` `-` | n/a | unchanged ASCII | `.` `!` `:` `-` |

- Reproduced identically on `/` (Basic Writer), `/urdu-card-studio` and `/urdu-card-gallery`. The Rich Editor reproduced `?`. I did not retest `,` `;` there.
- The network log shows Google's service is asked only for the word (`text=hai`). The punctuation never leaves the browser, so this is a client-side substitution.
- The Bill Generator timed out in my script because its text area was not visible. Untested.
- The writer still works for letters. The corruption appears next to the punctuation, so it is easy to miss unless a user types a sentence ending in `?`.

## Root cause [V]

`google_jsapi.js` (203 KB, vendored copy of Google's transliteration JS API, loaded by the writer pages) contains this table, which Google's code uses to turn typed ASCII punctuation into Arabic-script punctuation for Arabic/Urdu:

```
OS = { ",": "Ã˜Å’", ";": "Ã˜â€º", "?": "Ã˜Å¸" }
```

The same corruption sits in the Arabic character-class string (`kT = new Vs("Arab", … "Ã˜Å’Ã˜â€ºÃ˜Å¸…")`) and in the tables for other scripts. The file contains no real U+061F (count 0).

The values are a **double mojibake**. Decoding `Ã˜Å¸` as Windows-1252 bytes and then as UTF-8 gives `ØŸ`, and repeating gives `؟` (U+061F). I confirmed this reversal in Node. So the original file had correct Arabic punctuation, and at some point the file was converted from UTF-8 as Windows-1252 and saved as UTF-8 twice.

Other facts:
- The live file and the repo file are identical after stripping CR characters (SHA-1 match). So this is the shipped artefact, not a deploy or caching issue.
- `git log` shows one commit for the file (`2c3b3c0 Initial commit`, 2024-07-21). So the corruption is at least as old as the repository's history [V]. I cannot tell whether production ever served a correct copy before that [U].
- The only file in `js/`, `main.js`, `index.html` or `urdu-editor.html` that contains these mojibake characters is `google_jsapi.js` [V].
- HTTP header `Content-Type: application/javascript` has no charset. This is not the cause, since the literals themselves are the corrupted text [E].

## Scope [V/E]

- Any page that uses `google.elements.transliteration` is affected for `,` `;` `?`. By source search: `index.html`, `card-studio.js`, `card-gallery-transliteration.js`, `wedding-invitation-urdu-input.js`, `invoice-generator.js`, `bill-generator-urdu-input.js`, and the editor tools. Live-reproduced on Basic, Card Studio, Card Gallery and Rich Editor. Others [E, not tested].
- The `/urdu/` locale pages load the same file [E].
- The newer on-device engine (`roman-urdu-local.js`) and `batch-transliteration.js` (paste path, calls Google directly) do not use this table, so they are probably unaffected [H]. Paste conversion was not tested.
- Existing mitigation: the Rich Editor toolbar offers "Insert Urdu question mark" and similar buttons (`js/editor-tools.js:249`). The Basic Writer's "More improvements" row has similar buttons. These need users to know the problem exists.
- Test coverage: I found no test that types `,` `;` or `?` through the transliteration path. `tests/transliteration-contract.test.js` and `tests/transliteration-availability*.test.js` do not mention them [V for the search I ran]. The Roman Urdu benchmark spec lists punctuation as in scope but I did not check what its fixtures assert [U].

## Related observation [H]

Google's table has no entry for `.`, so a full stop is typed as ASCII `.` and never as the Urdu full stop `۔`. This is a separate polish gap, not corruption. I did not investigate it.

## Fix options (not implemented)

`google_jsapi.js` is on the protected list in this project's working rules (never defer, reorder or rewrite it). So the options differ by whether they touch it.

1. **Site-level post-processing, no change to `google_jsapi.js`.** A small shared script listens to input on the transliteration text areas and editor, and replaces the three known corrupted sequences with `،` `؛` `؟`. Pros: respects the protected file. Cons: has to run on every page that uses the control, handle the Rich Editor iframe, and preserve the cursor and undo history. It fixes the symptom, not the cause. Medium complexity [H].
2. **Repair the strings inside `google_jsapi.js`.** Reverse the double mojibake in non-ASCII literals only (deterministic and checkable against the Node reversal above). Pros: fixes the root cause everywhere. Cons: needs an explicit decision to lift the no-touch rule for this file, plus regression testing of the transliteration path, because the file is minified and large. If you choose this, a minimal variant is to repair only the `OS` table.
3. **Move the writers to the on-device engine.** Larger change tied to other roadmap work, and not a quick fix.

I would take option 1 or 2 depending on your decision about the protected file. Either way, add a browser test that types `?`, `,` and `;` on Basic, Rich Editor and Card Studio and asserts the output equals `؟`, `،` and `؛`.

## Open questions

1. Did production ever behave correctly? Search the support inbox and feedback page for reports of strange characters after punctuation.
2. Is Product Pulse able to show how often users type these characters, or how often they use the "Insert Urdu question mark" buttons, to size the impact? Not checked.
3. Are the Bill and Invoice generators affected on typing? They use the same control, but I did not reproduce there.
