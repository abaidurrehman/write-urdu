const EVENT_NAMES = new Set([
    'page_session_started',
    'editor_engaged',
    'tool_engaged',
    'session_summary',
    'copy_completed',
    'export_started',
    'export_completed',
    'export_error',
    'print_started',
    'share_clicked',
    'share_completed',
    'tool_handoff',
    'batch_transliteration',
    'input_mode_changed',
    'canvas_interaction',
    'template_used',
    'background_image_used',
    'share_publish_started',
    'share_publish_completed',
    'share_publish_failed',
    'share_page_viewed',
    'share_page_cta_clicked',
    'share_referred_creation_started',
    'share_referred_meaningful_start',
    'share_republish_completed',
    'share_deleted',
    'share_reported',
    'voice_exposed',
    'voice_selected',
    'voice_started',
    'voice_final',
    'voice_switch_continued',
    'voice_error',
    'community_publish_prompt_shown',
    'community_publish_prompt_clicked',
    'community_publish_manual_clicked',
    'community_submission_started',
    'community_submission_completed',
    'community_submission_failed',
    'community_publication_viewed',
    'community_write_cta_clicked',
    'community_report_submitted',
    'community_my_publications_viewed',
    'community_revision_started',
    'community_revision_submitted',
    'community_publication_withdrawn',
    'writer_arrived',
    'writer_viewed',
    'writer_focused',
    'writer_first_input',
    'writer_first_urdu_success',
    'writer_depth_20',
    'writer_depth_100',
    'writer_depth_500',
    'writer_depth_1000',
    'writer_outcome_first',
    'card_studio_export_step_reached',
    'card_studio_export_attempted',
    'continuation_shown',
    'continuation_stored',
    'continuation_destination_ready',
    'continuation_payload_restored',
    'continuation_destination_meaningful_start',
    'continuation_path_eligible',
    'continuation_path_shown',
    'continuation_path_selected',
    'continuation_path_handoff_created',
    'continuation_path_destination_ready',
    'continuation_path_payload_restored',
    'continuation_path_meaningful_start',
    'continuation_path_destination_outcome',
    'growth_request_stage',
    'share_destination_ready',
    'share_referral_recognized',
    'card_gallery_previews_visible',
    'card_gallery_first_input',
    'card_gallery_category_used',
    'card_gallery_design_selected',
    'card_gallery_handoff_started',
    'card_gallery_destination_ready',
    'words_added'
]);

const TOOLS = new Set([
    'basic_editor', 'rich_editor', 'urdu_keyboard', 'card_studio', 'stylish_text',
    'name_art', 'whatsapp_status', 'instagram_post', 'invoice_generator', 'qr_generator',
    'public_share', 'voice_typing', 'content', 'community_writing', 'card_gallery', 'urdu_cards',
    'wedding_invitation', 'typing_practice', 'inpage_converter', 'image_to_text', 'text_cleaner',
    'bill_generator', 'roman_converter',
    'text_to_speech', 'writing_templates', 'audio_translator', 'voice_translator', 'document_translator'
]);

const FORMATS = new Set([
    'txt', 'png', 'png_transparent', 'jpeg', 'pdf', 'doc', 'svg',
    'print', 'clipboard', 'clipboard_image', 'native'
]);
const LENGTH_BUCKETS = new Set(['0', '1-20', '21-50', '51-100', '101-250', '251-500', '501-1000', '1001-2500', '2500+']);
const ACTIVE_BUCKETS = new Set(['0-10s', '11-30s', '31-60s', '61-180s', '181-600s', '600s+']);
const INPUT_MODES = new Set(['roman', 'direct', 'unknown', 'voice']);
const DEVICE_CLASSES = new Set(['mobile', 'tablet', 'desktop']);
const LOCALES = new Set(['en', 'ur']);
const ERROR_CATEGORIES = new Set(['permission-denied', 'audio-capture', 'no-speech', 'network', 'language-not-supported', 'unknown']);
const CARD_MODES = new Set(['quick', 'advanced']);
const CONTINUATION_RECOMMENDATIONS = new Set([
    'basic-to-rich', 'basic-to-card', 'basic-to-qr',
    'keyboard-to-rich', 'keyboard-to-card', 'keyboard-to-qr',
    'rich-to-card', 'rich-to-qr',
    'cleaner-to-basic', 'cleaner-to-rich', 'cleaner-to-card', 'cleaner-to-qr',
    'image-text-to-cleaner', 'image-text-to-basic', 'image-text-to-rich',
    'voice-to-basic', 'voice-to-rich', 'voice-to-card',
    'inpage-to-cleaner', 'inpage-to-basic', 'inpage-to-rich',
    'stylish-to-name-art', 'stylish-to-card', 'share-to-card', 'share-to-basic',
    'share-to-urdu-cards-create-own', 'share-to-urdu-cards-use-public-text',
    'legacy-compatibility', 'gallery-to-card', 'urdu-cards-to-card'
]);
const CONTINUATION_WORKSPACES = new Set([
    'basic-writer', 'urdu-keyboard', 'rich-editor', 'text-cleaner', 'image-to-urdu-text',
    'voice-typing', 'inpage-converter', 'card-studio', 'qr-generator', 'stylish-text',
    'name-art', 'public-share', 'card-gallery', 'urdu-cards'
]);
const CONTINUATION_PATH_VERSIONS = new Set(['v2', 'legacy-v1', 'card-gallery-v1', 'urdu-cards-v1']);
const CONTINUATION_RELEASE_MARKERS = new Set(['wu-plat-002h-s1-2026-09-06-v1', 'wu-plat-002h-s1-2026-10-09-v2', 'wu-plat-002h-s1-2026-10-10-v3', 'wu-plat-002h-s1-2026-11-23-v4', 'wu-card-gallery-s2-2026-09-13-v1', 'wu-urdu-cards-s1-2026-09-13-v1']);
const CONTINUATION_PATH_EVENTS = new Set([
    'continuation_path_eligible', 'continuation_path_shown', 'continuation_path_selected',
    'continuation_path_handoff_created', 'continuation_path_destination_ready',
    'continuation_path_payload_restored', 'continuation_path_meaningful_start',
    'continuation_path_destination_outcome'
]);
const CONTINUATION_PATH_COLUMNS = ['eligible', 'shown', 'selected', 'handoff_created', 'destination_ready', 'payload_restored', 'meaningful_start', 'destination_outcome'];
const GROWTH_REQUEST_FAMILIES = new Set(['keep', 'share', 'community_publish']);
const GROWTH_STAGES = new Set(['eligible', 'shown', 'opened', 'completed', 'dismissed', 'suppressed_due_to_arbitration']);
const GROWTH_WRITER_STATES = new Set(['E0', 'E1', 'E2', 'E3', 'E4', 'E5']);
const GROWTH_WORKSPACES = new Set(['basic-writer', 'rich-editor', 'urdu-keyboard', 'voice-typing']);
const GROWTH_ACCOUNT_STATES = new Set(['signed-in', 'signed-out', 'disabled']);
const GROWTH_SUPPRESSION_WINNERS = new Set(['none', 'keep', 'share', 'community_publish']);
const GROWTH_SUPPRESSION_REASONS = new Set(['none', 'higher_priority']);
const GROWTH_RELEASE_MARKERS = new Set(['wu-plat-002h-s3-2026-09-06-v1']);
const GROWTH_STAGE_COLUMNS = ['eligible', 'shown', 'opened', 'completed', 'dismissed', 'suppressed_due_to_arbitration'];
const CARD_GALLERY_EVENTS = new Set([
    'card_gallery_previews_visible', 'card_gallery_first_input', 'card_gallery_category_used',
    'card_gallery_design_selected', 'card_gallery_handoff_started', 'card_gallery_destination_ready'
]);
const CARD_GALLERY_BACKGROUNDS = new Set([
    'emerald-mughal', 'moonlit-lanterns', 'vintage-floral', 'burgundy-arch',
    'emerald-jasmine-lanterns', 'midnight-crescent-city', 'emerald-eid-lanterns',
    'blush-rose-lanterns', 'rose-garden-frame', 'heritage-mughal-garden',
    'teal-gold-botanical', 'ivory-arabesque', 'ajrak-heritage', 'truck-art-bloom',
    'peacock-festival', 'ink-wash-poetry', 'moon-paper', 'old-lahore-journal',
    'moonlit-lakeside', 'lantern-sunrise', 'pastel-glass', 'black-gold-classic',
    'maroon-wedding', 'regal-gold-arabesque', 'soft-sunrise-garden', 'window-light-tea',
    'quiet-moon-sky', 'rainy-window-reflection', 'jumma-ivory-geometry',
    'jumma-midnight-silhouette', 'emerald-prayer-light', 'warm-paper-reflection',
    'minimal-cream-poetry', 'ink-moon-poetry', 'rose-mist-affection', 'quiet-blue-distance',
    'self-respect-black-sand', 'friendship-bright-modern', 'family-warm-interior',
    'ajrak-modern-frame', 'truck-art-modern-bloom', 'ramadan-lantern-night',
    'eid-morning-gold', 'pakistan-green-heritage', 'royal-mughal-emerald', 'rose-garden-blush',
    'mehndi-marigold-festival', 'moonlit-poetry-night', 'jumma-geometry-light', 'phulkari-bagh-madder',
    'manuscript-paper-ink', 'rain-memory-window', 'dawn-meadow-sunrise', 'celebration-balloons',
    'editorial-terracotta-block'
]);
const CARD_GALLERY_CATEGORIES = new Set(['all', 'classic', 'pakistan', 'truck-art', 'poetry', 'nature', 'modern', 'wedding', 'luxury', 'love']);
const CARD_GALLERY_TEXT_BUCKETS = new Set(['empty', 'short', 'medium', 'long']);

