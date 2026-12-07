(function () {
  'use strict';

  var telemetry = window.WriteUrduShareTelemetry;
  var Registry = window.WriteUrduWorkspaceRegistry;
  var Handoff = window.WriteUrduWorkspaceHandoff;
  var REFERRAL_KEY = 'writeUrdu.shareReferral.v1';
  var idMatch = String(window.location.pathname || '').match(/^\/s\/([A-Za-z0-9]{8,12})\/?$/);
  var shareId = idMatch ? idMatch[1] : null;

  function q(selector) { return document.querySelector(selector); }
  function track(name, detail) { if (telemetry && telemetry.track) telemetry.track(name, detail || {}); }
  function trackOnce(key, name, detail) { if (telemetry && telemetry.trackOnce) telemetry.trackOnce(key, name, detail || {}); }
  function status(message, error) {
    var node = q('[data-share-status]');
    if (!node) return;
    node.textContent = message || '';
    node.classList.toggle('is-error', Boolean(error));
  }

  function publicText() {
    var node = q('[data-share-public-text]');
    return node ? String(node.textContent || '').trim() : '';
  }

  function publicUrl() {
    return window.location.origin + window.location.pathname;
  }

  function setReferral(action) {
    if (!shareId) return;
    try {
      sessionStorage.setItem(REFERRAL_KEY, JSON.stringify({
        id: shareId,
        action: action,
        expiresAt: Date.now() + 24 * 60 * 60 * 1000
      }));
    } catch (error) {}
  }

  function routeFor(targetWorkspace) {
    if (Handoff && typeof Handoff.destination === 'function') return Handoff.destination(targetWorkspace);
    var target = Registry && Registry.get ? Registry.get(targetWorkspace) : null;
    return target && target.routes && target.routes[0] || null;
  }

  function transfer(targetWorkspace, actionId, text, referralAction) {
    var route = routeFor(targetWorkspace);
    if (!route || !Handoff || typeof Handoff.transfer !== 'function') {
      status('This browser could not prepare the next step. The shared page is unchanged.', true);
      return false;
    }
    var result = Handoff.transfer({
      sourceWorkspace: 'public-share',
      sourceRoute: window.location.pathname,
      targetWorkspace: targetWorkspace,
      targetRoute: route,
      actionId: actionId,
      intent: referralAction || null,
      kind: 'plain-text',
      payload: { text: String(text || '') },
      context: {}
    });
    if (!result || !result.ok) {
      status('This browser could not move this item safely. You can still copy the text or link manually.', true);
      return false;
    }
    if (referralAction) setReferral(referralAction);
    track('share_page_cta_clicked', { target_route: route, action_id: actionId });
    track('tool_handoff', { target_route: route, action_id: actionId });
    window.location.href = result.route || route;
    return true;
  }

  async function transferRemix(button) {
    var route = routeFor('card-studio');
    if (!shareId || !route || !Handoff || typeof Handoff.transfer !== 'function') {
      status('This design cannot be prepared in this browser right now.', true);
      return false;
    }
    if (button) {
      button.disabled = true;
      button.setAttribute('aria-busy', 'true');
    }
    status('Preparing this editable design…');
    try {
      var response = await fetch('/api/shares/' + encodeURIComponent(shareId), { credentials: 'same-origin' });
      var result = await response.json().catch(function () { return {}; });
      var share = result && result.share;
      if (!response.ok || !result.ok || !share || share.remix_mode !== 'design' || !share.remix_payload || share.remix_payload.version !== 1 || !share.remix_payload.project) throw new Error('remix_unavailable');
      var handoff = Handoff.transfer({
        sourceWorkspace: 'public-share',
        sourceRoute: window.location.pathname,
        targetWorkspace: 'card-studio',
        targetRoute: route,
        actionId: 'share-to-card',
        intent: 'remix_design',
        kind: 'visual-project-seed',
        payload: {
          remixVersion: 1,
          project: share.remix_payload.project
        },
        context: {
          publicShareRemix: true,
          pathVersion: 'public-share-remix-v1',
          releaseMarker: 'wu-cards-s7b-2026-09-18-v1',
          handoffRequired: true,
          restoreRequired: true
        }
      });
      if (!handoff || !handoff.ok) throw new Error('handoff_failed');
      setReferral('remix_design');
      track('share_page_cta_clicked', { target_route: route, action_id: 'share-to-card' });
      track('tool_handoff', { target_route: route, action_id: 'share-to-card' });
      window.location.href = handoff.route || route;
      return true;
    } catch (error) {
      status('This exact design is no longer available to edit. You can still start a fresh card or reuse its words.', true);
      if (button) {
        button.disabled = false;
        button.removeAttribute('aria-busy');
      }
      return false;
    }
  }

  async function copyValue(value, successMessage) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(value);
      else {
        var field = document.createElement('textarea');
        field.value = value;
        field.setAttribute('readonly', '');
        field.style.position = 'fixed';
        field.style.opacity = '0';
        document.body.appendChild(field);
        field.select();
        document.execCommand('copy');
        field.remove();
      }
      status(successMessage);
      track('share_clicked', { success: true });
      return true;
    } catch (error) {
      status('Could not copy this right now. Please try again.', true);
      return false;
    }
  }

  async function copyLink() {
    return copyValue(publicUrl(), 'Link copied.');
  }

  async function copyText() {
    var text = publicText();
    if (!text) {
      status('There is no Urdu text available to copy.', true);
      return false;
    }
    return copyValue(text, 'Urdu text copied.');
  }

  // Without a share sheet, offer WhatsApp, Facebook and Copy link (WU-UXR-002 Slice H, CARD-UX-014).
  // Plain links built by the shared helper; no third-party script loads on this page.
  function shareMenu(button) {
    var existing = q('[data-share-menu]');
    if (existing) return existing;
    var core = window.WriteUrduSharePublishCore;
    if (!core || typeof core.socialLinks !== 'function') return null;
    var links = core.socialLinks(publicUrl());
    var menu = document.createElement('div');
    menu.className = 'share-menu';
    menu.id = 'share-menu';
    menu.setAttribute('data-share-menu', '');
    menu.setAttribute('role', 'group');
    menu.setAttribute('aria-label', 'Send this card');
    menu.hidden = true;
    [['whatsapp', 'WhatsApp', links.whatsapp], ['facebook', 'Facebook', links.facebook]].forEach(function (item) {
      var link = document.createElement('a');
      link.className = 'share-menu-item share-menu-' + item[0];
      link.setAttribute('data-share-menu-' + item[0], '');
      link.href = item[2];
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = item[1];
      link.addEventListener('click', function () { track('share_clicked', { success: true }); closeMenu(); });
      menu.appendChild(link);
    });
    var copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'share-menu-item';
    copy.setAttribute('data-share-menu-copy', '');
    copy.textContent = 'Copy link';
    copy.addEventListener('click', function () { copyLink(); closeMenu(); });
    menu.appendChild(copy);
    var host = button.closest('.share-media-actions') || button.parentNode;
    host.insertAdjacentElement('afterend', menu);
    button.setAttribute('aria-controls', menu.id);
    document.addEventListener('keydown', function (event) { if (event.key === 'Escape' && !menu.hidden) { closeMenu(); button.focus(); } });
    document.addEventListener('click', function (event) { if (!menu.hidden && !menu.contains(event.target) && !button.contains(event.target)) closeMenu(); });
    return menu;
  }

  function closeMenu() {
    var menu = q('[data-share-menu]');
    var button = q('[data-share-native]');
    if (menu) menu.hidden = true;
    if (button) button.setAttribute('aria-expanded', 'false');
  }

  async function shareLink(event) {
    if (!navigator.share) {
      var button = event && event.currentTarget || q('[data-share-native]');
      var menu = button && shareMenu(button);
      if (!menu) { await copyLink(); return; }
      menu.hidden = !menu.hidden;
      button.setAttribute('aria-expanded', menu.hidden ? 'false' : 'true');
      if (!menu.hidden) track('share_clicked');
      return;
    }
    track('share_clicked');
    try {
      await navigator.share({
        title: document.title || 'Urdu writing shared on Write Urdu',
        text: publicText().slice(0, 180) || 'Open this Urdu writing on Write Urdu.',
        url: publicUrl()
      });
      track('share_completed', { success: true });
    } catch (error) {
      if (error && error.name === 'AbortError') return;
      status('Sharing is not available here. You can copy the link instead.', true);
    }
  }

  function downloadStarted() {
    status('PNG download started. You can create your own card below.');
    track('share_clicked', { success: true });
  }

  async function reportShare() {
    if (!shareId) return;
    var select = q('[data-share-report-reason]');
    var button = q('[data-share-report]');
    var reason = select ? select.value : '';
    if (!reason) {
      status('Choose a reason before reporting.', true);
      return;
    }
    if (button) button.disabled = true;
    try {
      var response = await fetch('/api/shares/' + encodeURIComponent(shareId) + '/report', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ reason: reason })
      });
      if (!response.ok) throw new Error('report_failed');
      status('Report received. Thank you.');
      track('share_reported', { success: true });
      if (select) select.disabled = true;
    } catch (error) {
      status('The report could not be sent right now. Please try again.', true);
      if (button) button.disabled = false;
    }
  }

  function bind() {
    trackOnce('share-page-view', 'share_page_viewed');

    var create = q('[data-share-create]');
    if (create) create.addEventListener('click', function (event) {
      event.preventDefault();
      transfer('urdu-cards', 'share-to-urdu-cards-create-own', '', 'create_own');
    });

    var useText = q('[data-share-use-text]');
    if (useText) useText.addEventListener('click', function (event) {
      event.preventDefault();
      transfer('urdu-cards', 'share-to-urdu-cards-use-public-text', publicText(), 'use_public_text');
    });

    var edit = q('[data-share-edit]');
    if (edit) edit.addEventListener('click', function (event) {
      event.preventDefault();
      transferRemix(edit);
    });

    var copy = q('[data-share-copy]');
    if (copy) copy.addEventListener('click', copyLink);
    // Print a scannable code for this card (posters, notices, invitations).
    if (copy && window.WriteUrduShareLinkQr) {
      window.WriteUrduShareLinkQr.attach(copy, publicUrl(), {
        buttonClass: 'share-button quiet',
        filename: 'write-urdu-card-qr.png',
        onDownload: function () { track('share_clicked', { success: true }); }
      });
    }

    var copyUrdu = q('[data-share-copy-text]');
    if (copyUrdu) copyUrdu.addEventListener('click', copyText);

    var share = q('[data-share-native]');
    if (share) share.addEventListener('click', shareLink);

    var download = q('[data-share-download]');
    if (download) download.addEventListener('click', downloadStarted);

    var report = q('[data-share-report]');
    if (report) report.addEventListener('click', reportShare);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
}());
