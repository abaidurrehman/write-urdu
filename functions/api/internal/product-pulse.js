const ALLOWED_DAYS = new Set([1, 7, 30]);
const METRICS_SEMANTICS_VERSION = 'wu-plat-002h-s0-2026-09-06-v1';
const VOICE_METRIC_COLUMNS = [
  'voice_exposed', 'voice_selected', 'voice_started', 'voice_final', 'voice_switch_continued',
  'voice_error_permission_denied', 'voice_error_audio_capture', 'voice_error_no_speech',
  'voice_error_network', 'voice_error_language_unsupported', 'voice_error_unknown'
];
const WRITER_FUNNEL_METRIC_COLUMNS = [
  'writer_arrived', 'writer_viewed', 'writer_focused', 'writer_first_input', 'writer_first_urdu_success',
  'writer_depth_20', 'writer_depth_100', 'writer_depth_500', 'writer_depth_1000', 'writer_outcome_first'
];
const CARD_STUDIO_METRIC_COLUMNS = [
  'card_studio_export_step_reached', 'card_studio_export_attempted', 'card_studio_export_quick', 'card_studio_export_advanced'
];
const CONTINUATION_METRIC_COLUMNS = [
  'continuation_shown', 'continuation_stored', 'continuation_destination_ready', 'continuation_payload_restored',
  'continuation_destination_meaningful_start'
];
const METRIC_COLUMNS = [
  'visits', 'engaged_visits', 'copies', 'exports',
  'export_pdf', 'export_png', 'export_png_transparent', 'export_jpeg', 'export_doc', 'export_txt', 'export_svg',
  'prints', 'shares', 'handoffs', 'batch_transliterations',
  'canvas_interactions', 'template_uses', 'background_image_uses', 'summary_count',
  'length_0', 'length_1_20', 'length_21_50', 'length_51_100', 'length_101_250',
  'length_251_500', 'length_501_1000', 'length_1001_2500', 'length_2500_plus',
  'active_0_10', 'active_11_30', 'active_31_60', 'active_61_180', 'active_181_600', 'active_600_plus',
  'input_roman', 'input_direct', 'input_unknown', 'input_voice',
  'device_mobile', 'device_tablet', 'device_desktop'
].concat(VOICE_METRIC_COLUMNS).concat(WRITER_FUNNEL_METRIC_COLUMNS).concat(CARD_STUDIO_METRIC_COLUMNS).concat(CONTINUATION_METRIC_COLUMNS);
const SHARE_METRIC_COLUMNS = [
  'publish_started', 'publish_completed', 'publish_failed', 'page_views', 'cta_clicks',
  'referred_creation_starts', 'referred_meaningful_starts', 'republish_completed', 'deletions', 'reports', 'link_share_actions',
  'device_mobile', 'device_tablet', 'device_desktop',
  'destination_ready', 'referral_recognized'
];

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff'
    }
  });
}

function allowedHost(request, env) {
  const hostname = new URL(request.url).hostname.toLowerCase();
  const configured = String(env.PRODUCT_OS_HOST || 'os.write-urdu.com').toLowerCase();
  return hostname === configured || hostname === 'localhost' || hostname === '127.0.0.1';
}

function rows(result) {
  return result && Array.isArray(result.results) ? result.results : [];
}

async function tableExists(db, table) {
  const result = await db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?1").bind(table).first();
  return Boolean(result && result.name === table);
}

function hourIso(date) {
  return date.toISOString().slice(0, 13) + ':00:00Z';
}

function windowBounds(days) {
  const now = new Date();
  const currentHour = new Date(now);
  currentHour.setUTCMinutes(0, 0, 0);
  const end = new Date(currentHour.getTime() + 60 * 60 * 1000);
  const start = new Date(currentHour.getTime() - days * 24 * 60 * 60 * 1000);
  const previousStart = new Date(start.getTime() - days * 24 * 60 * 60 * 1000);
  return {
    currentStart: hourIso(start),
    currentEnd: hourIso(end),
    previousStart: hourIso(previousStart),
    previousEnd: hourIso(start)
  };
}

async function summaryForWindow(db, start, end) {
  const sums = METRIC_COLUMNS.map((column) => `SUM(${column}) AS ${column}`).join(',\n      ');
  return (await db.prepare(`
    SELECT ${sums}, MAX(latest_event_at) AS latest_event_at
    FROM product_hourly_metrics
    WHERE tool = 'all' AND bucket_hour >= ?1 AND bucket_hour < ?2
  `).bind(start, end).first()) || {};
}

async function shareSummaryForWindow(db, start, end) {
  const sums = SHARE_METRIC_COLUMNS.map((column) => `SUM(${column}) AS ${column}`).join(',\n      ');
  return (await db.prepare(`
    SELECT ${sums}, MAX(latest_event_at) AS latest_event_at
    FROM share_hourly_metrics
    WHERE tool = 'all' AND bucket_hour >= ?1 AND bucket_hour < ?2
  `).bind(start, end).first()) || {};
}

function n(row, key) {
  return Number(row && row[key] || 0);
}

function ratio(numerator, denominator) {
  return denominator ? numerator / denominator : 0;
}

// Bounded rates are only emitted when numerator and denominator describe a
// compatible population. Invalid historical/mixed-path pairs return null; we
// never cap a mathematically invalid conversion at 100%.
function boundedRate(numerator, denominator) {
  const num = Number(numerator || 0);
  const den = Number(denominator || 0);
  if (!den) return num === 0 ? 0 : null;
  if (num < 0 || num > den) return null;
  return num / den;
}

function compatibleDifference(parent, child) {
  const parentCount = Number(parent || 0);
  const childCount = Number(child || 0);
  if (parentCount < 0 || childCount < 0 || childCount > parentCount) return null;
  return parentCount - childCount;
}

