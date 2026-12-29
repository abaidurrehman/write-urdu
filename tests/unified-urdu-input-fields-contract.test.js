const assert = require('assert');
const fs = require('fs');
const read = file => fs.readFileSync(file, 'utf8');

const cards = read('js/urdu-cards.js');
assert.match(cards, /data-input-mode-targets', '#urdu-cards-personalizer-text'/, 'The card personalizer must mount the shared input-mode control');
assert.match(read('js/card-gallery-transliteration.js'), /urdu-cards-personalizer-text/, 'The shared Google control must register the personalizer field');

const bill = read('urdu-bill-generator.html');
assert.match(bill, /data-input-mode-storage="bill"/, 'The bill generator must expose the shared input-mode toggle');
assert.match(bill, /js\/bill-generator-urdu-input\.js/, 'The bill generator must load the field adapter');
assert.ok(!/TransliterationControl/.test(read('js/bill-generator.js')), 'bill-generator.js must not contain transliteration code');
assert.match(read('js/bill-generator-urdu-input.js'), /data-item-field="description"/, 'The adapter must cover item descriptions');
assert.match(read('js/bill-generator-urdu-input.js'), /data-field="notes"\],\[data-preference="closingMessage"\]/, 'The bill note and closing message must convert English letters too');
assert.match(bill, /data-input-mode-targets='[^']*\[data-field="notes"\],\[data-preference="closingMessage"\]'/, 'The bill switch must cover the note and closing message');

assert.match(read('js/bill-generator-urdu-input.js'), /field\.dispatchEvent\(new Event\('input', \{ bubbles: true \}\)\)/, 'The bill preview must follow Google\'s silent word swaps');

// Card credit follows the card text switch on Card Studio, WhatsApp Status and Instagram.
assert.match(read('js/card-studio.js'), /makeTransliteratable\(\['cardText', 'cardCanvasEditor', 'cardAttribution'\]\)/, 'Card Studio must convert the credit field');
['urdu-card-studio.html', 'urdu/urdu-card-studio.html', 'js/social-direct-instagram.js', 'js/social-direct-workspace.js'].forEach(file => {
    assert.match(read(file), /data-input-mode-targets="#cardText,#cardCanvasEditor,#cardAttribution"/, file + ' switch must cover the credit field');
});

// Single-box tools mount the shared switch through js/urdu-field-input.js.
[['tools/urdu-text-to-speech.html', '#ttsText'], ['urdu-writing-templates.html', '[data-writing-template-editor]'], ['urdu/urdu-writing-templates.html', '[data-writing-template-editor]'], ['tools/urdu-voice-typing.html', '#voiceTranscript'], ['urdu/tools/urdu-voice-typing.html', '#voiceTranscript'], ['urdu-ocr.html', '#ocrResult']].forEach(([file, target]) => {
    const html = read(file);
    assert.ok(html.includes('data-input-mode-targets="' + target + '"'), file + ' must offer the shared input switch for ' + target);
    assert.match(html, /<script src="\/?google_jsapi\.js"><\/script>\s*<script src="\/?js\/input-mode\.js" defer><\/script>\s*<script src="\/?js\/urdu-field-input\.js" defer><\/script>/, file + ' must load the Google loader, the switch and the field adapter');
});
['js/urdu-text-to-speech.js', 'js/writing-templates-runtime.js', 'js/urdu-voice-typing.js', 'js/urdu-ocr.js'].forEach(file => {
    assert.ok(!/TransliterationControl/.test(read(file)), file + ' must not contain transliteration code');
});
console.log('unified Urdu input fields contract passed');