// Daily word counts (words_added): how many Urdu words were typed, spoken or
// pasted in one page visit. Numbers only; the text never leaves the browser.
// Kept in their own table so the established hourly rollups are untouched.
const WORD_COUNT_COLUMNS = ['words_typed', 'words_voice', 'words_pasted', 'reports'];
const WORD_COUNT_LIMIT = 5000;

const METRIC_COLUMNS = [
    'visits', 'engaged_visits', 'copies', 'exports', 'export_started', 'export_error',
    'export_pdf', 'export_png', 'export_png_transparent', 'export_jpeg', 'export_doc', 'export_txt', 'export_svg',
    'prints', 'shares', 'handoffs', 'batch_transliterations',
    'canvas_interactions', 'template_uses', 'background_image_uses', 'summary_count',
    'length_0', 'length_1_20', 'length_21_50', 'length_51_100', 'length_101_250',
    'length_251_500', 'length_501_1000', 'length_1001_2500', 'length_2500_plus',
    'active_0_10', 'active_11_30', 'active_31_60', 'active_61_180', 'active_181_600', 'active_600_plus',
    'input_roman', 'input_direct', 'input_unknown', 'input_voice',
    'device_mobile', 'device_tablet', 'device_desktop',
    'voice_exposed', 'voice_selected', 'voice_started', 'voice_final', 'voice_switch_continued',
    'voice_error_permission_denied', 'voice_error_audio_capture', 'voice_error_no_speech',
    'voice_error_network', 'voice_error_language_unsupported', 'voice_error_unknown',
    'community_views', 'community_cta_clicks',
    'writer_arrived', 'writer_viewed', 'writer_focused', 'writer_first_input', 'writer_first_urdu_success',
    'writer_depth_20', 'writer_depth_100', 'writer_depth_500', 'writer_depth_1000', 'writer_outcome_first',
    'card_studio_export_step_reached', 'card_studio_export_attempted', 'card_studio_export_quick', 'card_studio_export_advanced',
    'continuation_shown', 'continuation_stored', 'continuation_destination_ready', 'continuation_payload_restored',
    'continuation_destination_meaningful_start'
];

const SHARE_METRIC_COLUMNS = [
    'publish_started', 'publish_completed', 'publish_failed', 'page_views', 'cta_clicks',
    'referred_creation_starts', 'referred_meaningful_starts', 'republish_completed', 'deletions', 'reports', 'link_share_actions',
    'device_mobile', 'device_tablet', 'device_desktop',
    'destination_ready', 'referral_recognized'
];

let schemaReady = null;
let backfillReady = null;
let maintenanceDay = null;