function distribution(items) {
  return items.filter((item) => Number(item.summaries || 0) > 0);
}

function exportRows(summary) {
  return [
    { format: 'pdf', events: n(summary, 'export_pdf') },
    { format: 'png', events: n(summary, 'export_png') + n(summary, 'export_png_transparent') },
    { format: 'jpeg', events: n(summary, 'export_jpeg') },
    { format: 'doc', events: n(summary, 'export_doc') },
    { format: 'txt', events: n(summary, 'export_txt') },
    { format: 'svg', events: n(summary, 'export_svg') },
    { format: 'png_transparent', events: n(summary, 'export_png_transparent') }
  ].filter((item) => item.events > 0);
}

function voiceErrorRows(summary) {
  return [
    { category: 'permission_denied', events: n(summary, 'voice_error_permission_denied') },
    { category: 'audio_capture', events: n(summary, 'voice_error_audio_capture') },
    { category: 'no_speech', events: n(summary, 'voice_error_no_speech') },
    { category: 'network', events: n(summary, 'voice_error_network') },
    { category: 'language_unsupported', events: n(summary, 'voice_error_language_unsupported') },
    { category: 'unknown', events: n(summary, 'voice_error_unknown') }
  ].filter((item) => item.events > 0);
}

// Cross-workspace Voice adoption/completion answering spec §7's 8 questions.
// Reads only the existing per-tool product_hourly_metrics counters from
// migrations/0009 and 0010 (no session-level join, no Search Console join).
function voiceSection(current, toolRows) {
  const started = n(current, 'voice_started');
  const final = n(current, 'voice_final');
  const byWorkspace = (toolRows || [])
    .filter((row) => n(row, 'voice_exposed') > 0 || n(row, 'voice_started') > 0)
    .map((row) => {
      const rowStarted = n(row, 'voice_started');
      const rowFinal = n(row, 'voice_final');
      return {
        tool: row.tool,
        sessions: n(row, 'sessions'),
        voice_exposed: n(row, 'voice_exposed'),
        voice_selected: n(row, 'voice_selected'),
        voice_started: rowStarted,
        voice_final: rowFinal,
        voice_switch_continued: n(row, 'voice_switch_continued'),
        adoption_rate: ratio(rowStarted, n(row, 'sessions')),
        final_rate: ratio(rowFinal, rowStarted),
        switch_continued_rate: ratio(n(row, 'voice_switch_continued'), rowFinal),
        voice_led_sessions: n(row, 'input_voice'),
        voice_led_share_of_concluded_sessions: ratio(n(row, 'input_voice'), n(row, 'summary_count')),
        device_mobile: n(row, 'device_mobile'),
        device_tablet: n(row, 'device_tablet'),
        device_desktop: n(row, 'device_desktop')
      };
    })
    .sort((a, b) => b.adoption_rate - a.adoption_rate);

  const voiceEligibleDevices = byWorkspace.reduce((totals, row) => {
    totals.mobile += row.device_mobile;
    totals.tablet += row.device_tablet;
    totals.desktop += row.device_desktop;
    return totals;
  }, { mobile: 0, tablet: 0, desktop: 0 });

  return {
    ready: byWorkspace.length > 0 || started > 0 || n(current, 'voice_exposed') > 0,
    exposed: n(current, 'voice_exposed'),
    selected: n(current, 'voice_selected'),
    started,
    final,
    switch_continued: n(current, 'voice_switch_continued'),
    final_rate: ratio(final, started),
    switch_continued_rate: ratio(n(current, 'voice_switch_continued'), final),
    voice_led_sessions: n(current, 'input_voice'),
    voice_led_share_of_concluded_sessions: ratio(n(current, 'input_voice'), n(current, 'summary_count')),
    errors: voiceErrorRows(current),
    by_workspace: byWorkspace,
    // Visits to workspaces where Voice is exposed, split by device. Device is
    // captured on page visits, not on individual voice events, so this is the
    // device mix of Voice-eligible traffic, not confirmed voice usage itself.
    eligible_workspace_devices: [
      { device_class: 'desktop', sessions: voiceEligibleDevices.desktop },
      { device_class: 'mobile', sessions: voiceEligibleDevices.mobile },
      { device_class: 'tablet', sessions: voiceEligibleDevices.tablet }
    ].filter((item) => item.sessions > 0)
  };
}

// WU-PLAT-002H Gate A: first-value funnel (H1). Answers whether the
// zero-character session population is UX abandonment, telemetry noise, or
// non-writing intent by exposing session-state counts between page visit and
// first useful outcome. Reads only the existing per-tool product_hourly_metrics
// counters from migration 0015 -- no session-level join, no content.
const WRITER_ELIGIBLE_TOOLS = ['basic_editor', 'rich_editor', 'urdu_keyboard'];

