-- Mobile first-value investigation (2026-12-07): writer_viewed is counted only
-- once the deferred telemetry script runs, 10-23 s into a load on a mid-range
-- phone, so visitors who leave while the page loads were invisible.
-- writer_arrived is a content-free counter sent from a tiny inline script at
-- the top of the writer pages. Follows the ALTER TABLE pattern of
-- 0015_writer_first_value_funnel.sql; additive only.
--
-- Apply this migration BEFORE deploying the code that writes the column:
-- every rollup upsert names all metric columns, so a missing column would make
-- all telemetry writes fail.

ALTER TABLE product_hourly_metrics ADD COLUMN writer_arrived INTEGER NOT NULL DEFAULT 0;
ALTER TABLE product_hourly_locale_metrics ADD COLUMN writer_arrived INTEGER NOT NULL DEFAULT 0;
ALTER TABLE product_hourly_device_metrics ADD COLUMN writer_arrived INTEGER NOT NULL DEFAULT 0;