const METRIC_DEFINITIONS = METRIC_COLUMNS.map((column) => `${column} INTEGER NOT NULL DEFAULT 0`).join(',\n        ');
const SHARE_METRIC_DEFINITIONS = SHARE_METRIC_COLUMNS.map((column) => `${column} INTEGER NOT NULL DEFAULT 0`).join(',\n        ');
const SCHEMA_STATEMENTS = [
    `CREATE TABLE IF NOT EXISTS product_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        event_id TEXT NOT NULL UNIQUE,
        received_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
        session_id TEXT NOT NULL,
        route TEXT NOT NULL,
        tool TEXT NOT NULL,
        event_name TEXT NOT NULL,
        format TEXT,
        length_bucket TEXT,
        active_time_bucket TEXT,
        input_mode TEXT,
        success INTEGER,
        device_class TEXT,
        target_route TEXT
    )`,
    `CREATE TABLE IF NOT EXISTS product_hourly_metrics (
        bucket_hour TEXT NOT NULL,
        tool TEXT NOT NULL,
        ${METRIC_DEFINITIONS},
        latest_event_at TEXT,
        PRIMARY KEY (bucket_hour, tool)
    )`,
    `CREATE TABLE IF NOT EXISTS product_hourly_locale_metrics (
        bucket_hour TEXT NOT NULL,
        locale TEXT NOT NULL,
        tool TEXT NOT NULL,
        ${METRIC_DEFINITIONS},
        latest_event_at TEXT,
        PRIMARY KEY (bucket_hour, locale, tool)
    )`,
    `CREATE TABLE IF NOT EXISTS product_hourly_device_metrics (
        bucket_hour TEXT NOT NULL,
        device_class TEXT NOT NULL,
        tool TEXT NOT NULL,
        ${METRIC_DEFINITIONS},
        latest_event_at TEXT,
        PRIMARY KEY (bucket_hour, device_class, tool)
    )`,
    `CREATE TABLE IF NOT EXISTS product_hourly_handoffs (
        bucket_hour TEXT NOT NULL,
        tool TEXT NOT NULL,
        target_route TEXT NOT NULL,
        events INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (bucket_hour, tool, target_route)
    )`,
    `CREATE TABLE IF NOT EXISTS share_hourly_metrics (
        bucket_hour TEXT NOT NULL,
        tool TEXT NOT NULL,
        ${SHARE_METRIC_DEFINITIONS},
        latest_event_at TEXT,
        PRIMARY KEY (bucket_hour, tool)
    )`,
    `CREATE TABLE IF NOT EXISTS continuation_hourly_paths (
        bucket_hour TEXT NOT NULL,
        recommendation_id TEXT NOT NULL,
        source_workspace TEXT NOT NULL,
        destination_workspace TEXT NOT NULL,
        path_version TEXT NOT NULL,
        release_marker TEXT NOT NULL,
        device_class TEXT NOT NULL,
        handoff_required INTEGER NOT NULL DEFAULT 1,
        restore_required INTEGER NOT NULL DEFAULT 1,
        eligible INTEGER NOT NULL DEFAULT 0,
        shown INTEGER NOT NULL DEFAULT 0,
        selected INTEGER NOT NULL DEFAULT 0,
        handoff_created INTEGER NOT NULL DEFAULT 0,
        destination_ready INTEGER NOT NULL DEFAULT 0,
        payload_restored INTEGER NOT NULL DEFAULT 0,
        meaningful_start INTEGER NOT NULL DEFAULT 0,
        destination_outcome INTEGER NOT NULL DEFAULT 0,
        latest_event_at TEXT,
        PRIMARY KEY (bucket_hour, recommendation_id, source_workspace, destination_workspace, path_version, release_marker, device_class)
    )`,
    `CREATE TABLE IF NOT EXISTS growth_hourly_requests (
        bucket_hour TEXT NOT NULL,
        request_family TEXT NOT NULL,
        growth_workspace TEXT NOT NULL,
        writer_state TEXT NOT NULL,
        account_state TEXT NOT NULL,
        release_marker TEXT NOT NULL,
        suppression_winner TEXT NOT NULL,
        suppression_reason TEXT NOT NULL,
        device_class TEXT NOT NULL,
        eligible INTEGER NOT NULL DEFAULT 0,
        shown INTEGER NOT NULL DEFAULT 0,
        opened INTEGER NOT NULL DEFAULT 0,
        completed INTEGER NOT NULL DEFAULT 0,
        dismissed INTEGER NOT NULL DEFAULT 0,
        suppressed_due_to_arbitration INTEGER NOT NULL DEFAULT 0,
        latest_event_at TEXT,
        PRIMARY KEY (bucket_hour, request_family, growth_workspace, writer_state, account_state, release_marker, suppression_winner, suppression_reason, device_class)
    )`,
    `CREATE TABLE IF NOT EXISTS card_gallery_hourly_funnel (
        bucket_hour TEXT NOT NULL,
        event_name TEXT NOT NULL,
        background_id TEXT NOT NULL,
        category TEXT NOT NULL,
        text_length_bucket TEXT NOT NULL,
        device_class TEXT NOT NULL,
        success_state TEXT NOT NULL,
        events INTEGER NOT NULL DEFAULT 0,
        latest_event_at TEXT,
        PRIMARY KEY (bucket_hour, event_name, background_id, category, text_length_bucket, device_class, success_state)
    )`,
    `CREATE TABLE IF NOT EXISTS word_hourly_counts (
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
    )`,
    `CREATE TABLE IF NOT EXISTS product_telemetry_meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    )`,
    'CREATE INDEX IF NOT EXISTS idx_product_events_received_at ON product_events(received_at)',
    'DROP INDEX IF EXISTS idx_product_events_event_name',
    'DROP INDEX IF EXISTS idx_product_events_tool',
    'DROP INDEX IF EXISTS idx_product_events_route',
    'DROP INDEX IF EXISTS idx_product_events_session'
];

function json(status, payload) {
    return new Response(JSON.stringify(payload), {
        status,
        headers: {
            'content-type': 'application/json; charset=utf-8',
            'cache-control': 'no-store'
        }
    });
}

function cleanId(value, maxLength) {
    const text = String(value || '').trim();
    if (!text || text.length > maxLength || !/^[a-zA-Z0-9-]+$/.test(text)) return null;
    return text;
}

function cleanRoute(value) {
    const route = String(value || '').trim().split('?')[0].split('#')[0];
    if (!/^\/[a-z0-9\/:_-]*$/i.test(route) || route.length > 120) return null;
    return route.replace(/\.html$/i, '').replace(/\/+$/, '') || '/';
}

function wordCount(value) {
    const count = Number(value);
    if (!Number.isFinite(count) || count < 0) return 0;
    return Math.min(WORD_COUNT_LIMIT, Math.floor(count));
}

function enumValue(value, allowed) {
    if (value === null || typeof value === 'undefined' || value === '') return null;
    const normalized = String(value);
    return allowed.has(normalized) ? normalized : null;
}

function cleanEvent(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
    const eventId = cleanId(input.event_id, 80);
    const sessionId = cleanId(input.session_id, 80);
    const route = cleanRoute(input.route);
    const eventName = enumValue(input.event_name, EVENT_NAMES);
    const tool = enumValue(input.tool, TOOLS);
    const locale = enumValue(input.locale || 'en', LOCALES);
    if (!eventId || !sessionId || !route || !eventName || !tool || !locale) return null;

    const targetRoute = input.target_route ? cleanRoute(input.target_route) : null;
    if (input.target_route && !targetRoute) return null;
    const isContinuationPath = CONTINUATION_PATH_EVENTS.has(eventName);
    const recommendationId = enumValue(input.recommendation_id, CONTINUATION_RECOMMENDATIONS);
    const sourceWorkspace = enumValue(input.source_workspace, CONTINUATION_WORKSPACES);
    const destinationWorkspace = enumValue(input.destination_workspace, CONTINUATION_WORKSPACES);
    const pathVersion = enumValue(input.path_version, CONTINUATION_PATH_VERSIONS);
    const releaseMarker = enumValue(input.release_marker, CONTINUATION_RELEASE_MARKERS);
    if (isContinuationPath && (!recommendationId || !sourceWorkspace || !destinationWorkspace || !pathVersion || !releaseMarker)) return null;
    const isGrowthRequest = eventName === 'growth_request_stage';
    const requestFamily = enumValue(input.request_family, GROWTH_REQUEST_FAMILIES);
    const growthStage = enumValue(input.growth_stage, GROWTH_STAGES);
    const writerState = enumValue(input.writer_state, GROWTH_WRITER_STATES);
    const growthWorkspace = enumValue(input.growth_workspace, GROWTH_WORKSPACES);
    const growthAccountState = enumValue(input.growth_account_state, GROWTH_ACCOUNT_STATES);
    const suppressionWinner = enumValue(input.suppression_winner || 'none', GROWTH_SUPPRESSION_WINNERS);
    const suppressionReason = enumValue(input.suppression_reason || 'none', GROWTH_SUPPRESSION_REASONS);
    const growthReleaseMarker = enumValue(input.growth_release_marker, GROWTH_RELEASE_MARKERS);
    if (isGrowthRequest && (!requestFamily || !growthStage || !writerState || !growthWorkspace || !growthAccountState || !suppressionWinner || !suppressionReason || !growthReleaseMarker)) return null;
    const isCardGallery = CARD_GALLERY_EVENTS.has(eventName);
    const backgroundId = enumValue(input.background_id, CARD_GALLERY_BACKGROUNDS);
    const galleryCategory = enumValue(input.gallery_category, CARD_GALLERY_CATEGORIES);
    const galleryTextBucket = enumValue(input.gallery_text_bucket, CARD_GALLERY_TEXT_BUCKETS);
    if (isCardGallery && !galleryTextBucket) return null;
    if ((eventName === 'card_gallery_category_used') && !galleryCategory) return null;
    if (/card_gallery_(design_selected|handoff_started)/.test(eventName) && (!backgroundId || !galleryCategory)) return null;
    const wordsTyped = wordCount(input.words_typed);
    const wordsVoice = wordCount(input.words_voice);
    const wordsPasted = wordCount(input.words_pasted);
    if (eventName === 'words_added' && !(wordsTyped + wordsVoice + wordsPasted)) return null;

    return {
        eventId,
        sessionId,
        route,
        locale,
        tool,
        eventName,
        format: enumValue(input.format, FORMATS),
        lengthBucket: enumValue(input.length_bucket, LENGTH_BUCKETS),
        activeTimeBucket: enumValue(input.active_time_bucket, ACTIVE_BUCKETS),
        inputMode: enumValue(input.input_mode, INPUT_MODES),
        success: typeof input.success === 'boolean' ? (input.success ? 1 : 0) : null,
        deviceClass: enumValue(input.device_class, DEVICE_CLASSES),
        errorCategory: enumValue(input.error_category, ERROR_CATEGORIES),
        cardMode: enumValue(input.card_mode, CARD_MODES),
        targetRoute,
        recommendationId,
        sourceWorkspace,
        destinationWorkspace,
        pathVersion,
        releaseMarker,
        handoffRequired: typeof input.handoff_required === 'boolean' ? (input.handoff_required ? 1 : 0) : 1,
        restoreRequired: typeof input.restore_required === 'boolean' ? (input.restore_required ? 1 : 0) : 1,
        requestFamily,
        growthStage,
        writerState,
        growthWorkspace,
        growthAccountState,
        suppressionWinner,
        suppressionReason,
        growthReleaseMarker,
        backgroundId,
        galleryCategory,
        galleryTextBucket,
        wordsTyped,
        wordsVoice,
        wordsPasted
    };
}