// WU-PLAT-002H Gate B2 M1: mobile-specific first-value funnel, sourced from
// product_hourly_device_metrics (migration adding a device_class dimension to
// the existing writer funnel columns). The base product_hourly_metrics/
// toolRows rollup cannot answer this -- device_mobile and writer_viewed are
// independent counters in the same row, not cross-tabbed -- so the spec 9.2
// primary metric (mobile writer_first_input / mobile writer_eligible) needs
// this dedicated device rollup.
function deviceActivationSection(deviceRows) {
  const eligible = (deviceRows || []).filter((row) => WRITER_ELIGIBLE_TOOLS.indexOf(row.tool) >= 0);
  const byDeviceClass = new Map();
  eligible.forEach((row) => {
    const key = row.device_class;
    if (!byDeviceClass.has(key)) {
      byDeviceClass.set(key, { device_class: key, writer_arrived: 0, writer_viewed: 0, writer_focused: 0, writer_first_input: 0, writer_first_urdu_success: 0, writer_outcome_first: 0 });
    }
    const totals = byDeviceClass.get(key);
    totals.writer_arrived += n(row, 'writer_arrived');
    totals.writer_viewed += n(row, 'writer_viewed');
    totals.writer_focused += n(row, 'writer_focused');
    totals.writer_first_input += n(row, 'writer_first_input');
    totals.writer_first_urdu_success += n(row, 'writer_first_urdu_success');
    totals.writer_outcome_first += n(row, 'writer_outcome_first');
  });
  const byDevice = Array.from(byDeviceClass.values()).map((totals) => ({
    ...totals,
    // writer_arrived is sent from the top of the page, before the deferred
    // telemetry that counts writer_viewed; viewed ÷ arrived shows how many
    // visitors stay long enough for the page to finish loading.
    viewed_rate: boundedRate(totals.writer_viewed, totals.writer_arrived),
    arrived_first_input_rate: boundedRate(totals.writer_first_input, totals.writer_arrived),
    focused_rate: boundedRate(totals.writer_focused, totals.writer_viewed),
    first_input_rate: boundedRate(totals.writer_first_input, totals.writer_viewed),
    first_urdu_success_rate: boundedRate(totals.writer_first_urdu_success, totals.writer_first_input),
    outcome_rate: boundedRate(totals.writer_outcome_first, totals.writer_first_input)
  }));
  const mobile = byDeviceClass.get('mobile');
  return {
    ready: byDevice.length > 0,
    by_device: byDevice,
    // Spec WU-PLAT-002H-MOBILE-ACTIVATION-REPAIR.md 9.2 primary metric.
    mobile_writer_first_input_rate: mobile ? boundedRate(mobile.writer_first_input, mobile.writer_viewed) : null
  };
}

function activationSection(current, toolRows, deviceRows) {
  const arrived = n(current, 'writer_arrived');
  const viewed = n(current, 'writer_viewed');
  const focused = n(current, 'writer_focused');
  const firstInput = n(current, 'writer_first_input');
  const firstUrduSuccess = n(current, 'writer_first_urdu_success');
  const outcomeFirst = n(current, 'writer_outcome_first');

  const byWorkspace = (toolRows || [])
    .filter((row) => WRITER_ELIGIBLE_TOOLS.indexOf(row.tool) >= 0 && n(row, 'writer_viewed') > 0)
    .map((row) => ({
      tool: row.tool,
      writer_viewed: n(row, 'writer_viewed'),
      writer_focused: n(row, 'writer_focused'),
      writer_first_input: n(row, 'writer_first_input'),
      writer_first_urdu_success: n(row, 'writer_first_urdu_success'),
      writer_outcome_first: n(row, 'writer_outcome_first'),
      device_mobile: n(row, 'device_mobile'),
      device_tablet: n(row, 'device_tablet'),
      device_desktop: n(row, 'device_desktop')
    }))
    .sort((a, b) => b.writer_viewed - a.writer_viewed);

  const eligibleDevices = byWorkspace.reduce((totals, row) => {
    totals.mobile += row.device_mobile;
    totals.tablet += row.device_tablet;
    totals.desktop += row.device_desktop;
    return totals;
  }, { mobile: 0, tablet: 0, desktop: 0 });

  return {
    ready: viewed > 0,
    funnel: {
      writer_arrived: arrived,
      writer_viewed: viewed,
      writer_focused: focused,
      writer_first_input: firstInput,
      writer_first_urdu_success: firstUrduSuccess,
      writer_depth_20: n(current, 'writer_depth_20'),
      writer_depth_100: n(current, 'writer_depth_100'),
      writer_depth_500: n(current, 'writer_depth_500'),
      writer_depth_1000: n(current, 'writer_depth_1000'),
      writer_outcome_first: outcomeFirst
    },
    conversion: {
      // Arrival is counted from the top of the page; viewed only once the
      // deferred telemetry runs. Null until arrivals are being recorded.
      viewed_rate: arrived > 0 ? boundedRate(viewed, arrived) : null,
      // Focus and first input are sibling coverage states under writer-viewed;
      // input does not require the focus event to have fired first.
      focused_rate: boundedRate(focused, viewed),
      first_input_rate: boundedRate(firstInput, viewed),
      // Urdu-success is meaningful after an input event; outcome can occur via
      // direct Urdu/imported state and therefore uses first-input, not Urdu-success.
      first_urdu_success_rate: boundedRate(firstUrduSuccess, firstInput),
      outcome_rate: boundedRate(outcomeFirst, firstInput)
    },
    metric_definitions: {
      viewed_rate: { numerator: 'writer_viewed', denominator: 'writer_arrived', semantics: 'bounded_state_coverage' },
      focused_rate: { numerator: 'writer_focused', denominator: 'writer_viewed', semantics: 'bounded_state_coverage' },
      first_input_rate: { numerator: 'writer_first_input', denominator: 'writer_viewed', semantics: 'bounded_state_coverage' },
      first_urdu_success_rate: { numerator: 'writer_first_urdu_success', denominator: 'writer_first_input', semantics: 'bounded_state_coverage' },
      outcome_rate: { numerator: 'writer_outcome_first', denominator: 'writer_first_input', semantics: 'bounded_state_coverage' }
    },
    // These are compatible state differences, not a strict sequential funnel.
    // Null means the historical aggregates cannot support that subtraction.
    session_classification: {
      arrived_not_viewed: arrived > 0 ? compatibleDifference(arrived, viewed) : null,
      visible_not_focused: compatibleDifference(viewed, focused),
      visible_no_input: compatibleDifference(viewed, firstInput),
      input_no_urdu_success: compatibleDifference(firstInput, firstUrduSuccess),
      input_no_outcome: compatibleDifference(firstInput, outcomeFirst),
      input_with_outcome: outcomeFirst <= firstInput ? outcomeFirst : null
    },
    by_workspace: byWorkspace,
    // Device is captured on page visits, not on individual writer-funnel
    // events, so this is the device mix of writer-eligible traffic, not a
    // per-funnel-step device split.
    eligible_workspace_devices: [
      { device_class: 'desktop', sessions: eligibleDevices.desktop },
      { device_class: 'mobile', sessions: eligibleDevices.mobile },
      { device_class: 'tablet', sessions: eligibleDevices.tablet }
    ].filter((item) => item.sessions > 0),
    device_funnel: deviceActivationSection(deviceRows)
  };
}

