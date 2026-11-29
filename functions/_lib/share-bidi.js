// Bidi-safe HTML for Urdu text with Latin phrases or numbers (WU-UXR-002, CARD-UX-003 on the shared page).
// Each Latin or number run is wrapped in <bdi dir="ltr"> so "Happy Friday!" keeps its "!" at the end and a phone
// number keeps its order inside right-to-left text. The visible text is unchanged, so copying it is too.
// The run pattern matches js/card-studio-core.js (isolateBidiRuns), which draws the same text on the card.
const BIDI_RUN = /[A-Za-z][A-Za-z0-9 .,'’@#&_\-\/:]*[A-Za-z0-9][!?.,:;)]*|[A-Za-z][!?.,:;)]*|[0-9۰-۹][0-9۰-۹\-\/.:+, ]*[0-9۰-۹]|[0-9۰-۹]/g;

function escape(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function bidiHtml(text) {
  const value = String(text == null ? '' : text);
  // Pure Latin or pure Urdu needs no isolation.
  if (!/[A-Za-z0-9۰-۹]/.test(value) || !/[؀-ۿ]/.test(value)) return escape(value);
  let html = '';
  let last = 0;
  value.replace(BIDI_RUN, (run, offset) => {
    html += escape(value.slice(last, offset)) + '<bdi dir="ltr">' + escape(run) + '</bdi>';
    last = offset + run.length;
    return run;
  });
  return html + escape(value.slice(last));
}