async function ensureSchema(db) {
    if (!schemaReady) {
        schemaReady = db.batch(SCHEMA_STATEMENTS.map((sql) => db.prepare(sql))).catch((error) => {
            schemaReady = null;
            throw error;
        });
    }
    return schemaReady;
}

function legacyMetricSelect(toolExpression) {
    return `
        SELECT substr(received_at, 1, 13) || ':00:00Z' AS bucket_hour,
               ${toolExpression} AS tool,
               SUM(CASE WHEN event_name = 'page_session_started' THEN 1 ELSE 0 END) AS visits,
               SUM(CASE WHEN event_name = 'editor_engaged' THEN 1 ELSE 0 END) AS engaged_visits,
               SUM(CASE WHEN event_name = 'copy_completed' THEN 1 ELSE 0 END) AS copies,
               SUM(CASE WHEN event_name = 'export_completed' THEN 1 ELSE 0 END) AS exports,
               SUM(CASE WHEN event_name = 'export_started' THEN 1 ELSE 0 END) AS export_started,
               SUM(CASE WHEN event_name = 'export_error' THEN 1 ELSE 0 END) AS export_error,
               SUM(CASE WHEN event_name = 'export_completed' AND format = 'pdf' THEN 1 ELSE 0 END) AS export_pdf,
               SUM(CASE WHEN event_name = 'export_completed' AND format = 'png' THEN 1 ELSE 0 END) AS export_png,
               0 AS export_png_transparent,
               0 AS export_jpeg,
               SUM(CASE WHEN event_name = 'export_completed' AND format = 'doc' THEN 1 ELSE 0 END) AS export_doc,
               SUM(CASE WHEN event_name = 'export_completed' AND format = 'txt' THEN 1 ELSE 0 END) AS export_txt,
               0 AS export_svg,
               SUM(CASE WHEN event_name = 'print_started' THEN 1 ELSE 0 END) AS prints,
               SUM(CASE WHEN event_name = 'share_clicked' THEN 1 ELSE 0 END) AS shares,
               SUM(CASE WHEN event_name = 'tool_handoff' THEN 1 ELSE 0 END) AS handoffs,
               SUM(CASE WHEN event_name = 'batch_transliteration' THEN 1 ELSE 0 END) AS batch_transliterations,
               0 AS canvas_interactions,
               0 AS template_uses,
               0 AS background_image_uses,
               SUM(CASE WHEN event_name = 'session_summary' THEN 1 ELSE 0 END) AS summary_count,
               SUM(CASE WHEN event_name = 'session_summary' AND length_bucket = '0' THEN 1 ELSE 0 END) AS length_0,
               SUM(CASE WHEN event_name = 'session_summary' AND length_bucket = '1-20' THEN 1 ELSE 0 END) AS length_1_20,
               SUM(CASE WHEN event_name = 'session_summary' AND length_bucket = '21-50' THEN 1 ELSE 0 END) AS length_21_50,
               SUM(CASE WHEN event_name = 'session_summary' AND length_bucket = '51-100' THEN 1 ELSE 0 END) AS length_51_100,
               SUM(CASE WHEN event_name = 'session_summary' AND length_bucket = '101-250' THEN 1 ELSE 0 END) AS length_101_250,
               SUM(CASE WHEN event_name = 'session_summary' AND length_bucket = '251-500' THEN 1 ELSE 0 END) AS length_251_500,
               SUM(CASE WHEN event_name = 'session_summary' AND length_bucket = '501-1000' THEN 1 ELSE 0 END) AS length_501_1000,
               SUM(CASE WHEN event_name = 'session_summary' AND length_bucket = '1001-2500' THEN 1 ELSE 0 END) AS length_1001_2500,
               SUM(CASE WHEN event_name = 'session_summary' AND length_bucket = '2500+' THEN 1 ELSE 0 END) AS length_2500_plus,
               SUM(CASE WHEN event_name = 'session_summary' AND active_time_bucket = '0-10s' THEN 1 ELSE 0 END) AS active_0_10,
               SUM(CASE WHEN event_name = 'session_summary' AND active_time_bucket = '11-30s' THEN 1 ELSE 0 END) AS active_11_30,
               SUM(CASE WHEN event_name = 'session_summary' AND active_time_bucket = '31-60s' THEN 1 ELSE 0 END) AS active_31_60,
               SUM(CASE WHEN event_name = 'session_summary' AND active_time_bucket = '61-180s' THEN 1 ELSE 0 END) AS active_61_180,
               SUM(CASE WHEN event_name = 'session_summary' AND active_time_bucket = '181-600s' THEN 1 ELSE 0 END) AS active_181_600,
               SUM(CASE WHEN event_name = 'session_summary' AND active_time_bucket = '600s+' THEN 1 ELSE 0 END) AS active_600_plus,
               SUM(CASE WHEN event_name = 'session_summary' AND input_mode = 'roman' THEN 1 ELSE 0 END) AS input_roman,
               SUM(CASE WHEN event_name = 'session_summary' AND input_mode = 'direct' THEN 1 ELSE 0 END) AS input_direct,
               SUM(CASE WHEN event_name = 'session_summary' AND input_mode = 'unknown' THEN 1 ELSE 0 END) AS input_unknown,
               0 AS input_voice,
               SUM(CASE WHEN event_name = 'page_session_started' AND device_class = 'mobile' THEN 1 ELSE 0 END) AS device_mobile,
               SUM(CASE WHEN event_name = 'page_session_started' AND device_class = 'tablet' THEN 1 ELSE 0 END) AS device_tablet,
               SUM(CASE WHEN event_name = 'page_session_started' AND device_class = 'desktop' THEN 1 ELSE 0 END) AS device_desktop,
               0 AS voice_exposed,
               0 AS voice_selected,
               0 AS voice_started,
               0 AS voice_final,
               0 AS voice_switch_continued,
               0 AS voice_error_permission_denied,
               0 AS voice_error_audio_capture,
               0 AS voice_error_no_speech,
               0 AS voice_error_network,
               0 AS voice_error_language_unsupported,
               0 AS voice_error_unknown,
               0 AS community_views,
               0 AS community_cta_clicks,
               0 AS writer_arrived,
               0 AS writer_viewed,
               0 AS writer_focused,
               0 AS writer_first_input,
               0 AS writer_first_urdu_success,
               0 AS writer_depth_20,
               0 AS writer_depth_100,
               0 AS writer_depth_500,
               0 AS writer_depth_1000,
               0 AS writer_outcome_first,
               0 AS card_studio_export_step_reached,
               0 AS card_studio_export_attempted,
               0 AS card_studio_export_quick,
               0 AS card_studio_export_advanced,
               0 AS continuation_shown,
               0 AS continuation_stored,
               0 AS continuation_destination_ready,
               0 AS continuation_payload_restored,
               0 AS continuation_destination_meaningful_start,
               MAX(received_at) AS latest_event_at
        FROM product_events
        WHERE received_at < strftime('%Y-%m-%dT%H:00:00Z', 'now')
        GROUP BY bucket_hour${toolExpression === "'all'" ? '' : ', tool'}
    `;
}

