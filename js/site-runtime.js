(function () {
    'use strict';

    var toastTimer;

    function getToastRegion() {
        var region = document.getElementById('appNotifications');
        if (region) return region;
        region = document.createElement('div');
        region.id = 'appNotifications';
        region.className = 'app-notifications';
        region.setAttribute('role', 'status');
        region.setAttribute('aria-live', 'polite');
        region.setAttribute('aria-atomic', 'true');
        document.body.appendChild(region);
        return region;
    }

    function notify(message, type) {
        var region = getToastRegion();
        region.textContent = message;
        region.className = 'app-notifications is-visible ' + (type ? 'is-' + type : '');
        window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(function () {
            region.classList.remove('is-visible');
        }, 4500);
    }

    function showDependencyError() {
        if (document.getElementById('dependencyAlert')) return;
        var editor = document.getElementById('transliterateTextarea') || document.getElementById('basic-example') || document.getElementById('write');
        if (!editor) return;
        var spinner = document.getElementById('spinner');
        if (spinner) spinner.style.display = 'none';
        var alert = document.createElement('div');
        alert.id = 'dependencyAlert';
        alert.className = 'dependency-alert';
        alert.setAttribute('role', 'alert');
        alert.innerHTML = '<strong>Urdu transliteration could not be loaded.</strong>' +
            '<span> Check your internet connection, then try again.</span>' +
            '<button type="button">Retry</button>';
        alert.querySelector('button').addEventListener('click', function () {
            window.location.reload();
        });
        editor.parentNode.insertBefore(alert, editor);
    }

    function transliterationAvailable() {
        return typeof window.google !== 'undefined' &&
            google.elements && google.elements.transliteration &&
            typeof google.elements.transliteration.TransliterationControl === 'function';
    }

    function transliterationRequired() {
        return Boolean(document.querySelector('script[src$="google_jsapi.js"]'));
    }

    function copyText(button) {
        var selector = button.getAttribute('data-copy-target') || button.getAttribute('data-clipboard-target');
        var target = selector ? document.querySelector(selector) : null;
        if (!target) {
            notify('Nothing is available to copy.', 'error');
            return;
        }
        var text = typeof target.value === 'string' ? target.value : target.innerText;
        // Some browsers (in-app webviews, denied permissions) reject the async
        // Clipboard API. Fall back to the selection copy before giving up.
        function selectionCopy() {
            target.focus();
            if (target.select) target.select();
            try {
                return document.execCommand('copy') ? Promise.resolve() : Promise.reject();
            } catch (error) {
                return Promise.reject(error);
            }
        }
        var copyPromise;
        if (navigator.clipboard && window.isSecureContext) {
            copyPromise = navigator.clipboard.writeText(text).catch(selectionCopy);
        } else {
            copyPromise = selectionCopy();
        }
        copyPromise.then(function () {
            notify('Urdu text copied to the clipboard.', 'success');
            document.dispatchEvent(new CustomEvent('write-urdu:copy-completed', { detail: { target: selector } }));
        }).catch(function () {
            var touch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
            notify(touch
                ? 'Copy failed. Press and hold the text, then tap Copy.'
                : 'Copy failed. Select the text and press Ctrl+C.', 'error');
        });
    }

    function safeFilename(value, fallback) {
        var name = String(value || '').trim().replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ');
        return name || fallback || 'write-urdu';
    }

    var pdfDependencyPromise = null;
    var canvasDependencyPromise = null;

    function hasCanvasDependency() {
        return typeof window.html2canvas === 'function';
    }

    function loadCanvasScript(url) {
        return new Promise(function (resolve, reject) {
            var script = document.createElement('script');
            script.src = url;
            script.async = true;
            script.onload = function () {
                if (hasCanvasDependency()) resolve(window.html2canvas);
                else reject(new Error('The image export library loaded without its html2canvas API.'));
            };
            script.onerror = function () { reject(new Error('The image export library could not be loaded.')); };
            document.head.appendChild(script);
        });
    }

    function ensureCanvasDependency() {
        if (hasCanvasDependency()) return Promise.resolve(window.html2canvas);
        if (canvasDependencyPromise) return canvasDependencyPromise;

        var sources = [
            'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',
            'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js'
        ];
        function trySource(index) {
            if (index >= sources.length) return Promise.reject(new Error('Image export dependency is unavailable.'));
            return loadCanvasScript(sources[index]).catch(function () { return trySource(index + 1); });
        }
        canvasDependencyPromise = trySource(0).catch(function (error) {
            canvasDependencyPromise = null;
            throw error;
        });
        return canvasDependencyPromise;
    }

    function hasPdfDependency() {
        return Boolean(window.jspdf && typeof window.jspdf.jsPDF === 'function');
    }

    function loadPdfScript(url) {
        return new Promise(function (resolve, reject) {
            var script = document.createElement('script');
            script.src = url;
            script.async = true;
            script.onload = function () {
                if (hasPdfDependency()) resolve(window.jspdf.jsPDF);
                else reject(new Error('The PDF library loaded without its jsPDF API.'));
            };
            script.onerror = function () { reject(new Error('The PDF library could not be loaded.')); };
            document.head.appendChild(script);
        });
    }

    function ensurePdfDependency() {
        if (hasPdfDependency()) return Promise.resolve(window.jspdf.jsPDF);
        if (pdfDependencyPromise) return pdfDependencyPromise;

        // Load the PDF renderer only when the user actually chooses PDF
        // export. A second CDN remains a fallback for blocked or failed loads.
        // jsdelivr first: cdnjs's jspdf asset is blocked by Chrome's Opaque
        // Response Blocking (ERR_BLOCKED_BY_ORB) in production, so it only
        // works as a last-resort fallback, not a reliable primary source.
        var sources = [
            'https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js',
            'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.2/jspdf.umd.min.js'
        ];
        function trySource(index) {
            if (index >= sources.length) return Promise.reject(new Error('PDF export dependency is unavailable.'));
            return loadPdfScript(sources[index]).catch(function () { return trySource(index + 1); });
        }
        pdfDependencyPromise = trySource(0).catch(function (error) {
            pdfDependencyPromise = null;
            throw error;
        });
        return pdfDependencyPromise;
    }

    function exportBackground(source) {
        var color = window.getComputedStyle(source).backgroundColor;
        return !color || color === 'rgba(0, 0, 0, 0)' || color === 'transparent' ? '#ffffff' : color;
    }

    function createExportSurface(source, options) {
        var richText = options && options.richText;
        var sourceStyle = window.getComputedStyle(source);
        var surface = document.createElement('article');
        var content = document.createElement('div');
        var credit = document.createElement('div');
        var sourceWidth = Math.round(source.getBoundingClientRect().width || 800);

        surface.className = 'wu-export-surface';
        surface.setAttribute('aria-hidden', 'true');
        Object.assign(surface.style, {
            position: 'fixed',
            left: '-12000px',
            top: '0',
            width: Math.max(640, Math.min(960, sourceWidth)) + 'px',
            padding: '64px 58px 34px',
            boxSizing: 'border-box',
            color: richText ? '#16251e' : (sourceStyle.color || '#16251e'),
            background: richText ? '#ffffff' : exportBackground(source),
            fontFamily: sourceStyle.fontFamily || '"Noto Nastaliq Urdu", serif',
            fontSize: Math.max(22, parseFloat(sourceStyle.fontSize) || 26) + 'px',
            lineHeight: sourceStyle.lineHeight === 'normal' ? '2.2' : sourceStyle.lineHeight,
            textAlign: 'right',
            overflow: 'visible',
            zIndex: '-1'
        });

        content.dir = 'rtl';
        content.lang = 'ur';
        Object.assign(content.style, {
            minHeight: '160px',
            whiteSpace: richText ? 'normal' : 'pre-wrap',
            overflowWrap: 'anywhere'
        });
        if (richText) content.innerHTML = source.innerHTML;
        else content.textContent = source.value || source.textContent || '';

        surface.appendChild(content);
        if (!options.skipCredit) {
            credit.className = 'wu-export-credit';
            var creditMark = document.createElement('span');
            var creditLogo = document.createElement('img');
            var creditLabel = document.createElement('span');
            creditMark.className = 'wu-export-credit-mark';
            creditLogo.alt = '';
            creditLogo.setAttribute('aria-hidden', 'true');
            creditLogo.width = 22;
            creditLogo.height = 22;
            creditLabel.textContent = 'Generated with Write Urdu · Write-Urdu.com';
            creditMark.appendChild(creditLogo);
            creditMark.appendChild(creditLabel);
            credit.appendChild(creditMark);
            try {
                creditLogo.src = new URL('/image/logo10.png', document.baseURI).href;
            } catch (error) {
                creditLogo.src = '/image/logo10.png';
            }
            Object.assign(credit.style, {
                position: 'static',
                width: '100%',
                margin: '28px 0 0',
                padding: '10px 0 0',
                borderTop: '1px solid rgba(23, 114, 69, .18)',
                color: '#6b7d73',
                background: 'transparent',
                fontFamily: 'Arial, sans-serif',
                fontSize: '10px',
                lineHeight: '1.3',
                textAlign: 'left',
                direction: 'ltr'
            });
            Object.assign(creditMark.style, {
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                minHeight: '22px'
            });
            Object.assign(creditLogo.style, {
                display: 'block',
                width: '22px',
                height: '22px',
                objectFit: 'contain',
                borderRadius: '5px',
                opacity: '.92'
            });
            Object.assign(creditLabel.style, {
                letterSpacing: '.01em',
                whiteSpace: 'nowrap'
            });
            surface.appendChild(credit);
        }
        document.body.appendChild(surface);
        return surface;
    }

    function waitForExportImages(surface) {
        var images = Array.prototype.slice.call(surface.querySelectorAll('img'));
        return Promise.all(images.map(function (image) {
            if (image.complete) return Promise.resolve();
            return new Promise(function (resolve) {
                var settled = false;
                function finish() {
                    if (settled) return;
                    settled = true;
                    image.removeEventListener('load', finish);
                    image.removeEventListener('error', finish);
                    resolve();
                }
                image.addEventListener('load', finish, { once: true });
                image.addEventListener('error', finish, { once: true });
                window.setTimeout(finish, 2000);
            });
        }));
    }

    async function renderCanvas(source, options) {
        if (!source) throw new Error('Export source is unavailable.');
        await ensureCanvasDependency();
        var surface = createExportSurface(source, options || {});
        try {
            await waitForExportImages(surface);
            if (document.fonts && document.fonts.ready) await document.fonts.ready;
            await new Promise(function (resolve) {
                window.requestAnimationFrame(function () { window.requestAnimationFrame(resolve); });
            });
            return await window.html2canvas(surface, {
                backgroundColor: options && options.richText ? '#ffffff' : exportBackground(source),
                scale: 2,
                useCORS: true,
                logging: false,
                scrollX: 0,
                scrollY: 0,
                width: surface.scrollWidth,
                height: surface.scrollHeight,
                windowWidth: surface.scrollWidth,
                windowHeight: surface.scrollHeight
            });
        } finally {
            surface.remove();
        }
    }

    function downloadData(uri, filename) {
        var link = document.createElement('a');
        link.download = filename;
        link.href = uri;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        link.remove();
    }

    function withBusyButton(button, task) {
        if (!button || button.disabled) return Promise.resolve(false);
        var original = button.innerHTML;
        button.disabled = true;
        button.setAttribute('aria-busy', 'true');
        button.classList.add('is-exporting');
        button.innerHTML = '<span aria-hidden="true">…</span> Working…';
        return Promise.resolve().then(task).finally(function () {
            button.disabled = false;
            button.removeAttribute('aria-busy');
            button.classList.remove('is-exporting');
            button.innerHTML = original;
        });
    }

    function previewCanvas(canvas, title) {
        var existing = document.querySelector('[data-export-preview]');
        if (existing) existing.remove();
        var overlay = document.createElement('div');
        overlay.className = 'wu-export-preview';
        overlay.setAttribute('data-export-preview', '');
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.setAttribute('aria-label', title || 'Export preview');
        overlay.innerHTML = '<div class="wu-export-preview-card"><div class="wu-export-preview-heading"><strong>' +
            (title || 'Export preview') + '</strong><button type="button" data-preview-close aria-label="Close">×</button></div>' +
            '<div class="wu-export-preview-body"><img alt="Urdu export preview"></div></div>';
        overlay.querySelector('img').src = canvas.toDataURL('image/png');
        function close() { overlay.remove(); }
        overlay.addEventListener('click', function (event) { if (event.target === overlay || event.target.closest('[data-preview-close]')) close(); });
        document.body.appendChild(overlay);
        overlay.querySelector('[data-preview-close]').focus();
    }

    function buildDocxBlob(source, richText) {
        var docx = window.WriteUrduDocx;
        if (!docx || typeof docx.buildBlob !== 'function') return null;
        try {
            return docx.buildBlob(richText ? source : String(source.value || source.textContent || ''));
        } catch (error) {
            return null;
        }
    }

    function downloadWord(source, filename, richText) {
        var docxBlob = buildDocxBlob(source, richText);
        if (docxBlob) {
            var docxUrl = URL.createObjectURL(docxBlob);
            downloadData(docxUrl, safeFilename(filename, 'write-urdu') + '.docx');
            window.setTimeout(function () { URL.revokeObjectURL(docxUrl); }, 1000);
            return;
        }
        // Fallback when the .docx builder is unavailable: HTML that Word opens.
        var body = richText ? source.innerHTML : String(source.value || source.textContent || '')
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\r?\n/g, '<br>');
        var html = '<!doctype html><html lang="ur" dir="rtl"><head><meta charset="utf-8">' +
            '<title>Write Urdu document</title><style>@page{margin:24mm}body{direction:rtl;text-align:right;' +
            'font-family:"Noto Nastaliq Urdu","Noto Naskh Arabic",serif;font-size:18pt;line-height:2.1;' +
            'color:#16251e}footer{direction:ltr;text-align:left;margin-top:24pt;padding-top:8pt;border-top:1px solid #d1e1d7;' +
            'font:8pt Arial,sans-serif;color:#6b7d73}</style></head><body>' + body +
            '<footer>Generated with Write Urdu · Write-Urdu.com</footer></body></html>';
        var blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        downloadData(url, safeFilename(filename, 'write-urdu') + '.doc');
        window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }

    var creditLogoDataUrlPromise = null;

    function getCreditLogoDataUrl() {
        if (creditLogoDataUrlPromise) return creditLogoDataUrlPromise;
        var src;
        try {
            src = new URL('/image/logo10.png', document.baseURI).href;
        } catch (error) {
            src = '/image/logo10.png';
        }
        creditLogoDataUrlPromise = new Promise(function (resolve) {
            var image = new Image();
            image.crossOrigin = 'anonymous';
            image.onload = function () {
                try {
                    var size = 64;
                    var logoCanvas = document.createElement('canvas');
                    logoCanvas.width = size;
                    logoCanvas.height = size;
                    logoCanvas.getContext('2d').drawImage(image, 0, 0, size, size);
                    resolve(logoCanvas.toDataURL('image/png'));
                } catch (error) {
                    resolve(null);
                }
            };
            image.onerror = function () { resolve(null); };
            image.src = src;
        });
        return creditLogoDataUrlPromise;
    }

    function drawPdfFooter(doc, logoDataUrl, pageWidth, pageHeight, margin) {
        var baseline = pageHeight - margin + 2.5;
        doc.setDrawColor(203, 224, 212);
        doc.setLineWidth(0.2);
        doc.line(margin, baseline - 4.5, pageWidth - margin, baseline - 4.5);
        var textX = margin;
        if (logoDataUrl) {
            doc.addImage(logoDataUrl, 'PNG', margin, baseline - 3.6, 3.6, 3.6);
            textX = margin + 5;
        }
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(107, 125, 115);
        doc.text('Generated with Write Urdu · Write-Urdu.com', textX, baseline);
    }

    function createPdf(canvas, filename, jsPDF) {
        var doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
        var pageWidth = doc.internal.pageSize.getWidth();
        var pageHeight = doc.internal.pageSize.getHeight();
        var margin = 10;
        var footerSpace = 9;
        var imageWidth = pageWidth - margin * 2;
        var scale = imageWidth / canvas.width;
        var sliceHeight = Math.floor((pageHeight - margin * 2 - footerSpace) / scale);
        var offset = 0;
        var page = 0;

        return getCreditLogoDataUrl().then(function (logoDataUrl) {
            while (offset < canvas.height) {
                var currentHeight = Math.min(sliceHeight, canvas.height - offset);
                var pageCanvas = document.createElement('canvas');
                pageCanvas.width = canvas.width;
                pageCanvas.height = currentHeight;
                pageCanvas.getContext('2d').drawImage(canvas, 0, offset, canvas.width, currentHeight, 0, 0, canvas.width, currentHeight);
                if (page > 0) doc.addPage();
                doc.addImage(pageCanvas.toDataURL('image/jpeg', 0.82), 'JPEG', margin, margin, imageWidth, currentHeight * scale);
                drawPdfFooter(doc, logoDataUrl, pageWidth, pageHeight, margin);
                offset += currentHeight;
                page += 1;
            }
            doc.save(safeFilename(filename, 'write-urdu') + '.pdf');
        });
    }

    function downloadPdf(canvas, filename) {
        if (!hasPdfDependency()) {
            return ensurePdfDependency().then(function (jsPDF) {
                return createPdf(canvas, filename, jsPDF);
            });
        }
        return createPdf(canvas, filename, window.jspdf.jsPDF);
    }

    function downloadSvg(canvas, filename) {
        var width = canvas.width;
        var height = canvas.height;
        var dataUrl = canvas.toDataURL('image/png');
        var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height +
            '" viewBox="0 0 ' + width + ' ' + height + '">' +
            '<image width="' + width + '" height="' + height + '" href="' + dataUrl + '"/></svg>';
        var blob = new Blob([svg], { type: 'image/svg+xml' });
        var url = URL.createObjectURL(blob);
        downloadData(url, safeFilename(filename, 'write-urdu') + '.svg');
        window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }

    function printCanvas(printWindow, canvas) {
        var dataUrl = canvas.toDataURL('image/png');
        printWindow.document.open();
        printWindow.document.write('<!doctype html><html><head><title>Write Urdu document</title>' +
            '<style>@page{margin:12mm}html,body{margin:0;padding:0}img{display:block;width:100%;height:auto}</style>' +
            '</head><body><img id="printImage" alt="Urdu document" src="' + dataUrl + '"></body></html>');
        printWindow.document.close();
        var image = printWindow.document.getElementById('printImage');
        image.onload = function () {
            printWindow.focus();
            printWindow.print();
        };
        if (image.complete) image.onload();
    }

    // Print-quality route: real text in a hidden frame, laid out by the browser's
    // own engine (correct Nastaliq shaping, embedded fonts, selectable text).
    // "Save as PDF" in the print dialog turns it into the best-quality PDF.
    function printDocument(source, options) {
        options = options || {};
        if (!source) return Promise.reject(new Error('Export source is unavailable.'));
        var richText = Boolean(options.richText);
        var body = richText ? source.innerHTML : String(source.value || source.textContent || '')
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\r?\n/g, '<br>');
        var fontLinks = Array.prototype.map.call(document.querySelectorAll('link[rel~="stylesheet"][href*="fonts.googleapis.com"]'), function (link) {
            return '<link rel="stylesheet" href="' + link.href.replace(/"/g, '&quot;') + '">';
        }).join('');
        var title = String(options.title || 'Write Urdu document').replace(/[<>&"]/g, '');
        var frame = document.createElement('iframe');
        frame.setAttribute('aria-hidden', 'true');
        frame.setAttribute('data-wu-print-frame', '');
        frame.style.cssText = 'position:fixed;left:-12000px;top:0;width:794px;height:1123px;border:0;visibility:hidden';
        document.body.appendChild(frame);
        var frameDoc = frame.contentDocument;
        frameDoc.open();
        frameDoc.write('<!doctype html><html lang="ur" dir="rtl"><head><meta charset="utf-8"><title>' + title + '</title>' + fontLinks +
            '<style>@page{size:A4;margin:18mm}html,body{margin:0;padding:0;background:#fff}' +
            'body{direction:rtl;text-align:right;font-family:"Noto Nastaliq Urdu","Noto Naskh Arabic",serif;font-size:18pt;line-height:2.2;color:#16251e}' +
            '.wu-print-body{white-space:' + (richText ? 'normal' : 'pre-wrap') + ';overflow-wrap:anywhere}' +
            'table{border-collapse:collapse;width:100%}td,th{border:1px solid #cbe0d4;padding:4pt 6pt}img{max-width:100%}' +
            'footer{direction:ltr;text-align:left;margin-top:24pt;padding-top:8pt;border-top:1px solid #d1e1d7;font:8pt Arial,sans-serif;color:#6b7d73}' +
            '</style></head><body><div class="wu-print-body">' + body + '</div>' +
            (options.skipCredit ? '' : '<footer>Generated with Write Urdu \u00b7 Write-Urdu.com</footer>') + '</body></html>');
        frameDoc.close();
        function cleanup() { window.setTimeout(function () { frame.remove(); }, 1000); }
        var fontsReady = frameDoc.fonts && frameDoc.fonts.ready ? frameDoc.fonts.ready : Promise.resolve();
        var timeout = new Promise(function (resolve) { window.setTimeout(resolve, 4000); });
        return Promise.race([fontsReady, timeout]).then(function () {
            return new Promise(function (resolve) { window.requestAnimationFrame(function () { window.requestAnimationFrame(resolve); }); });
        }).then(function () {
            frame.contentWindow.focus();
            frame.contentWindow.addEventListener('afterprint', cleanup);
            frame.contentWindow.print();
            window.setTimeout(cleanup, 60000);
        }).catch(function (error) { frame.remove(); throw error; });
    }

    function removeInjectedExportButtons() {
        var buttons = document.querySelectorAll('#exportImage');
        for (var i = 1; i < buttons.length; i++) buttons[i].remove();
        var bodyButton = document.querySelector('body > #exportImage');
        if (bodyButton) bodyButton.remove();
    }

    function enhancePage() {
        document.documentElement.lang = document.documentElement.lang || 'en';
        document.querySelectorAll('a[target="_blank"]').forEach(function (link) {
            link.rel = 'noopener noreferrer';
        });
        document.querySelectorAll('[data-copy-target], [data-clipboard-target]').forEach(function (button) {
            button.removeAttribute('data-clipboard-action');
            button.addEventListener('click', function (event) {
                event.preventDefault();
                copyText(button);
            });
        });
        document.querySelectorAll('details.action-menu').forEach(function (menu) {
            menu.addEventListener('toggle', function () {
                if (!menu.open) return;
                document.querySelectorAll('details.action-menu[open]').forEach(function (other) {
                    if (other !== menu) other.open = false;
                });
            });
            menu.querySelectorAll('.action-menu-panel button').forEach(function (button) {
                button.addEventListener('click', function () { menu.open = false; });
            });
        });
        document.addEventListener('click', function (event) {
            document.querySelectorAll('details.action-menu[open]').forEach(function (menu) {
                if (!menu.contains(event.target)) menu.open = false;
            });
        });
        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape') {
                document.querySelectorAll('details.action-menu[open]').forEach(function (menu) { menu.open = false; });
            }
        });
        removeInjectedExportButtons();
        new MutationObserver(removeInjectedExportButtons).observe(document.body, { childList: true });

        window.setTimeout(function () {
            if (transliterationRequired() && (!window.writeUrduTransliterationReady || !transliterationAvailable())) showDependencyError();
        }, 6500);

        window.addEventListener('offline', function () {
            if (transliterationRequired()) notify('You are offline. Urdu transliteration may be unavailable.', 'error');
        });
        window.addEventListener('online', function () {
            notify('Connection restored.', 'success');
        });
    }

    window.WriteUrduUI = { notify: notify, showDependencyError: showDependencyError };
    window.WriteUrduExport = {
        renderCanvas: renderCanvas,
        downloadData: downloadData,
        withBusyButton: withBusyButton,
        previewCanvas: previewCanvas,
        downloadWord: downloadWord,
        downloadPdf: downloadPdf,
        downloadSvg: downloadSvg,
        printCanvas: printCanvas,
        printDocument: printDocument,
        safeFilename: safeFilename
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', enhancePage);
    else enhancePage();
}());