// WU-PLAT-002H Gate A completion: Card Studio completion funnel (spec Funnel
// 6). Visit/preset/text/canvas stages reuse the existing generic per-tool
// counters (filtered tool='card_studio'); export-step/attempted/mode columns
// come from migration 0016. No content, no per-card identifiers.
function cardStudioSection(toolRows) {
  const row = (toolRows || []).find((item) => item.tool === 'card_studio');
  if (!row) return { ready: false };
  const visits = n(row, 'sessions');
  const textEntered = n(row, 'engaged_sessions');
  const canvasChange = n(row, 'canvas_interactions');
  const stepReached = n(row, 'card_studio_export_step_reached');
  const attempted = n(row, 'card_studio_export_attempted');
  const quick = n(row, 'card_studio_export_quick');
  const advanced = n(row, 'card_studio_export_advanced');
  return {
    ready: visits > 0,
    funnel: {
      visit: visits,
      preset_choice: n(row, 'template_uses'),
      text_entered: textEntered,
      first_canvas_change: canvasChange,
      export_step_reached: stepReached,
      export_attempted: attempted
    },
    conversion: {
      text_entered_rate: boundedRate(textEntered, visits),
      canvas_change_rate: boundedRate(canvasChange, textEntered),
      // export_step_reached is optional/branch-specific and cannot be a
      // denominator for all export attempts. Keep the raw count above.
      export_step_reached_rate: null,
      export_attempted_rate: boundedRate(attempted, textEntered)
    },
    branch_semantics: {
      export_step_reached: 'optional_branch_counter',
      export_attempted_denominator: 'text_entered'
    },
    mode_split: {
      quick,
      advanced,
      advanced_rate: boundedRate(advanced, quick + advanced)
    }
  };
}

// WU-PLAT-002H Gate A completion: continuation funnel (spec Funnel 3).
// "Selected" reuses the existing tool_handoff-derived `handoffs` counter so
// the established name/dashboard usage is not disturbed. Instrumented on top
// of both existing handoff-wiring code paths without unifying them -- see
// the Gate A completion plan for the known dual-system caveat.
function continuationPathSection(pathRows) {
  const grouped = new Map();
  (pathRows || []).forEach((row) => {
    const key = [row.recommendation_id, row.source_workspace, row.destination_workspace, row.path_version, row.release_marker].join('|');
    if (!grouped.has(key)) {
      grouped.set(key, {
        recommendation_id: row.recommendation_id, source_workspace: row.source_workspace, destination_workspace: row.destination_workspace,
        path_version: row.path_version, release_marker: row.release_marker, handoff_required: Boolean(Number(row.handoff_required)),
        restore_required: Boolean(Number(row.restore_required)), eligible: 0, shown: 0, selected: 0, handoff_created: 0,
        destination_ready: 0, payload_restored: 0, meaningful_start: 0, destination_outcome: 0, by_device: []
      });
    }
    const item = grouped.get(key);
    ['eligible','shown','selected','handoff_created','destination_ready','payload_restored','meaningful_start','destination_outcome'].forEach((field) => { item[field] += n(row, field); });
    item.by_device.push({
      device_class: row.device_class, shown: n(row, 'shown'), selected: n(row, 'selected'), destination_ready: n(row, 'destination_ready'), meaningful_start: n(row, 'meaningful_start')
    });
  });

  const lossSummary = new Map();
  function addLoss(stage, parent, child, losses) {
    const loss = compatibleDifference(parent, child);
    if (loss === null) return;
    losses.push({ stage, loss });
    lossSummary.set(stage, (lossSummary.get(stage) || 0) + loss);
  }

  const paths = Array.from(grouped.values()).map((item) => {
    const readyDenominator = item.handoff_required ? item.handoff_created : item.selected;
    const startDenominator = item.restore_required ? item.payload_restored : item.destination_ready;
    const losses = [];
    addLoss('eligible → shown', item.eligible, item.shown, losses);
    addLoss('shown → selected', item.shown, item.selected, losses);
    if (item.handoff_required) addLoss('selected → handoff', item.selected, item.handoff_created, losses);
    addLoss('handoff/navigation → ready', readyDenominator, item.destination_ready, losses);
    if (item.restore_required) addLoss('ready → restored', item.destination_ready, item.payload_restored, losses);
    addLoss('restored/ready → meaningful start', startDenominator, item.meaningful_start, losses);
    if (item.destination_outcome > 0) addLoss('meaningful start → outcome', item.meaningful_start, item.destination_outcome, losses);
    losses.sort((a, b) => b.loss - a.loss);
    item.conversion = {
      shown_rate: boundedRate(item.shown, item.eligible),
      selected_rate: boundedRate(item.selected, item.shown),
      handoff_created_rate: item.handoff_required ? boundedRate(item.handoff_created, item.selected) : null,
      destination_ready_rate: boundedRate(item.destination_ready, readyDenominator),
      payload_restored_rate: item.restore_required ? boundedRate(item.payload_restored, item.destination_ready) : null,
      meaningful_start_rate: boundedRate(item.meaningful_start, startDenominator),
      destination_outcome_rate: item.destination_outcome > 0 ? boundedRate(item.destination_outcome, item.meaningful_start) : null
    };
    item.dominant_loss = losses[0] || null;
    return item;
  }).sort((a, b) => b.shown - a.shown || b.selected - a.selected);

  const loss_summary = Array.from(lossSummary.entries()).map(([stage, loss]) => ({ stage, loss })).sort((a, b) => b.loss - a.loss);
  return { ready: paths.length > 0, paths, loss_summary, dominant_loss: loss_summary[0] || null };
}