function replaceFromSelect(selectSql) {
    const columns = ['bucket_hour', 'tool'].concat(METRIC_COLUMNS).concat(['latest_event_at']);
    const assignments = METRIC_COLUMNS.map((column) => `${column} = excluded.${column}`).concat(['latest_event_at = excluded.latest_event_at']);
    return `INSERT INTO product_hourly_metrics (${columns.join(', ')}) ${selectSql}
            ON CONFLICT(bucket_hour, tool) DO UPDATE SET ${assignments.join(', ')}`;
}

async function ensureBackfill(db) {
    if (!backfillReady) {
        backfillReady = (async () => {
            const marker = await db.prepare("SELECT value FROM product_telemetry_meta WHERE key = 'rollup_backfill_v1'").first();
            if (marker && marker.value === 'done') return;
            const perTool = replaceFromSelect(legacyMetricSelect('tool'));
            const global = replaceFromSelect(legacyMetricSelect("'all'"));
            const handoffsByTool = `
                INSERT INTO product_hourly_handoffs (bucket_hour, tool, target_route, events)
                SELECT substr(received_at, 1, 13) || ':00:00Z', tool, target_route, COUNT(*)
                FROM product_events
                WHERE event_name = 'tool_handoff' AND target_route IS NOT NULL
                  AND received_at < strftime('%Y-%m-%dT%H:00:00Z', 'now')
                GROUP BY substr(received_at, 1, 13), tool, target_route
                ON CONFLICT(bucket_hour, tool, target_route) DO UPDATE SET events = excluded.events`;
            const handoffsGlobal = `
                INSERT INTO product_hourly_handoffs (bucket_hour, tool, target_route, events)
                SELECT substr(received_at, 1, 13) || ':00:00Z', 'all', target_route, COUNT(*)
                FROM product_events
                WHERE event_name = 'tool_handoff' AND target_route IS NOT NULL
                  AND received_at < strftime('%Y-%m-%dT%H:00:00Z', 'now')
                GROUP BY substr(received_at, 1, 13), target_route
                ON CONFLICT(bucket_hour, tool, target_route) DO UPDATE SET events = excluded.events`;
            await db.batch([
                db.prepare(perTool),
                db.prepare(global),
                db.prepare(handoffsByTool),
                db.prepare(handoffsGlobal),
                db.prepare(`INSERT INTO product_telemetry_meta (key, value, updated_at)
                            VALUES ('rollup_backfill_v1', 'done', strftime('%Y-%m-%dT%H:%M:%fZ','now'))
                            ON CONFLICT(key) DO UPDATE SET value = 'done', updated_at = excluded.updated_at`)
            ]);
        })().catch((error) => {
            backfillReady = null;
            throw error;
        });
    }
    return backfillReady;
}

async function runMaintenance(db) {
    const today = new Date().toISOString().slice(0, 10);
    if (maintenanceDay === today) return;
    const marker = await db.prepare("SELECT value FROM product_telemetry_meta WHERE key = 'raw_cleanup_day'").first();
    if (marker && marker.value === today) {
        maintenanceDay = today;
        return;
    }
    await db.batch([
        db.prepare("DELETE FROM product_events WHERE received_at < strftime('%Y-%m-%dT%H:%M:%fZ','now','-7 days')"),
        db.prepare(`INSERT INTO product_telemetry_meta (key, value, updated_at)
                    VALUES ('raw_cleanup_day', ?1, strftime('%Y-%m-%dT%H:%M:%fZ','now'))
                    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`).bind(today)
    ]);
    maintenanceDay = today;
}

function originAllowed(request) {
    const origin = request.headers.get('origin');
    if (!origin) return true;
    try {
        const host = new URL(origin).hostname.toLowerCase();
        return host === 'www.write-urdu.com' || host === 'write-urdu.com' || host.endsWith('.pages.dev') || host === 'localhost' || host === '127.0.0.1';
    } catch (error) {
        return false;
    }
}

function hourBucket(date) {
    return date.toISOString().slice(0, 13) + ':00:00Z';
}

function emptyDelta(tool, now) {
    const delta = { tool, latest_event_at: now };
    METRIC_COLUMNS.forEach((column) => { delta[column] = 0; });
    return delta;
}

function emptyShareDelta(tool, now) {
    const delta = { tool, latest_event_at: now };
    SHARE_METRIC_COLUMNS.forEach((column) => { delta[column] = 0; });
    return delta;
}

function incrementBucket(delta, prefix, value, mapping) {
    if (!value || !mapping[value]) return;
    delta[prefix + mapping[value]] += 1;
}

