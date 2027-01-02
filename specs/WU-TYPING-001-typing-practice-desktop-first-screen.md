# WU-TYPING-001 — Typing Practice: practice on the first desktop screen

**Status:** Scoped / waiting for the baseline read (2027-01-05). Not built.
**Priority:** P1 (third-busiest page)
**Route:** `/urdu-typing-practice` (`urdu-typing-practice.html`, `css/typing-practice.css`, `js/typing-practice.js`)
**Related:** `WU-JOURNEY-001E` (career/test positioning, separate), BACKLOG P1.8
**Written:** 2027-01-01

---

## 1. Problem

On desktop, nothing you can type into is on the first screen. A live probe on 2027-01-01 (production, service worker and ad domains blocked) measured the same positions at every common desktop size:

| Viewport | Text to type (top, page y) | Typing box (top, page y) |
|---|---|---|
| 1280 × 720 | 1,161 | 1,343 |
| 1366 × 768 | 1,167 | 1,349 |
| 1440 × 900 | 1,169 | 1,351 |
| 1536 × 864 | 1,172 | 1,354 |
| 1920 × 1080 | 1,174 | 1,356 |

The lesson list is a side column (about 295 px wide) beside the practice stage. It does not push the box down. The blocks that do, measured at 1366 × 768:

| Block | Height | Cause |
|---|---|---|
| Hero | 255 px | The preview card ("WPM / ✓ / 12") takes the right column, so the title wraps to two lines |
| "Practice at your own pace" header | ~75 px | |
| Control bar | 223 px | The long "English keys → Urdu means one key…" note makes the two choice groups wrap and stack |
| Progress cards (sessions, best speed, streak, course) | 110 px | All zeros for a first-time visitor |
| Lesson title, live stats, progress line | ~295 px | Sit above the text to type |

Phones already have a "Start practising ↓" jump link (`.wu-mobile-jump`) and are out of scope.

## 2. Evidence

- `/urdu-typing-practice` is the third-busiest page: 1,264 desktop visits from 2026-12-13 to 2026-12-27, and about 4,100 Google Search clicks in three months.
- Practice starts were not counted until PR #344 (live 2026-12-28 13:21 UTC). That fix records one `tool_engaged` per visit when a session starts.
- Early baseline (production D1, `product_hourly_device_metrics`, `tool='typing_practice'`): desktop engaged ÷ visits = **143 / 293 (49%)** for 2026-12-29 to 2027-01-01. About half of desktop visitors already scroll down and start. The slice goes after the other half.
- The final baseline is 2026-12-29 to 2027-01-04, read on 2027-01-05 (see §7).

## 3. Scope (desktop and tablet, ≥ 901 px only)

Phones (≤ 900 px) keep their current layout exactly.

1. **Hero.** Hide `.practice-hero-card` at ≥ 901 px. Its numbers repeat the live stats in the stage. The title then fits on one line, and the hero shrinks from about 255 px to about 170 px. The H1, the intro paragraph and the "Free / No sign-up / 12 guided lessons / Private progress" chips stay.
2. **Control bar.** Put "Practice mode" (and "Test length" when it shows) and "How are you typing?" on one row. Move the method note to its own full-width line underneath. Target height: about 130 px.
3. **Progress cards.** Move `.practice-overview` to the top of the lesson column (`.practice-sidebar`) as a compact 2 × 2 grid. The column is 1,063 px tall, so it has room. Saves about 110 px above the stage.
4. **Stage order.** Text to type (`.practice-target-shell`), then the typing box (`.practice-entry-wrap`), then the live stats and progress line. The stats stay right next to the box while typing. The lesson title and Restart stay at the top of the stage.
5. **Start practising on desktop.** Show the existing `.wu-mobile-jump` link at ≥ 901 px too. On click it scrolls to the practice stage and focuses `#practiceEntry`. Covers 1280 × 720 and shorter screens. **No auto-focus on load**: desktop auto-focus made the homepage focus metric non-comparable in December 2026.

### Keep unchanged

- Every `data-*` hook, `#practiceEntry`, `#practice-workspace-title` and the other heading IDs.
- The H1, all SEO copy below the tool (`.typing-practice-content`), and the page title and description.
- Ads stay in the page flow. Nothing hides, moves or resizes an ad slot.
- Lesson content, test modes, scoring, paste protection and local progress.
- Telemetry: the same single `tool_engaged` per visit on session start.

### Housekeeping

- The page is not in the service worker `APP_SHELL`, so no cache bump.
- There is no `/urdu/` counterpart page, so no locale regeneration. Any new visible string (none expected) still needs natural Urdu if a counterpart is added later.

## 4. Acceptance

Tests first: a new Playwright spec, registered in `playwright.config.js` and `.github/workflows/quality.yml`.

| Check | Pass condition |
|---|---|
| 1366 × 768 | Text to type fully above the fold; top of `#practiceEntry` above the fold, without scrolling |
| 1440 × 900 | Text to type and the whole first line of `#practiceEntry` above the fold |
| 1920 × 1080 | Whole `#practiceEntry` above the fold |
| 1280 × 720 | "Start practising" visible on the first screen; clicking it puts `#practiceEntry` in view and focused |
| On load | `document.activeElement` is not `#practiceEntry` |
| Phones (Pixel 5 project) | Positions of the hero, jump link, control bar and stage match the current layout (existing `tests/typing-practice-learning.spec.js` plus one position assertion) |
| Telemetry | Exactly one `tool_engaged` after starting and restarting a lesson (existing check) |

Repository gates: `npm test`, `seo:check`, `governance:check`, `shell:check`, `test:browser` for the typing practice specs.

## 5. Success measure

Read 7 full days after release, same query as the baseline:

```sql
SELECT device_class, SUM(visits) AS visits, SUM(engaged_visits) AS engaged
FROM product_hourly_device_metrics
WHERE tool = 'typing_practice' AND bucket_hour >= '<release day>' AND bucket_hour < '<release day + 7>'
GROUP BY device_class;
```

- **Keep** if desktop engaged ÷ visits is at least **8 points above the final baseline** (about 57% if the baseline stays near 49%).
- **Guardrails:** desktop visits per day and Google Search clicks to the page hold within normal week-to-week range; phone engaged ÷ visits does not fall.
- **Revert or rethink** if desktop engagement is flat or lower.

## 6. Not in scope

- Lesson content, new passages, career/test framing (`WU-JOURNEY-001E`).
- Completion tracking. `typing_practice_completed` is still dropped by `/api/events` and has no rollup column. It needs a schema change, so it would be its own slice.
- Phone layout.

## 7. Gate

Build only after the 2027-01-05 baseline read (2026-12-29 to 2027-01-04). If desktop engaged ÷ visits is well above 49% by then, check back with the founder before building, because the case for the slice weakens.

Estimated effort: 3–4 hours, one branch, one PR.
