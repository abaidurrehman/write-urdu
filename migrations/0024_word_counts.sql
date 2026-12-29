-- Daily word counts (2026-12-29). How many Urdu words were typed, spoken or
-- pasted per page visit, rolled up per hour, tool, locale and device class.
-- Numbers only: the text itself never leaves the browser.
--
-- A new table, so the established hourly rollups (whose upserts name every
-- metric column) are untouched. events.js also creates it with
-- CREATE TABLE IF NOT EXISTS, so deploy order does not matter.

CREATE TABLE IF NOT EXISTS word_hourly_counts (
    bucket_hour TEXT NOT NULL,
    tool TEXT NOT NULL,
    locale TEXT NOT NULL,
    device_class TEXT NOT NULL,
    words_typed INTEGER NOT NULL DEFAULT 0,
    words_voice INTEGER NOT NULL DEFAULT 0,
    words_pasted INTEGER NOT NULL DEFAULT 0,
    reports INTEGER NOT NULL DEFAULT 0,
    latest_event_at TEXT,
    PRIMARY KEY (bucket_hour, tool, locale, device_class)
);