function applyEvent(delta, event) {
    if (event.eventName === 'page_session_started') {
        delta.visits += 1;
        incrementBucket(delta, 'device_', event.deviceClass, { mobile: 'mobile', tablet: 'tablet', desktop: 'desktop' });
    }
    if (event.eventName === 'editor_engaged' || event.eventName === 'tool_engaged') delta.engaged_visits += 1;
    if (event.eventName === 'copy_completed') delta.copies += 1;
    if (event.eventName === 'export_started') delta.export_started += 1;
    if (event.eventName === 'export_error') delta.export_error += 1;
    if (event.eventName === 'export_completed') {
        delta.exports += 1;
        const exportColumns = {
            pdf: 'export_pdf', png: 'export_png', png_transparent: 'export_png_transparent', jpeg: 'export_jpeg',
            doc: 'export_doc', txt: 'export_txt', svg: 'export_svg'
        };
        if (exportColumns[event.format]) delta[exportColumns[event.format]] += 1;
    }
    if (event.eventName === 'print_started') delta.prints += 1;
    if (event.eventName === 'share_clicked' || event.eventName === 'share_completed') delta.shares += 1;
    if (event.eventName === 'tool_handoff') delta.handoffs += 1;
    if (event.eventName === 'batch_transliteration') delta.batch_transliterations += 1;
    if (event.eventName === 'canvas_interaction') delta.canvas_interactions += 1;
    if (event.eventName === 'template_used') delta.template_uses += 1;
    if (event.eventName === 'background_image_used') delta.background_image_uses += 1;
    if (event.eventName === 'session_summary') {
        delta.summary_count += 1;
        incrementBucket(delta, 'length_', event.lengthBucket, {
            '0': '0', '1-20': '1_20', '21-50': '21_50', '51-100': '51_100', '101-250': '101_250',
            '251-500': '251_500', '501-1000': '501_1000', '1001-2500': '1001_2500', '2500+': '2500_plus'
        });
        incrementBucket(delta, 'active_', event.activeTimeBucket, {
            '0-10s': '0_10', '11-30s': '11_30', '31-60s': '31_60', '61-180s': '61_180', '181-600s': '181_600', '600s+': '600_plus'
        });
        incrementBucket(delta, 'input_', event.inputMode, { roman: 'roman', direct: 'direct', unknown: 'unknown', voice: 'voice' });
    }
    if (event.eventName === 'voice_exposed') delta.voice_exposed += 1;
    if (event.eventName === 'voice_selected') delta.voice_selected += 1;
    if (event.eventName === 'voice_started') delta.voice_started += 1;
    if (event.eventName === 'voice_final') delta.voice_final += 1;
    if (event.eventName === 'voice_switch_continued') delta.voice_switch_continued += 1;
    if (event.eventName === 'voice_error') {
        incrementBucket(delta, 'voice_error_', event.errorCategory, {
            'permission-denied': 'permission_denied', 'audio-capture': 'audio_capture', 'no-speech': 'no_speech',
            network: 'network', 'language-not-supported': 'language_unsupported', unknown: 'unknown'
        });
    }
    if (event.eventName === 'community_publication_viewed') delta.community_views += 1;
    if (event.eventName === 'community_write_cta_clicked') delta.community_cta_clicks += 1;
    if (event.eventName === 'writer_arrived') delta.writer_arrived += 1;
    if (event.eventName === 'writer_viewed') delta.writer_viewed += 1;
    if (event.eventName === 'writer_focused') delta.writer_focused += 1;
    if (event.eventName === 'writer_first_input') delta.writer_first_input += 1;
    if (event.eventName === 'writer_first_urdu_success') delta.writer_first_urdu_success += 1;
    if (event.eventName === 'writer_depth_20') delta.writer_depth_20 += 1;
    if (event.eventName === 'writer_depth_100') delta.writer_depth_100 += 1;
    if (event.eventName === 'writer_depth_500') delta.writer_depth_500 += 1;
    if (event.eventName === 'writer_depth_1000') delta.writer_depth_1000 += 1;
    if (event.eventName === 'writer_outcome_first') delta.writer_outcome_first += 1;
    if (event.eventName === 'card_studio_export_step_reached') delta.card_studio_export_step_reached += 1;
    if (event.eventName === 'card_studio_export_attempted') {
        delta.card_studio_export_attempted += 1;
        incrementBucket(delta, 'card_studio_export_', event.cardMode, { quick: 'quick', advanced: 'advanced' });
    }
    if (event.eventName === 'continuation_shown') delta.continuation_shown += 1;
    if (event.eventName === 'continuation_stored') delta.continuation_stored += 1;
    if (event.eventName === 'continuation_destination_ready') delta.continuation_destination_ready += 1;
    if (event.eventName === 'continuation_payload_restored') delta.continuation_payload_restored += 1;
    if (event.eventName === 'continuation_destination_meaningful_start') delta.continuation_destination_meaningful_start += 1;
}

function applyShareEvent(delta, event) {
    const mapping = {
        share_publish_started: 'publish_started',
        share_publish_completed: 'publish_completed',
        share_publish_failed: 'publish_failed',
        share_page_viewed: 'page_views',
        share_page_cta_clicked: 'cta_clicks',
        share_referred_creation_started: 'referred_creation_starts',
        share_referred_meaningful_start: 'referred_meaningful_starts',
        share_republish_completed: 'republish_completed',
        share_deleted: 'deletions',
        share_reported: 'reports',
        share_destination_ready: 'destination_ready',
        share_referral_recognized: 'referral_recognized'
    };
    if (mapping[event.eventName]) delta[mapping[event.eventName]] += 1;
    if (event.eventName === 'share_clicked' && (event.tool === 'public_share' || event.tool === 'card_studio')) delta.link_share_actions += 1;
    if (event.eventName === 'share_page_viewed') {
        incrementBucket(delta, 'device_', event.deviceClass, { mobile: 'mobile', tablet: 'tablet', desktop: 'desktop' });
    }
}

function isShareLoopEvent(event) {
    return event.eventName.indexOf('share_') === 0 || (event.eventName === 'share_clicked' && (event.tool === 'public_share' || event.tool === 'card_studio'));
}

function continuationPathStage(eventName) {
    return String(eventName || '').replace(/^continuation_path_/, '');
}

