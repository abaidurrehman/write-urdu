# Image to Text read plan — after PR #357

Status: set up on 2026-12-30. Not yet read.
Change: PR #357, merged 2026-12-30 at about 17:01 UTC, and confirmed live the same evening. It:
- brings Extract and then the result into view on phones;
- counts a visit as engaged when an extraction starts (`tool_engaged`);
- records `copy_completed` when the result is copied;
- offers an opt-in "Text missing? Read as a full page" re-read (PSM 3).

## When to read

| Read | Window (UTC, whole days) | Purpose |
|---|---|---|
| Check | 2026-12-31 → 2027-01-06, read 2027-01-07 | Confirm the new events arrive. Engaged and copies should be above zero. |
| Decision | 2026-12-31 → 2027-01-13, read 2027-01-14 | Is phone reach better? Mobile gets about 4 visits a day, so one week is too few. |

## Baseline: 30 days before the deploy (2026-11-30 17:00 → 2026-12-30 17:00)

| Device | Visits | Engaged | Copies | Results shown* | Next step selected |
|---|---|---|---|---|---|
| Desktop | 139 | 2 | 0 | 68 (49%) | 3 |
| Mobile | 117 | 5 | 0 | 40 (34%) | 5 |
| Tablet | 5 | 0 | 0 | 0 | 0 |

\*"Results shown" is the next-step panel's `shown` count for `image-text-to-basic`. The panel appears only after an extraction puts text in the result box, so this count is the best existing measure of extractions that succeeded. It means the same thing before and after #357.

The `image-text-to-cleaner` count is used for mobile instead (40 rather than 38), because the three paths are shown together and can differ by a page that closed early.

## How to read each metric

- **Engaged ÷ visits** and **copies ÷ visits**: #357 changed what these measure, so any rise from about 0 is measurement, not product. Use them as a baseline from the check read onward. Do not compare them with the table above.
- **Results shown ÷ visits, mobile** (34% baseline, desktop 49%): this is the product metric. The phone reach fix should narrow the gap with desktop.
  - **Keep:** mobile is 40% or higher over the 14-day window.
  - **Look again:** mobile stays within 30–39%. Render the live phone flow to find the remaining barrier.
- **Copies ÷ results shown**: new. It shows whether people who get text take it away.
- **Next step selected ÷ results shown**: unchanged metric, baseline 8 / 108 (7%). Watch it so copy does not simply replace handoffs.

## Limits

- Use of the full-page re-read is not counted separately. It reuses the extraction path, and engagement is counted once per session. Add a rider only if the decision read needs it.
- Results shown can undercount when a page closes before the panel's next sample. The direction is the same before and after the change.
- Mobile numbers are small: about 30 visits a week.

## Queries

Run with `npx wrangler d1 execute writeurdu-db --remote --json --command "..."`. Set the window dates.

```sql
-- Visits, engaged, copies by device
SELECT device_class, SUM(visits) visits, SUM(engaged_visits) engaged, SUM(copies) copies
FROM product_hourly_device_metrics
WHERE tool = 'image_to_text' AND bucket_hour >= '2026-12-31T00' AND bucket_hour < '2027-01-14T00'
GROUP BY device_class;

-- Results shown and next steps by device
SELECT device_class, recommendation_id, SUM(shown) shown, SUM(selected) selected, SUM(payload_restored) restored
FROM continuation_hourly_paths
WHERE source_workspace = 'image-to-urdu-text' AND bucket_hour >= '2026-12-31T00' AND bucket_hour < '2027-01-14T00'
GROUP BY device_class, recommendation_id;
```
