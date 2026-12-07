(function (root) {
    'use strict';

    // "Show QR code" for a public Write Urdu link: print it on a notice,
    // poster or card so people can scan to open the Urdu writing. The QR
    // library loads only when asked, the code is drawn on this device, and
    // telemetry never includes the link.
    var LIBRARY = '/js/vendor/qrcode.js';
    var COPY = {
        en: {
            show: 'Show QR code',
            hide: 'Hide QR code',
            caption: 'Print or show this code. Scanning it opens this Urdu writing.',
            download: 'Download QR (PNG)',
            loading: 'Preparing QR code…',
            error: 'The QR code could not be created. Copy the link instead.'
        },
        ur: {
            show: 'QR کوڈ دکھائیں',
            hide: 'QR کوڈ چھپائیں',
            caption: 'یہ کوڈ پرنٹ کریں یا دکھائیں۔ اسے اسکین کرنے سے یہ اردو تحریر کھل جاتی ہے۔',
            download: 'QR ڈاؤن لوڈ کریں (PNG)',
            loading: 'QR کوڈ تیار ہو رہا ہے…',
            error: 'QR کوڈ نہیں بن سکا۔ اس کے بجائے لنک کاپی کریں۔'
        }
    };
    var libraryPromise = null;

    function locale(doc) {
        var lang = doc && doc.documentElement && doc.documentElement.lang;
        return /^ur/.test(String(lang || '')) ? 'ur' : 'en';
    }

    function ensureLibrary(doc) {
        if (root.QRCode) return Promise.resolve(root.QRCode);
        if (!libraryPromise) {
            libraryPromise = new Promise(function (resolve, reject) {
                var script = doc.createElement('script');
                script.src = LIBRARY;
                script.onload = function () { root.QRCode ? resolve(root.QRCode) : reject(new Error('qr-library')); };
                script.onerror = function () { libraryPromise = null; reject(new Error('qr-library')); };
                doc.head.appendChild(script);
            });
        }
        return libraryPromise;
    }

    function track(tool) {
        var telemetry = root.WriteUrduTelemetry;
        if (telemetry && typeof telemetry.track === 'function') telemetry.track('share_clicked', { tool: tool, format: 'png', success: true });
    }

    function attach(anchor, url, options) {
        options = options || {};
        if (!anchor || !url || !anchor.ownerDocument) return null;
        var doc = anchor.ownerDocument;
        var row = anchor.parentElement;
        if (!row || row.querySelector('[data-wu-share-qr-toggle]')) return null;
        var copy = COPY[locale(doc)];

        var toggle = doc.createElement('button');
        toggle.type = 'button';
        toggle.className = options.buttonClass || 'wu-share-qr-toggle';
        toggle.setAttribute('data-wu-share-qr-toggle', '');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.textContent = copy.show;
        row.appendChild(toggle);

        var panel = doc.createElement('div');
        panel.className = 'wu-share-qr';
        panel.setAttribute('data-wu-share-qr', '');
        panel.hidden = true;
        var panelId = 'wu-share-qr-' + Math.random().toString(36).slice(2, 8);
        panel.id = panelId;
        toggle.setAttribute('aria-controls', panelId);
        var canvas = doc.createElement('canvas');
        canvas.className = 'wu-share-qr-code';
        canvas.setAttribute('role', 'img');
        canvas.setAttribute('aria-label', copy.show);
        var caption = doc.createElement('p');
        caption.className = 'wu-share-qr-caption';
        caption.textContent = copy.caption;
        var status = doc.createElement('p');
        status.className = 'wu-share-qr-status';
        status.setAttribute('role', 'status');
        status.setAttribute('aria-live', 'polite');
        var download = doc.createElement('button');
        download.type = 'button';
        download.className = options.buttonClass || 'wu-share-qr-download';
        download.setAttribute('data-wu-share-qr-download', '');
        download.textContent = copy.download;
        download.hidden = true;
        panel.appendChild(canvas);
        panel.appendChild(caption);
        panel.appendChild(download);
        panel.appendChild(status);
        row.parentNode.insertBefore(panel, row.nextSibling);

        var rendered = false;
        function render() {
            if (rendered) return Promise.resolve();
            status.textContent = copy.loading;
            return ensureLibrary(doc).then(function (QRCode) {
                return new Promise(function (resolve, reject) {
                    QRCode.toCanvas(canvas, url, { width: 480, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#111827', light: '#ffffff' } }, function (error) {
                        if (error) reject(error); else resolve();
                    });
                });
            }).then(function () {
                rendered = true;
                // The library sets an inline 480px size; let the stylesheet keep the
                // code within its container on phones (the bitmap stays 480px).
                canvas.style.removeProperty('width');
                canvas.style.removeProperty('height');
                canvas.setAttribute('data-wu-share-qr-url', url);
                status.textContent = '';
                download.hidden = false;
            }).catch(function () {
                status.textContent = copy.error;
            });
        }

        toggle.addEventListener('click', function () {
            var open = panel.hidden;
            panel.hidden = !open;
            toggle.setAttribute('aria-expanded', String(open));
            toggle.textContent = open ? copy.hide : copy.show;
            if (open) render();
        });

        download.addEventListener('click', function () {
            if (!rendered || typeof canvas.toBlob !== 'function') return;
            canvas.toBlob(function (blob) {
                if (!blob) { status.textContent = copy.error; return; }
                var href = URL.createObjectURL(blob);
                var link = doc.createElement('a');
                link.href = href;
                link.download = options.filename || 'write-urdu-link-qr.png';
                doc.body.appendChild(link);
                link.click();
                link.remove();
                root.setTimeout(function () { URL.revokeObjectURL(href); }, 500);
                if (typeof options.onDownload === 'function') options.onDownload();
                else track(options.tool || 'share');
            }, 'image/png');
        });

        return { toggle: toggle, panel: panel, render: render };
    }


    root.WriteUrduShareLinkQr = { attach: attach, ensureLibrary: ensureLibrary };
}(typeof window !== 'undefined' ? window : this));