function aggregateEvents(events, now) {
    const byTool = new Map();
    const localeByTool = new Map();
    const deviceByTool = new Map();
    const shareByTool = new Map();
    const handoffs = new Map();
    const continuationPaths = new Map();
    const growthRequests = new Map();
    const cardGalleryFunnel = new Map();
    const wordCounts = new Map();
    const getDelta = (tool) => {
        if (!byTool.has(tool)) byTool.set(tool, emptyDelta(tool, now));
        return byTool.get(tool);
    };
    const getLocaleDelta = (locale, tool) => {
        const key = locale + '|' + tool;
        if (!localeByTool.has(key)) {
            const delta = emptyDelta(tool, now);
            delta.locale = locale;
            localeByTool.set(key, delta);
        }
        return localeByTool.get(key);
    };
    const getDeviceDelta = (deviceClass, tool) => {
        const key = deviceClass + '|' + tool;
        if (!deviceByTool.has(key)) {
            const delta = emptyDelta(tool, now);
            delta.device_class = deviceClass;
            deviceByTool.set(key, delta);
        }
        return deviceByTool.get(key);
    };
    const getShareDelta = (tool) => {
        if (!shareByTool.has(tool)) shareByTool.set(tool, emptyShareDelta(tool, now));
        return shareByTool.get(tool);
    };

    events.forEach((event) => {
        if (event.eventName === 'words_added') {
            const deviceClass = event.deviceClass || 'unknown';
            const key = [event.tool, event.locale, deviceClass].join('|');
            const item = wordCounts.get(key) || { tool: event.tool, locale: event.locale, deviceClass, words_typed: 0, words_voice: 0, words_pasted: 0, reports: 0, latest_event_at: now };
            item.words_typed += event.wordsTyped;
            item.words_voice += event.wordsVoice;
            item.words_pasted += event.wordsPasted;
            item.reports += 1;
            wordCounts.set(key, item);
            return;
        }
        applyEvent(getDelta(event.tool), event);
        applyEvent(getDelta('all'), event);
        applyEvent(getLocaleDelta(event.locale, event.tool), event);
        applyEvent(getLocaleDelta(event.locale, 'all'), event);
        if (event.deviceClass) {
            applyEvent(getDeviceDelta(event.deviceClass, event.tool), event);
            applyEvent(getDeviceDelta(event.deviceClass, 'all'), event);
        }
        if (isShareLoopEvent(event)) {
            applyShareEvent(getShareDelta(event.tool), event);
            applyShareEvent(getShareDelta('all'), event);
        }
        if (CONTINUATION_PATH_EVENTS.has(event.eventName)) {
            const key = [event.recommendationId, event.sourceWorkspace, event.destinationWorkspace, event.pathVersion, event.releaseMarker, event.deviceClass || 'unknown'].join('|');
            if (!continuationPaths.has(key)) {
                const delta = {
                    recommendationId: event.recommendationId, sourceWorkspace: event.sourceWorkspace, destinationWorkspace: event.destinationWorkspace,
                    pathVersion: event.pathVersion, releaseMarker: event.releaseMarker, deviceClass: event.deviceClass || 'unknown',
                    handoffRequired: event.handoffRequired, restoreRequired: event.restoreRequired, latest_event_at: now
                };
                CONTINUATION_PATH_COLUMNS.forEach((column) => { delta[column] = 0; });
                continuationPaths.set(key, delta);
            }
            const delta = continuationPaths.get(key);
            const stage = continuationPathStage(event.eventName);
            if (CONTINUATION_PATH_COLUMNS.indexOf(stage) >= 0) delta[stage] += 1;
        }
        if (event.eventName === 'growth_request_stage') {
            const key = [event.requestFamily, event.growthWorkspace, event.writerState, event.growthAccountState, event.growthReleaseMarker, event.suppressionWinner, event.suppressionReason, event.deviceClass || 'unknown'].join('|');
            if (!growthRequests.has(key)) {
                const delta = { requestFamily: event.requestFamily, growthWorkspace: event.growthWorkspace, writerState: event.writerState, accountState: event.growthAccountState, releaseMarker: event.growthReleaseMarker, suppressionWinner: event.suppressionWinner, suppressionReason: event.suppressionReason, deviceClass: event.deviceClass || 'unknown', latest_event_at: now };
                GROWTH_STAGE_COLUMNS.forEach((column) => { delta[column] = 0; });
                growthRequests.set(key, delta);
            }
            const delta = growthRequests.get(key);
            if (GROWTH_STAGE_COLUMNS.indexOf(event.growthStage) >= 0) delta[event.growthStage] += 1;
        }
        if (CARD_GALLERY_EVENTS.has(event.eventName)) {
            const successState = event.success === null ? 'unknown' : (event.success ? 'success' : 'failed');
            const key = [event.eventName, event.backgroundId || 'none', event.galleryCategory || 'none', event.galleryTextBucket, event.deviceClass || 'unknown', successState].join('|');
            const current = cardGalleryFunnel.get(key);
            cardGalleryFunnel.set(key, {
                eventName: event.eventName,
                backgroundId: event.backgroundId || 'none',
                category: event.galleryCategory || 'none',
                textLengthBucket: event.galleryTextBucket,
                deviceClass: event.deviceClass || 'unknown',
                successState,
                events: (current && current.events || 0) + 1,
                latest_event_at: now
            });
        }
        if (event.eventName === 'tool_handoff' && event.targetRoute) {
            [event.tool, 'all'].forEach((tool) => {
                const key = tool + '|' + event.targetRoute;
                handoffs.set(key, { tool, targetRoute: event.targetRoute, events: (handoffs.get(key)?.events || 0) + 1 });
            });
        }
    });
    return {
        byTool: Array.from(byTool.values()),
        localeByTool: Array.from(localeByTool.values()),
        deviceByTool: Array.from(deviceByTool.values()),
        shareByTool: Array.from(shareByTool.values()),
        handoffs: Array.from(handoffs.values()),
        continuationPaths: Array.from(continuationPaths.values()),
        growthRequests: Array.from(growthRequests.values()),
        cardGalleryFunnel: Array.from(cardGalleryFunnel.values()),
        wordCounts: Array.from(wordCounts.values())
    };
}

function metricUpsert(db, bucket, delta) {
    const columns = ['bucket_hour', 'tool'].concat(METRIC_COLUMNS).concat(['latest_event_at']);
    const placeholders = columns.map(() => '?').join(', ');
    const assignments = METRIC_COLUMNS.map((column) => `${column} = ${column} + excluded.${column}`)
        .concat(['latest_event_at = MAX(COALESCE(latest_event_at, excluded.latest_event_at), excluded.latest_event_at)']);
    const values = [bucket, delta.tool].concat(METRIC_COLUMNS.map((column) => delta[column])).concat([delta.latest_event_at]);
    return db.prepare(`INSERT INTO product_hourly_metrics (${columns.join(', ')}) VALUES (${placeholders})
                       ON CONFLICT(bucket_hour, tool) DO UPDATE SET ${assignments.join(', ')}`).bind(...values);
}

function localeMetricUpsert(db, bucket, delta) {
    const columns = ['bucket_hour', 'locale', 'tool'].concat(METRIC_COLUMNS).concat(['latest_event_at']);
    const placeholders = columns.map(() => '?').join(', ');
    const assignments = METRIC_COLUMNS.map((column) => `${column} = ${column} + excluded.${column}`)
        .concat(['latest_event_at = MAX(COALESCE(latest_event_at, excluded.latest_event_at), excluded.latest_event_at)']);
    const values = [bucket, delta.locale, delta.tool].concat(METRIC_COLUMNS.map((column) => delta[column])).concat([delta.latest_event_at]);
    return db.prepare(`INSERT INTO product_hourly_locale_metrics (${columns.join(', ')}) VALUES (${placeholders})
                       ON CONFLICT(bucket_hour, locale, tool) DO UPDATE SET ${assignments.join(', ')}`).bind(...values);
}

function deviceMetricUpsert(db, bucket, delta) {
    const columns = ['bucket_hour', 'device_class', 'tool'].concat(METRIC_COLUMNS).concat(['latest_event_at']);
    const placeholders = columns.map(() => '?').join(', ');
    const assignments = METRIC_COLUMNS.map((column) => `${column} = ${column} + excluded.${column}`)
        .concat(['latest_event_at = MAX(COALESCE(latest_event_at, excluded.latest_event_at), excluded.latest_event_at)']);
    const values = [bucket, delta.device_class, delta.tool].concat(METRIC_COLUMNS.map((column) => delta[column])).concat([delta.latest_event_at]);
    return db.prepare(`INSERT INTO product_hourly_device_metrics (${columns.join(', ')}) VALUES (${placeholders})
                       ON CONFLICT(bucket_hour, device_class, tool) DO UPDATE SET ${assignments.join(', ')}`).bind(...values);
}

function shareMetricUpsert(db, bucket, delta) {
    const columns = ['bucket_hour', 'tool'].concat(SHARE_METRIC_COLUMNS).concat(['latest_event_at']);
    const placeholders = columns.map(() => '?').join(', ');
    const assignments = SHARE_METRIC_COLUMNS.map((column) => `${column} = ${column} + excluded.${column}`)
        .concat(['latest_event_at = MAX(COALESCE(latest_event_at, excluded.latest_event_at), excluded.latest_event_at)']);
    const values = [bucket, delta.tool].concat(SHARE_METRIC_COLUMNS.map((column) => delta[column])).concat([delta.latest_event_at]);
    return db.prepare(`INSERT INTO share_hourly_metrics (${columns.join(', ')}) VALUES (${placeholders})
                       ON CONFLICT(bucket_hour, tool) DO UPDATE SET ${assignments.join(', ')}`).bind(...values);
}