function growthRequestSection(growthRows) {
  const families = new Map();
  const suppression = new Map();
  (growthRows || []).forEach((row) => {
    const family = row.request_family;
    if (!families.has(family)) families.set(family, { request_family: family, eligible: 0, shown: 0, opened: 0, completed: 0, dismissed: 0, suppressed_due_to_arbitration: 0 });
    const item = families.get(family);
    ['eligible', 'shown', 'opened', 'completed', 'dismissed', 'suppressed_due_to_arbitration'].forEach((field) => { item[field] += n(row, field); });
    const suppressed = n(row, 'suppressed_due_to_arbitration');
    if (suppressed > 0) {
      const key = [family, row.suppression_winner, row.suppression_reason].join('|');
      if (!suppression.has(key)) suppression.set(key, { suppressed_family: family, winner: row.suppression_winner, reason: row.suppression_reason, count: 0 });
      suppression.get(key).count += suppressed;
    }
  });
  return {
    ready: families.size > 0,
    release_marker: 'wu-plat-002h-s2-2026-09-06-v1',
    families: Array.from(families.values()).sort((a, b) => b.shown - a.shown || b.eligible - a.eligible),
    suppression: Array.from(suppression.values()).sort((a, b) => b.count - a.count)
  };
}

function continuationSection(current) {
  const shown = n(current, 'continuation_shown');
  const selected = n(current, 'handoffs');
  const stored = n(current, 'continuation_stored');
  const destinationReady = n(current, 'continuation_destination_ready');
  const payloadRestored = n(current, 'continuation_payload_restored');
  const meaningfulStart = n(current, 'continuation_destination_meaningful_start');
  return {
    ready: shown > 0 || selected > 0,
    // Legacy and v2 currently emit different optional step subsets. Until
    // Slice 1 gives every path a comparable identity, only shown→selected is
    // safe as a bounded conversion. Downstream values remain useful raw counts.
    path_version: 'mixed_legacy_v2_pre_slice1',
    rate_status: 'raw_counts_only_after_selection',
    funnel: {
      shown,
      selected,
      stored,
      destination_ready: destinationReady,
      payload_restored: payloadRestored,
      meaningful_start: meaningfulStart
    },
    conversion: {
      selected_rate: boundedRate(selected, shown),
      stored_rate: null,
      destination_ready_rate: null,
      payload_restored_rate: null,
      meaningful_start_rate: null
    },
    metric_definitions: {
      selected_rate: { numerator: 'selected', denominator: 'shown', semantics: 'bounded_state_coverage' },
      downstream: { semantics: 'mixed_path_raw_counts', reason: 'legacy_v2_optional_steps_not_yet_comparable' }
    }
  };
}

