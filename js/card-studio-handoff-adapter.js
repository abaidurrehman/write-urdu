(function (root) {
    'use strict';

    var TARGET = 'card-studio';
    var VISUAL_SEED_SOURCES = { 'card-gallery': true, 'urdu-cards': true, 'home-featured-card': true };
    var PROJECT_CONTINUITY_SOURCES = { 'whatsapp-status': true, 'instagram-post': true };
    var LEGACY_KEY = 'writeUrdu.cardStudio.incoming';
    var consuming = false;

    function normalizePath() {
        if (root.WriteUrduLocaleRoute && typeof root.WriteUrduLocaleRoute.productPath === 'function') return root.WriteUrduLocaleRoute.productPath(root.location && root.location.pathname || '/');
        var path = String(root.location && root.location.pathname || '/').split('?')[0].split('#')[0] || '/';
        if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
        if (path.endsWith('.html')) path = path.slice(0, -5);
        return path || '/';
    }

    function asset(path) {
        return root.location && root.location.protocol === 'file:' ? path.replace(/^\//, '') : path;
    }

    function templateFromId(id) {
        var library = root.WriteUrduTemplateLibrary;
        if (!library || !Array.isArray(library.TEMPLATES) || !id) return null;
        return library.TEMPLATES.find(function (template) { return template.id === id; }) || null;
    }

    function applyTemplateRoute(template) {
        if (!template || !root.history || typeof root.history.replaceState !== 'function') return false;
        var url = new URL(root.location.href);
        url.searchParams.set('template', template.slug);
        root.history.replaceState(root.history.state, '', url.pathname + url.search + url.hash);
        return true;
    }

    function payloadText(envelope) {
        return envelope && envelope.payload && typeof envelope.payload.text === 'string' ? envelope.payload.text : '';
    }

    function continuityProject(envelope) {
        if (!envelope || !envelope.payload || envelope.payload.kind !== 'plain-text') return null;
        if (envelope.payload.continuityVersion !== 1 || !envelope.payload.project || typeof envelope.payload.project !== 'object') return null;
        if (!envelope.context || envelope.context.creationFormatContinuity !== true) return null;
        if (!envelope.source || !PROJECT_CONTINUITY_SOURCES[envelope.source.workspace]) return null;
        return envelope.payload.project;
    }

    function publicShareProject(envelope) {
        if (!envelope || !envelope.payload || envelope.payload.kind !== 'visual-project-seed') return null;
        if (!envelope.source || envelope.source.workspace !== 'public-share') return null;
        if (envelope.actionId !== 'share-to-card' || envelope.payload.remixVersion !== 1) return null;
        if (!envelope.context || envelope.context.publicShareRemix !== true) return null;
        var project = envelope.payload.project;
        if (!project || typeof project !== 'object' || !project.background) return null;
        var type = project.background.type;
        if (type !== 'solid' && type !== 'gradient' && type !== 'library') return null;
        if (type === 'library' && (typeof project.background.id !== 'string' || !project.background.id)) return null;
        return project;
    }

    // A designer background arrives by registry id (WU-UXR-002 Slice J, CARD-UX-016). Apply it through the
    // background library, wait for its image to load, then put back the card's own words, layout and overlay.
    function restoreLibraryBackground(app, restored, backgroundId) {
        var library = root.WriteUrduCardStudioBackgroundLibrary;
        return library.applyById(backgroundId).then(function (result) {
            if (!result || !result.ok) return result;
            return new Promise(function (resolve) {
                var started = Date.now();
                (function waitForImage() {
                    var current = app.getState();
                    if (current.background.type === 'image' && current.background.libraryId === backgroundId) {
                        var merged = JSON.parse(JSON.stringify(current));
                        merged.presetId = restored.presetId;
                        merged.text = JSON.parse(JSON.stringify(restored.text));
                        merged.attribution = JSON.parse(JSON.stringify(restored.attribution));
                        ['fit', 'positionX', 'positionY', 'overlayColor', 'overlayOpacity', 'blur'].forEach(function (key) {
                            if (restored.background[key] != null) merged.background[key] = restored.background[key];
                        });
                        app.replaceState(merged);
                        resolve(result);
                    } else if (Date.now() - started > 8000) {
                        resolve({ ok: false, reason: 'background-load-timeout', background: result.background });
                    } else root.setTimeout(waitForImage, 50);
                }());
            });
        });
    }

    function writeLegacyText(envelope) {
        var text = payloadText(envelope);
        if (!text.trim()) return true;
        try {
            root.sessionStorage.setItem(LEGACY_KEY, JSON.stringify({
                version: 1,
                text: text,
                source: envelope.source && envelope.source.workspace || 'workspace',
                createdAt: new Date(envelope.createdAt || Date.now()).toISOString()
            }));
            return true;
        } catch (error) {
            return false;
        }
    }

    // Never write a hand-off into a card that already holds the person's work: save it and start a new card
    // first (WU-UXR-002 Slice C, CARD-UX-002). Once per envelope, so a retried consume() cannot fork twice.
    var forkedEnvelopes = {};
    function forkIfNeeded(envelope) {
        var app = root.WriteUrduCardStudioApp;
        var key = envelope && (envelope.id || envelope.createdAt) || 'handoff';
        if (forkedEnvelopes[key] || !app || typeof app.hasUserWork !== 'function' || typeof app.forkProject !== 'function') return false;
        forkedEnvelopes[key] = true;
        if (!app.hasUserWork()) return false;
        app.forkProject({ source: 'handoff' });
        return true;
    }

    function applyToRunningApp(envelope, template) {
        var app = root.WriteUrduCardStudioApp;
        var core = root.WriteUrduCardStudio;
        var library = root.WriteUrduTemplateLibrary;
        if (!app || !core || typeof app.getState !== 'function') return false;

        var project = continuityProject(envelope) || publicShareProject(envelope);
        var text = payloadText(envelope);
        if (project && typeof app.replaceState === 'function') {
            var libraryId = project.background && project.background.type === 'library' ? project.background.id : null;
            var backgrounds = root.WriteUrduCardStudioBackgroundLibrary;
            // Wait for the background library; consume() runs again when it is ready.
            if (libraryId && (!backgrounds || typeof backgrounds.applyById !== 'function')) return false;
            var restored;
            try {
                // A library background normalises to a plain placeholder until its image is applied below.
                restored = core.normalizeCardProject(JSON.parse(JSON.stringify(project)));
                restored.socialMode = null;
                restored.name = restored.name || 'Urdu card';
            } catch (error) {
                return false;
            }
            forkIfNeeded(envelope);
            // Keep a private copy: the live state is changed by the background library before the restore finishes.
            var saved = JSON.parse(JSON.stringify(restored));
            app.replaceState(restored, { save: false });
            if (libraryId) {
                restoreLibraryBackground(app, saved, libraryId).then(function (result) {
                    if (root.document && root.document.documentElement) root.document.documentElement.setAttribute('data-wu-public-share-background', result && result.ok ? 'restored' : 'text-only');
                });
            }
        } else if (template && library && typeof library.applyToCardProject === 'function') {
            var next = library.applyToCardProject(
                core,
                core.createDefaultCardProject(text || ''),
                template,
                { useSampleText: !text.trim() }
            );
            forkIfNeeded(envelope);
            if (typeof app.replaceState === 'function') app.replaceState(next);
            else return false;
        } else if (text.trim() && typeof app.updateObjectText === 'function') {
            forkIfNeeded(envelope);
            app.updateObjectText('text', text);
        } else return false;

        if (typeof app.syncControls === 'function') app.syncControls();
        if (typeof app.requestRender === 'function') app.requestRender();
        if (typeof app.scheduleSave === 'function') app.scheduleSave();
        return true;
    }

    function applyGallerySeed(envelope) {
        var app = root.WriteUrduCardStudioApp;
        var library = root.WriteUrduCardStudioBackgroundLibrary;
        if (!app || typeof app.updateObjectText !== 'function' || !library || typeof library.applyById !== 'function') return null;
        var text = payloadText(envelope);
        forkIfNeeded(envelope);
        app.updateObjectText('text', text, { save: false });
        // Designer backgrounds are composed and previewed at 4:5; open them in the matching
        // Portrait preset so the square default does not crop their artwork.
        var presetSelect = root.document.getElementById('cardPreset');
        if (presetSelect && app.getState().presetId === 'square' && presetSelect.querySelector('option[value="portrait"]')) {
            presetSelect.value = 'portrait';
            presetSelect.dispatchEvent(new Event('change', { bubbles: true }));
        }
        return library.applyById(envelope.payload.backgroundId).then(function (result) {
            if (typeof app.syncControls === 'function') app.syncControls();
            if (typeof app.requestRender === 'function') app.requestRender();
            if (typeof app.scheduleSave === 'function') app.scheduleSave();
            return result;
        });
    }

    function galleryTelemetry(envelope, result) {
        if (envelope && envelope.source && envelope.source.workspace === 'home-featured-card') return;
        if (!root.WriteUrduTelemetry || typeof root.WriteUrduTelemetry.track !== 'function') return;
        var background = result && result.background;
        root.WriteUrduTelemetry.track('card_gallery_destination_ready', {
            background_id: background && background.id || null,
            gallery_category: background && background.category || null,
            gallery_text_bucket: envelope && envelope.context && envelope.context.textLengthBucket || null,
            success: Boolean(result && result.ok)
        });
    }

    function path(stage, handoff, envelope) {
        if (!envelope || !root.WriteUrduTelemetry || !root.WriteUrduTelemetry.trackContinuationPath) return;
        root.WriteUrduTelemetry.trackContinuationPath(stage, handoff.telemetryDetail(envelope));
    }

    function consume() {
        if (normalizePath() !== '/urdu-card-studio') return null;
        var handoff = root.WriteUrduWorkspaceHandoff;
        if (!handoff || typeof handoff.take !== 'function' || typeof handoff.peek !== 'function') return null;

        var preview = handoff.peek(TARGET);
        if (!preview || !preview.payload) return null;
        var kind = preview.payload.kind;
        var template = null;
        if (kind === 'template-seed') {
            template = templateFromId(preview.payload.templateId || preview.context && preview.context.templateId);
            if (!template) return null;
        } else if (kind === 'visual-project-seed') {
            if (!publicShareProject(preview) && (!preview.source || !VISUAL_SEED_SOURCES[preview.source.workspace] || typeof preview.payload.backgroundId !== 'string')) return null;
        } else if (kind !== 'plain-text') return null;

        var app = root.WriteUrduCardStudioApp;
        var core = root.WriteUrduCardStudio;
        if (!app || !core || typeof app.getState !== 'function') return null;
        if (kind === 'visual-project-seed' && !publicShareProject(preview)) {
            if (consuming) return null;
            var pending = applyGallerySeed(preview);
            if (!pending) return null;
            consuming = true;
            path('destination_ready', handoff, preview);
            return pending.then(function (result) {
                var envelope = handoff.take(TARGET);
                if (!envelope || !envelope.payload) return null;
                if (root.WriteUrduTelemetry && root.WriteUrduTelemetry.track) root.WriteUrduTelemetry.track('continuation_destination_ready', { target_route: '/urdu-card-studio' });
                if (root.WriteUrduTelemetry && root.WriteUrduTelemetry.track) root.WriteUrduTelemetry.track('continuation_payload_restored', { target_route: '/urdu-card-studio' });
                path('payload_restored', handoff, envelope);
                galleryTelemetry(envelope, result);
                if (typeof app.repeatForkNotice === 'function') app.repeatForkNotice();
                if (root.document && root.document.documentElement) {
                    root.document.documentElement.setAttribute('data-wu-card-seed-kind', kind);
                    root.document.documentElement.setAttribute('data-wu-card-seed-applied', result && result.ok ? 'live' : 'text-only');
                    if (result && result.reason) root.document.documentElement.setAttribute('data-wu-card-seed-fallback', result.reason);
                }
                return envelope;
            }).finally(function () { consuming = false; });
        }
        path('destination_ready', handoff, preview);
        if (template) applyTemplateRoute(template);
        if (!applyToRunningApp(preview, template)) return null;
        var backgrounds = root.WriteUrduCardStudioBackgroundLibrary;
        if (template && template.backgroundId && backgrounds && typeof backgrounds.applyById === 'function') backgrounds.applyById(template.backgroundId);

        var envelope = handoff.take(TARGET);
        if (!envelope || !envelope.payload) return null;
        if (root.WriteUrduTelemetry && root.WriteUrduTelemetry.track) root.WriteUrduTelemetry.track('continuation_destination_ready', { target_route: '/urdu-card-studio' });
        if (root.WriteUrduTelemetry && root.WriteUrduTelemetry.track) root.WriteUrduTelemetry.track('continuation_payload_restored', { target_route: '/urdu-card-studio' });
        path('payload_restored', handoff, envelope);

        if (root.document && root.document.documentElement) {
            root.document.documentElement.setAttribute('data-wu-card-seed-kind', kind);
            root.document.documentElement.setAttribute('data-wu-card-seed-applied', 'live');
            if (continuityProject(envelope)) root.document.documentElement.setAttribute('data-wu-create-continuity-restored', 'true');
            if (publicShareProject(envelope)) root.document.documentElement.setAttribute('data-wu-public-share-remix-restored', 'true');
        }
        if (typeof app.repeatForkNotice === 'function') app.repeatForkNotice();
        return envelope;
    }

    function loadContinuityShell() {
        if (root.WriteUrduCreateFormatContinuity || root.document.querySelector('script[data-create-format-continuity-script]')) return;
        var script = root.document.createElement('script');
        script.src = asset('/js/create-format-continuity.js');
        script.async = true;
        script.setAttribute('data-create-format-continuity-script', '');
        root.document.head.appendChild(script);
    }

    var consumed = consume();
    if (!consumed && normalizePath() === '/urdu-card-studio') {
        root.document.addEventListener('write-urdu:card-studio-ready', function () { consume(); }, { once: true });
        root.document.addEventListener('write-urdu:card-background-library-ready', function () { consume(); }, { once: true });
    }
    if (normalizePath() === '/urdu-card-studio') loadContinuityShell();

    root.WriteUrduCardStudioHandoffAdapter = {
        TARGET: TARGET,
        consume: consume,
        consumed: consumed,
        templateFromId: templateFromId,
        applyToRunningApp: applyToRunningApp,
        continuityProject: continuityProject,
        publicShareProject: publicShareProject,
        forkIfNeeded: forkIfNeeded
    };
}(window));