function handoffUpsert(db, bucket, item) {
    return db.prepare(`INSERT INTO product_hourly_handoffs (bucket_hour, tool, target_route, events)
                       VALUES (?1, ?2, ?3, ?4)
                       ON CONFLICT(bucket_hour, tool, target_route) DO UPDATE SET events = events + excluded.events`)
        .bind(bucket, item.tool, item.targetRoute, item.events);
}

function continuationPathUpsert(db, bucket, item) {
    const columns = ['bucket_hour', 'recommendation_id', 'source_workspace', 'destination_workspace', 'path_version', 'release_marker', 'device_class', 'handoff_required', 'restore_required']
        .concat(CONTINUATION_PATH_COLUMNS).concat(['latest_event_at']);
    const placeholders = columns.map(() => '?').join(', ');
    const assignments = [
        'handoff_required = MAX(handoff_required, excluded.handoff_required)',
        'restore_required = MAX(restore_required, excluded.restore_required)'
    ].concat(CONTINUATION_PATH_COLUMNS.map((column) => `${column} = ${column} + excluded.${column}`))
      .concat(['latest_event_at = MAX(COALESCE(latest_event_at, excluded.latest_event_at), excluded.latest_event_at)']);
    const values = [bucket, item.recommendationId, item.sourceWorkspace, item.destinationWorkspace, item.pathVersion, item.releaseMarker, item.deviceClass, item.handoffRequired, item.restoreRequired]
        .concat(CONTINUATION_PATH_COLUMNS.map((column) => item[column])).concat([item.latest_event_at]);
    return db.prepare(`INSERT INTO continuation_hourly_paths (${columns.join(', ')}) VALUES (${placeholders})
                       ON CONFLICT(bucket_hour, recommendation_id, source_workspace, destination_workspace, path_version, release_marker, device_class)
                       DO UPDATE SET ${assignments.join(', ')}`).bind(...values);
}

function growthRequestUpsert(db, bucket, item) {
    const dimensions = ['bucket_hour', 'request_family', 'growth_workspace', 'writer_state', 'account_state', 'release_marker', 'suppression_winner', 'suppression_reason', 'device_class'];
    const columns = dimensions.concat(GROWTH_STAGE_COLUMNS).concat(['latest_event_at']);
    const placeholders = columns.map(() => '?').join(', ');
    const assignments = GROWTH_STAGE_COLUMNS.map((column) => `${column} = ${column} + excluded.${column}`)
      .concat(['latest_event_at = MAX(COALESCE(latest_event_at, excluded.latest_event_at), excluded.latest_event_at)']);
    const values = [bucket, item.requestFamily, item.growthWorkspace, item.writerState, item.accountState, item.releaseMarker, item.suppressionWinner, item.suppressionReason, item.deviceClass]
      .concat(GROWTH_STAGE_COLUMNS.map((column) => item[column])).concat([item.latest_event_at]);
    return db.prepare(`INSERT INTO growth_hourly_requests (${columns.join(', ')} ) VALUES (${placeholders})
                       ON CONFLICT(bucket_hour, request_family, growth_workspace, writer_state, account_state, release_marker, suppression_winner, suppression_reason, device_class)
                       DO UPDATE SET ${assignments.join(', ')}`).bind(...values);
}

function cardGalleryFunnelUpsert(db, bucket, item) {
    return db.prepare(`INSERT INTO card_gallery_hourly_funnel
        (bucket_hour, event_name, background_id, category, text_length_bucket, device_class, success_state, events, latest_event_at)
        VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)
        ON CONFLICT(bucket_hour, event_name, background_id, category, text_length_bucket, device_class, success_state)
        DO UPDATE SET events = events + excluded.events,
                      latest_event_at = MAX(COALESCE(latest_event_at, excluded.latest_event_at), excluded.latest_event_at)`)
        .bind(bucket, item.eventName, item.backgroundId, item.category, item.textLengthBucket, item.deviceClass, item.successState, item.events, item.latest_event_at);
}

function wordCountUpsert(db, bucket, item) {
    const assignments = WORD_COUNT_COLUMNS.map((column) => `${column} = ${column} + excluded.${column}`)
        .concat(['latest_event_at = MAX(COALESCE(latest_event_at, excluded.latest_event_at), excluded.latest_event_at)']);
    return db.prepare(`INSERT INTO word_hourly_counts (bucket_hour, tool, locale, device_class, words_typed, words_voice, words_pasted, reports, latest_event_at)
        VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)
        ON CONFLICT(bucket_hour, tool, locale, device_class) DO UPDATE SET ${assignments.join(', ')}`)
        .bind(bucket, item.tool, item.locale, item.deviceClass, item.words_typed, item.words_voice, item.words_pasted, item.reports, item.latest_event_at);
}

export async function onRequestPost(context) {
    const { request, env } = context;
    if (!originAllowed(request)) return json(403, { error: 'origin_not_allowed' });
    if (!env.METRICS_DB) return json(503, { error: 'metrics_db_unavailable' });

    const contentLength = Number(request.headers.get('content-length') || 0);
    if (contentLength > 32768) return json(413, { error: 'payload_too_large' });

    let body;
    try {
        body = await request.json();
    } catch (error) {
        return json(400, { error: 'invalid_json' });
    }

    const incoming = Array.isArray(body && body.events) ? body.events : [];
    if (!incoming.length || incoming.length > 10) return json(400, { error: 'invalid_event_batch' });

    // Drop unrecognised events individually. Rejecting the whole batch for one
    // unknown name silently discarded the valid events queued with it.
    const events = incoming.map(cleanEvent).filter(Boolean);
    const dropped = incoming.length - events.length;
    if (!events.length) return json(400, { error: 'invalid_event' });

    try {
        const db = env.METRICS_DB;
        await ensureSchema(db);
        await ensureBackfill(db);
        await runMaintenance(db);

        const now = new Date();
        const bucket = hourBucket(now);
        const aggregated = aggregateEvents(events, now.toISOString());
        const statements = aggregated.byTool.map((delta) => metricUpsert(db, bucket, delta))
            .concat(aggregated.localeByTool.map((delta) => localeMetricUpsert(db, bucket, delta)))
            .concat(aggregated.deviceByTool.map((delta) => deviceMetricUpsert(db, bucket, delta)))
            .concat(aggregated.shareByTool.map((delta) => shareMetricUpsert(db, bucket, delta)))
            .concat(aggregated.handoffs.map((item) => handoffUpsert(db, bucket, item)))
            .concat(aggregated.continuationPaths.map((item) => continuationPathUpsert(db, bucket, item)))
            .concat(aggregated.growthRequests.map((item) => growthRequestUpsert(db, bucket, item)))
            .concat(aggregated.cardGalleryFunnel.map((item) => cardGalleryFunnelUpsert(db, bucket, item)))
            .concat(aggregated.wordCounts.map((item) => wordCountUpsert(db, bucket, item)));
        await db.batch(statements);
        return json(202, { accepted: events.length, dropped, rollup_rows: statements.length });
    } catch (error) {
        console.error('product telemetry rollup failed', error);
        return json(503, { error: 'metrics_write_failed' });
    }
}

export function onRequestGet() {
    return json(405, { error: 'method_not_allowed' });
}