async function shareLoopForWindow(db, bounds) {
  const [hasMetrics, hasArtifacts] = await Promise.all([
    tableExists(db, 'share_hourly_metrics'),
    tableExists(db, 'share_artifacts')
  ]);
  if (!hasMetrics && !hasArtifacts) return { ready: false };

  const metrics = hasMetrics ? await shareSummaryForWindow(db, bounds.currentStart, bounds.currentEnd) : {};
  let artifacts = {};
  let parentCohort = {};
  let sourceRows = [];
  if (hasArtifacts) {
    [artifacts, parentCohort, sourceRows] = await Promise.all([
      db.prepare(`
        SELECT COUNT(*) AS published_links,
               SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active_links,
               SUM(CASE WHEN status = 'deleted' THEN 1 ELSE 0 END) AS deleted_links,
               SUM(CASE WHEN status = 'blocked' THEN 1 ELSE 0 END) AS blocked_links
        FROM share_artifacts
        WHERE created_at >= ?1 AND created_at < ?2
      `).bind(bounds.currentStart, bounds.currentEnd).first(),
      db.prepare(`
        SELECT COUNT(*) AS eligible_parents,
               SUM(CASE WHEN EXISTS (
                 SELECT 1 FROM share_artifacts child
                 WHERE child.origin_share_id = parent.id
                   AND child.created_at >= ?1 AND child.created_at < ?2
               ) THEN 1 ELSE 0 END) AS activated_parents,
               SUM((
                 SELECT COUNT(*) FROM share_artifacts child
                 WHERE child.origin_share_id = parent.id
                   AND child.created_at >= ?1 AND child.created_at < ?2
               )) AS child_share_artifacts
        FROM share_artifacts parent
        WHERE parent.created_at >= ?1 AND parent.created_at < ?2
      `).bind(bounds.currentStart, bounds.currentEnd).first(),
      db.prepare(`
        SELECT source_tool, COUNT(*) AS published_links
        FROM share_artifacts
        WHERE created_at >= ?1 AND created_at < ?2
        GROUP BY source_tool
        ORDER BY published_links DESC
      `).bind(bounds.currentStart, bounds.currentEnd).all().then(rows)
    ]);
  }

  const attempts = n(metrics, 'publish_started');
  const completed = n(metrics, 'publish_completed');
  const pageViews = n(metrics, 'page_views');
  const ctaClicks = n(metrics, 'cta_clicks');
  const referredStarts = n(metrics, 'referred_creation_starts');
  const referredMeaningfulStarts = n(metrics, 'referred_meaningful_starts');
  const republishes = n(metrics, 'republish_completed');
  const destinationReady = n(metrics, 'destination_ready');
  const referralRecognized = n(metrics, 'referral_recognized');
  const publishedLinks = n(artifacts, 'published_links');
  const eligibleParents = n(parentCohort, 'eligible_parents');
  const activatedParents = n(parentCohort, 'activated_parents');
  const childShares = n(parentCohort, 'child_share_artifacts');

  return {
    ready: true,
    publish_attempts: attempts,
    publish_completed_events: completed,
    publish_failures: n(metrics, 'publish_failed'),
    publish_success_rate: ratio(completed, attempts),
    published_links: publishedLinks,
    active_links: n(artifacts, 'active_links'),
    public_page_views: pageViews,
    views_per_published_link: ratio(pageViews, publishedLinks),
    link_share_actions: n(metrics, 'link_share_actions'),
    cta_clicks: ctaClicks,
    cta_rate: ratio(ctaClicks, pageViews),
    destination_ready: destinationReady,
    destination_ready_rate: ratio(destinationReady, ctaClicks),
    referral_recognized: referralRecognized,
    referred_creation_starts: referredStarts,
    referred_creation_rate: ratio(referredStarts, referralRecognized || ctaClicks),
    referred_meaningful_starts: referredMeaningfulStarts,
    referred_meaningful_start_rate: ratio(referredMeaningfulStarts, referredStarts),
    republish_completed: republishes,
    republish_rate: ratio(republishes, referredMeaningfulStarts || referredStarts),
    eligible_parent_shares: eligibleParents,
    activated_parent_shares: activatedParents,
    parent_activation_rate: ratio(activatedParents, eligibleParents),
    child_share_artifacts: childShares,
    reproduction_ratio: ratio(childShares, eligibleParents),
    deletions: n(metrics, 'deletions'),
    reports: n(metrics, 'reports'),
    report_rate_per_1000_views: pageViews ? n(metrics, 'reports') * 1000 / pageViews : 0,
    blocked_artifacts: n(artifacts, 'blocked_links'),
    latest_event_at: metrics.latest_event_at || null,
    devices: [
      { device_class: 'desktop', views: n(metrics, 'device_desktop') },
      { device_class: 'mobile', views: n(metrics, 'device_mobile') },
      { device_class: 'tablet', views: n(metrics, 'device_tablet') }
    ].filter((item) => item.views > 0),
    by_source_tool: sourceRows
  };
}

function wordRow(row) {
  const typed = n(row, 'words_typed');
  const voice = n(row, 'words_voice');
  const pasted = n(row, 'words_pasted');
  return { typed, voice, pasted, total: typed + voice + pasted };
}

// Urdu words people added (typed, spoken or pasted), counted in the browser and
// stored only as hourly totals. Never the writing itself.
async function wordsForWindow(db, bounds) {
  if (!(await tableExists(db, 'word_hourly_counts'))) return { ready: false };
  const sums = 'SUM(words_typed) AS words_typed, SUM(words_voice) AS words_voice, SUM(words_pasted) AS words_pasted';
  const [current, previous, daily, tools, devices] = await Promise.all([
    db.prepare(`SELECT ${sums}, MAX(latest_event_at) AS latest_event_at FROM word_hourly_counts WHERE bucket_hour >= ?1 AND bucket_hour < ?2`).bind(bounds.currentStart, bounds.currentEnd).first(),
    db.prepare(`SELECT ${sums} FROM word_hourly_counts WHERE bucket_hour >= ?1 AND bucket_hour < ?2`).bind(bounds.previousStart, bounds.previousEnd).first(),
    db.prepare(`SELECT substr(bucket_hour, 1, 10) AS day, ${sums} FROM word_hourly_counts WHERE bucket_hour >= ?1 AND bucket_hour < ?2 GROUP BY substr(bucket_hour, 1, 10) ORDER BY day ASC`).bind(bounds.currentStart, bounds.currentEnd).all(),
    db.prepare(`SELECT tool, ${sums} FROM word_hourly_counts WHERE bucket_hour >= ?1 AND bucket_hour < ?2 GROUP BY tool`).bind(bounds.currentStart, bounds.currentEnd).all(),
    db.prepare(`SELECT device_class, ${sums} FROM word_hourly_counts WHERE bucket_hour >= ?1 AND bucket_hour < ?2 GROUP BY device_class`).bind(bounds.currentStart, bounds.currentEnd).all()
  ]);
  const byTotal = (a, b) => b.total - a.total;
  return {
    ready: true,
    current: wordRow(current || {}),
    previous: wordRow(previous || {}),
    latest_event_at: (current && current.latest_event_at) || null,
    daily: rows(daily).map((row) => ({ day: row.day, ...wordRow(row) })),
    tools: rows(tools).map((row) => ({ tool: row.tool, ...wordRow(row) })).filter((row) => row.total > 0).sort(byTotal),
    devices: rows(devices).map((row) => ({ device_class: row.device_class, ...wordRow(row) })).filter((row) => row.total > 0).sort(byTotal)
  };
}

export async function onRequestGet(context) {
  const { request, env } = context;
  if (!allowedHost(request, env)) return json({ error: 'not_found' }, 404);
  if (!env.METRICS_DB) return json({ error: 'metrics_db_unavailable' }, 503);

  const url = new URL(request.url);
  const requestedDays = Number(url.searchParams.get('days') || 7);
  const days = ALLOWED_DAYS.has(requestedDays) ? requestedDays : 7;
  const db = env.METRICS_DB;

  if (!(await tableExists(db, 'product_hourly_metrics'))) {
    return json({
      ready: false,
      days,
      generated_at: new Date().toISOString(),
      message: 'Product rollups are not initialized yet. The first valid /api/events request after deployment will initialize them.'
    });
  }

  const bounds = windowBounds(days);
  const localeReady = await tableExists(db, 'product_hourly_locale_metrics');
  const localePromise = localeReady ? db.prepare(`
      SELECT locale, SUM(visits) AS sessions, SUM(engaged_visits) AS engaged_sessions,
             SUM(copies) AS copies, SUM(exports) AS exports
      FROM product_hourly_locale_metrics
      WHERE tool = 'all' AND bucket_hour >= ?1 AND bucket_hour < ?2
      GROUP BY locale
      ORDER BY sessions DESC
    `).bind(bounds.currentStart, bounds.currentEnd).all() : Promise.resolve({ results: [] });
  const continuationPathsReady = await tableExists(db, 'continuation_hourly_paths');
  const continuationPathsPromise = continuationPathsReady ? db.prepare(`
      SELECT recommendation_id, source_workspace, destination_workspace, path_version, release_marker, device_class,
             MAX(handoff_required) AS handoff_required, MAX(restore_required) AS restore_required,
             SUM(eligible) AS eligible, SUM(shown) AS shown, SUM(selected) AS selected, SUM(handoff_created) AS handoff_created,
             SUM(destination_ready) AS destination_ready, SUM(payload_restored) AS payload_restored,
             SUM(meaningful_start) AS meaningful_start, SUM(destination_outcome) AS destination_outcome
      FROM continuation_hourly_paths
      WHERE bucket_hour >= ?1 AND bucket_hour < ?2
      GROUP BY recommendation_id, source_workspace, destination_workspace, path_version, release_marker, device_class
    `).bind(bounds.currentStart, bounds.currentEnd).all() : Promise.resolve({ results: [] });
  const growthRequestsReady = await tableExists(db, 'growth_hourly_requests');
  const growthRequestsPromise = growthRequestsReady ? db.prepare(`
      SELECT request_family, growth_workspace, writer_state, account_state, release_marker, suppression_winner, suppression_reason,
             SUM(eligible) AS eligible, SUM(shown) AS shown, SUM(opened) AS opened, SUM(completed) AS completed, SUM(dismissed) AS dismissed,
             SUM(suppressed_due_to_arbitration) AS suppressed_due_to_arbitration
      FROM growth_hourly_requests
      WHERE bucket_hour >= ?1 AND bucket_hour < ?2
      GROUP BY request_family, growth_workspace, writer_state, account_state, release_marker, suppression_winner, suppression_reason
    `).bind(bounds.currentStart, bounds.currentEnd).all() : Promise.resolve({ results: [] });
  const deviceFunnelReady = await tableExists(db, 'product_hourly_device_metrics');
  const deviceFunnelPromise = deviceFunnelReady ? db.prepare(`
      SELECT device_class, tool,
             SUM(writer_arrived) AS writer_arrived,
             SUM(writer_viewed) AS writer_viewed,
             SUM(writer_focused) AS writer_focused,
             SUM(writer_first_input) AS writer_first_input,
             SUM(writer_first_urdu_success) AS writer_first_urdu_success,
             SUM(writer_outcome_first) AS writer_outcome_first
      FROM product_hourly_device_metrics
      WHERE tool <> 'all' AND bucket_hour >= ?1 AND bucket_hour < ?2
      GROUP BY device_class, tool
      HAVING SUM(writer_viewed) > 0 OR SUM(writer_arrived) > 0
    `).bind(bounds.currentStart, bounds.currentEnd).all() : Promise.resolve({ results: [] });
  const [current, previous, handoffResult, toolResult, dailyResult, shareLoop, localeResult, deviceFunnelResult, continuationPathResult, growthRequestResult, words] = await Promise.all([
    summaryForWindow(db, bounds.currentStart, bounds.currentEnd),
    summaryForWindow(db, bounds.previousStart, bounds.previousEnd),
    db.prepare(`
      SELECT target_route, SUM(events) AS events
      FROM product_hourly_handoffs
      WHERE tool = 'all' AND bucket_hour >= ?1 AND bucket_hour < ?2
      GROUP BY target_route
      ORDER BY events DESC
      LIMIT 12
    `).bind(bounds.currentStart, bounds.currentEnd).all(),
    db.prepare(`
      SELECT tool,
             SUM(visits) AS sessions,
             SUM(engaged_visits) AS engaged_sessions,
             SUM(copies) AS copies,
             SUM(exports) AS exports,
             SUM(canvas_interactions) AS canvas_interactions,
             SUM(template_uses) AS template_uses,
             SUM(background_image_uses) AS background_image_uses,
             SUM(summary_count) AS summary_count,
             SUM(input_voice) AS input_voice,
             SUM(device_mobile) AS device_mobile,
             SUM(device_tablet) AS device_tablet,
             SUM(device_desktop) AS device_desktop,
             SUM(voice_exposed) AS voice_exposed,
             SUM(voice_selected) AS voice_selected,
             SUM(voice_started) AS voice_started,
             SUM(voice_final) AS voice_final,
             SUM(voice_switch_continued) AS voice_switch_continued,
             SUM(writer_arrived) AS writer_arrived,
             SUM(writer_viewed) AS writer_viewed,
             SUM(writer_focused) AS writer_focused,
             SUM(writer_first_input) AS writer_first_input,
             SUM(writer_first_urdu_success) AS writer_first_urdu_success,
             SUM(writer_outcome_first) AS writer_outcome_first,
             SUM(card_studio_export_step_reached) AS card_studio_export_step_reached,
             SUM(card_studio_export_attempted) AS card_studio_export_attempted,
             SUM(card_studio_export_quick) AS card_studio_export_quick,
             SUM(card_studio_export_advanced) AS card_studio_export_advanced
      FROM product_hourly_metrics
      WHERE tool <> 'all' AND bucket_hour >= ?1 AND bucket_hour < ?2
      GROUP BY tool
      HAVING SUM(visits) > 0 OR SUM(engaged_visits) > 0 OR SUM(copies) > 0 OR SUM(exports) > 0 OR SUM(voice_exposed) > 0 OR SUM(writer_viewed) > 0
      ORDER BY sessions DESC, engaged_sessions DESC
    `).bind(bounds.currentStart, bounds.currentEnd).all(),
    db.prepare(`
      SELECT substr(bucket_hour, 1, 10) AS day,
             SUM(visits) AS sessions,
             SUM(engaged_visits) AS engaged_sessions,
             SUM(copies) AS copies,
             SUM(exports) AS exports
      FROM product_hourly_metrics
      WHERE tool = 'all' AND bucket_hour >= ?1 AND bucket_hour < ?2
      GROUP BY substr(bucket_hour, 1, 10)
      ORDER BY day ASC
    `).bind(bounds.currentStart, bounds.currentEnd).all(),
    shareLoopForWindow(db, bounds),
    localePromise,
    deviceFunnelPromise,
    continuationPathsPromise,
    growthRequestsPromise,
    wordsForWindow(db, bounds)
  ]);

  const sessions = n(current, 'visits');
  const engagedSessions = n(current, 'engaged_visits');
  const pngTotal = n(current, 'export_png') + n(current, 'export_png_transparent');

  return json({
    ready: true,
    storage: 'hourly_rollups',
    metrics_version: METRICS_SEMANTICS_VERSION,
    days,
    generated_at: new Date().toISOString(),
    current: {
      sessions,
      engaged_sessions: engagedSessions,
      engagement_rate: boundedRate(engagedSessions, sessions),
      copies: n(current, 'copies'),
      exports: n(current, 'exports'),
      prints: n(current, 'prints'),
      shares: n(current, 'shares'),
      handoffs: n(current, 'handoffs'),
      batch_transliterations: n(current, 'batch_transliterations'),
      canvas_interactions: n(current, 'canvas_interactions'),
      template_uses: n(current, 'template_uses'),
      background_image_uses: n(current, 'background_image_uses'),
      latest_event_at: current.latest_event_at || null,
      exports_by_format: {
        pdf: n(current, 'export_pdf'),
        png: pngTotal,
        png_transparent: n(current, 'export_png_transparent'),
        jpeg: n(current, 'export_jpeg'),
        doc: n(current, 'export_doc'),
        txt: n(current, 'export_txt'),
        svg: n(current, 'export_svg')
      }
    },
    previous: {
      sessions: n(previous, 'visits'),
      engaged_sessions: n(previous, 'engaged_visits'),
      copies: n(previous, 'copies'),
      exports: n(previous, 'exports'),
      prints: n(previous, 'prints'),
      shares: n(previous, 'shares'),
      handoffs: n(previous, 'handoffs'),
      canvas_interactions: n(previous, 'canvas_interactions'),
      template_uses: n(previous, 'template_uses'),
      background_image_uses: n(previous, 'background_image_uses')
    },
    exports: exportRows(current),
    length_distribution: distribution([
      { bucket: '0', summaries: n(current, 'length_0') },
      { bucket: '1-20', summaries: n(current, 'length_1_20') },
      { bucket: '21-50', summaries: n(current, 'length_21_50') },
      { bucket: '51-100', summaries: n(current, 'length_51_100') },
      { bucket: '101-250', summaries: n(current, 'length_101_250') },
      { bucket: '251-500', summaries: n(current, 'length_251_500') },
      { bucket: '501-1000', summaries: n(current, 'length_501_1000') },
      { bucket: '1001-2500', summaries: n(current, 'length_1001_2500') },
      { bucket: '2500+', summaries: n(current, 'length_2500_plus') }
    ]),
    active_time_distribution: distribution([
      { bucket: '0-10s', summaries: n(current, 'active_0_10') },
      { bucket: '11-30s', summaries: n(current, 'active_11_30') },
      { bucket: '31-60s', summaries: n(current, 'active_31_60') },
      { bucket: '61-180s', summaries: n(current, 'active_61_180') },
      { bucket: '181-600s', summaries: n(current, 'active_181_600') },
      { bucket: '600s+', summaries: n(current, 'active_600_plus') }
    ]),
    input_modes: distribution([
      { input_mode: 'roman', summaries: n(current, 'input_roman') },
      { input_mode: 'direct', summaries: n(current, 'input_direct') },
      { input_mode: 'unknown', summaries: n(current, 'input_unknown') }
    ]),
    devices: [
      { device_class: 'desktop', sessions: n(current, 'device_desktop') },
      { device_class: 'mobile', sessions: n(current, 'device_mobile') },
      { device_class: 'tablet', sessions: n(current, 'device_tablet') }
    ].filter((item) => item.sessions > 0),
    handoffs: rows(handoffResult),
    tools: rows(toolResult),
    daily: rows(dailyResult),
    locale_breakdown: rows(localeResult),
    share_loop: shareLoop,
    voice: voiceSection(current, rows(toolResult)),
    activation: activationSection(current, rows(toolResult), rows(deviceFunnelResult)),
    card_studio_funnel: cardStudioSection(rows(toolResult)),
    continuation: continuationSection(current),
    continuation_paths: continuationPathSection(rows(continuationPathResult)),
    growth_requests: growthRequestSection(rows(growthRequestResult)),
    words
  });
}

export async function onRequest(context) {
  if (context.request.method !== 'GET') {
    return new Response('Method Not Allowed', { status: 405, headers: { allow: 'GET' } });
  }
  return onRequestGet(context);
}
