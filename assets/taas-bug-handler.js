/*!
 * TAAS Bug Handler v1.0.0
 * - No backend, no dependencies, no network calls, no cookies.
 * - CSP-friendly: no inline <style>, no eval, no innerHTML (only textContent + CSSOM).
 * - Never stores what the visitor typed. Logs only error info, page, viewport, browser.
 *
 * INSTALL: first script in <head>, NOT deferred, so it catches early errors:
 *   <script src="/assets/taas-bug-handler.js"></script>
 *
 * OWNER VIEW: open  https://taasinteriorstylist.in/#bugs  on the device that had the problem.
 */
(function () {
  'use strict';
  if (window.TAASBug) return;

  var CFG = {
    phone: '917400162509',
    phoneDisplay: '+91 74001 62509',
    storageKey: 'taas_bug_log_v1',
    maxLog: 50,
    maxToasts: 2,
    spaces: ['Studio', '1BHK / 2BHK', 'Single room', 'Rental space', 'Café or commercial'],
    timelines: ['Start ASAP', 'Within 2 weeks', 'This month', 'Just exploring'],
    revealSelector: '[data-reveal],.reveal,.fade-in',
    revealWaitMs: 4000
  };

  var D = document, mem = [], toastCount = 0, toastEl = null, offlineEl = null, panelEl = null;

  function clean(s, n) {
    return String(s == null ? '' : s)
      .replace(/[\u0000-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, ' ')
      .replace(/\s+/g, ' ').trim().slice(0, n || 200);
  }
  function el(tag, css, props, kids) {
    var n = D.createElement(tag), k, i;
    if (css) for (k in css) n.style[k] = css[k];
    if (props) for (k in props) n[k] = props[k];
    if (kids) for (i = 0; i < kids.length; i++) n.appendChild(kids[i]);
    return n;
  }
  function code(str) {
    var h = 5381, i;
    for (i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    return 'TB-' + (h >>> 0).toString(36).toUpperCase();
  }
  function waUrl(text) { return 'https://wa.me/' + CFG.phone + '?text=' + encodeURIComponent(text); }
  function isMobile() { return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent); }

  function load() {
    try {
      var a = JSON.parse(localStorage.getItem(CFG.storageKey) || '[]');
      return Array.isArray(a) ? a : [];
    } catch (e) { return mem; }
  }
  function save(a) { mem = a; try { localStorage.setItem(CFG.storageKey, JSON.stringify(a)); } catch (e) {} }

  function record(type, msg, extra) {
    msg = clean(msg, 240);
    extra = extra || {};
    var id = code(type + '|' + msg + '|' + (extra.src || '')), log = load(), i, hit = null;
    for (i = 0; i < log.length; i++) if (log[i].id === id) { hit = log[i]; break; }
    if (hit) { hit.n = (hit.n || 1) + 1; hit.last = new Date().toISOString(); save(log); return { id: id, fresh: false }; }
    log.push({
      id: id, type: type, msg: msg, n: 1, first: new Date().toISOString(),
      page: location.pathname + location.hash, vp: innerWidth + 'x' + innerHeight,
      ua: clean(navigator.userAgent, 140), online: navigator.onLine, extra: extra
    });
    while (log.length > CFG.maxLog) log.shift();
    save(log);
    return { id: id, fresh: true };
  }

  var FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
  function btn(label, primary) {
    return {
      css: { font: '600 14px ' + FONT, padding: '10px 14px', borderRadius: '10px', cursor: 'pointer',
             border: primary ? '0' : '1px solid #c9c4ba', background: primary ? '#1a1a1a' : '#fff',
             color: primary ? '#fff' : '#1a1a1a', textDecoration: 'none', display: 'inline-block', margin: '4px 6px 0 0' },
      label: label
    };
  }
  function button(label, primary, onClick) {
    var b = btn(label, primary);
    var n = el('button', b.css, { type: 'button', textContent: label });
    n.addEventListener('click', onClick);
    return n;
  }
  function link(label, href, primary) {
    var b = btn(label, primary);
    return el('a', b.css, { href: href, target: '_blank', rel: 'noopener noreferrer', textContent: label });
  }

  function closePanel() { if (panelEl && panelEl.parentNode) panelEl.parentNode.removeChild(panelEl); panelEl = null; }
  function panel(title, nodes) {
    closePanel();
    var head = el('h2', { margin: '0 0 12px', font: '700 18px ' + FONT }, { textContent: title });
    var box = el('div', {
      background: '#fff', color: '#1a1a1a', borderRadius: '14px', padding: '20px', width: '100%', maxWidth: '460px',
      maxHeight: '85vh', overflow: 'auto', font: '15px/1.45 ' + FONT, boxShadow: '0 20px 60px rgba(0,0,0,.3)'
    }, null, [head].concat(nodes));
    var back = el('div', {
      position: 'fixed', top: '0', right: '0', bottom: '0', left: '0', zIndex: '2147483647',
      background: 'rgba(0,0,0,.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px'
    }, null, [box]);
    back.setAttribute('role', 'dialog');
    back.setAttribute('aria-modal', 'true');
    back.setAttribute('aria-label', title);
    back.addEventListener('click', function (e) { if (e.target === back) closePanel(); });
    D.body.appendChild(back);
    panelEl = back;
    var first = box.querySelector('button,a,textarea'); if (first) first.focus();
  }
  D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panelEl) closePanel(); });

  function copyText(text, ta, btnEl) {
    function ok() { btnEl.textContent = 'Copied ✓'; }
    function legacy() { try { ta.focus(); ta.select(); if (D.execCommand('copy')) ok(); } catch (e) {} }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, legacy);
    else legacy();
  }

  function reportText(id) {
    return 'Hi TAAS, I ran into a problem on your website.\n' +
      'Code: ' + id + '\nPage: ' + clean(location.href, 150) + '\n' +
      'Device: ' + clean(navigator.userAgent, 100) + '\nTime: ' + new Date().toLocaleString();
  }

  function toast(id) {
    if (!D.body) { D.addEventListener('DOMContentLoaded', function () { toast(id); }); return; }
    if (toastCount >= CFG.maxToasts || toastEl) return;
    toastCount++;
    var msg = el('div', { marginBottom: '6px' }, { textContent: 'Something on this page didn’t work as expected.' });
    var row = el('div', null, null, [
      button('Reload', false, function () { location.reload(); }),
      link('Tell us on WhatsApp', waUrl(reportText(id)), true),
      button('Dismiss', false, function () { if (toastEl && toastEl.parentNode) toastEl.parentNode.removeChild(toastEl); toastEl = null; })
    ]);
    toastEl = el('div', {
      position: 'fixed', left: '12px', right: '12px', bottom: '12px', maxWidth: '440px', margin: '0 auto',
      zIndex: '2147483646', background: '#fff', color: '#1a1a1a', border: '1px solid #e2ddd3', borderRadius: '14px',
      padding: '14px 16px calc(14px + env(safe-area-inset-bottom, 0px))', font: '14px/1.4 ' + FONT,
      boxShadow: '0 10px 40px rgba(0,0,0,.18)'
    }, null, [msg, row]);
    toastEl.setAttribute('role', 'status');
    toastEl.setAttribute('aria-live', 'polite');
    D.body.appendChild(toastEl);
  }

  function handle(type, msg, extra) {
    try {
      var r = record(type, msg, extra);
      if (r.fresh && (type === 'js' || type === 'promise' || type === 'lead')) toast(r.id);
      if (window.console && console.warn) console.warn('[TAASBug]', r.id, type, msg);
    } catch (e) {}
  }

  window.addEventListener('error', function (ev) {
    var t = ev.target;
    if (t && t !== window && t.tagName) return resourceError(t);
    var f = ev.filename || '';
    if (/^(chrome|moz|safari|ms-browser)-extension:/.test(f)) return;
    if (/ResizeObserver loop/i.test(ev.message || '')) return;
    handle('js', ev.message || 'Unknown error', {
      src: clean(f, 120), line: ev.lineno, col: ev.colno, stack: clean(ev.error && ev.error.stack, 500)
    });
  }, true);

  window.addEventListener('unhandledrejection', function (ev) {
    var r = ev.reason;
    handle('promise', (r && r.message) || r || 'Unhandled promise rejection', { stack: clean(r && r.stack, 500) });
  });

  D.addEventListener('securitypolicyviolation', function (e) {
    handle('csp', e.violatedDirective + ' blocked ' + clean(e.blockedURI, 100),
      { src: clean(e.sourceFile, 100), line: e.lineNumber });
  });

  function resourceError(el_) {
    var src = el_.currentSrc || el_.src || el_.href || '';
    if (!src) return;
    if (el_.tagName === 'IMG') {
      if (!el_.getAttribute('data-taas-retry')) {
        el_.setAttribute('data-taas-retry', '1');
        setTimeout(function () { el_.src = src + (src.indexOf('?') > -1 ? '&' : '?') + 'r=' + Date.now(); }, 1500);
        return;
      }
      el_.style.visibility = 'hidden';
      handle('img', 'Image failed: ' + clean(src, 120), { src: clean(src, 120) });
    } else {
      handle('resource', el_.tagName + ' failed: ' + clean(src, 120), { src: clean(src, 120) });
      if (el_.tagName === 'SCRIPT') toastCount < CFG.maxToasts && toast(code('script' + src));
    }
  }

  function offlineBanner(show) {
    if (!D.body) return;
    if (show && !offlineEl) {
      offlineEl = el('div', {
        position: 'fixed', top: '0', left: '0', right: '0', zIndex: '2147483645', background: '#1a1a1a', color: '#fff',
        textAlign: 'center', font: '13px/1.4 ' + FONT, padding: 'calc(8px + env(safe-area-inset-top, 0px)) 12px 8px'
      }, { textContent: 'You’re offline. Reconnect to continue.' });
      offlineEl.setAttribute('role', 'status');
      D.body.appendChild(offlineEl);
    } else if (!show && offlineEl) {
      if (offlineEl.parentNode) offlineEl.parentNode.removeChild(offlineEl);
      offlineEl = null;
    }
  }
  window.addEventListener('offline', function () { record('offline', 'Went offline'); offlineBanner(true); });
  window.addEventListener('online', function () { offlineBanner(false); });

  try {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)
      D.documentElement.setAttribute('data-reduced-motion', '1');
  } catch (e) {}

  function revealFailsafe(sel) {
    setTimeout(function () {
      try {
        var list = D.querySelectorAll(sel || CFG.revealSelector), i, r, cs, noIO = !('IntersectionObserver' in window);
        for (i = 0; i < list.length; i++) {
          r = list[i].getBoundingClientRect();
          cs = getComputedStyle(list[i]);
          if (cs.opacity === '0' && (noIO || (r.top < innerHeight && r.bottom > 0))) {
            list[i].style.opacity = '1';
            list[i].style.transform = 'none';
            record('anim', 'Reveal stuck: ' + clean(list[i].className || list[i].tagName, 60));
          }
        }
      } catch (e) {}
    }, CFG.revealWaitMs);
  }
  window.addEventListener('load', function () { revealFailsafe(); });

  function validPhone(s) {
    var d = String(s || '').replace(/\D/g, '');
    if (d.length === 14 && d.indexOf('0091') === 0) d = d.slice(4);
    else if (d.length === 13 && d.indexOf('091') === 0) d = d.slice(3);
    else if (d.length === 12 && d.indexOf('91') === 0) d = d.slice(2);
    else if (d.length === 11 && d.charAt(0) === '0') d = d.slice(1);
    return /^[6-9]\d{9}$/.test(d) ? d : null;
  }
  function inList(v, list) {
    var i; v = clean(v, 60).toLowerCase();
    for (i = 0; i < list.length; i++) if (list[i].toLowerCase() === v) return list[i];
    return null;
  }

  function buildLead(f) {
    f = f || {};
    var err = {}, v = {};
    v.space = inList(f.space, CFG.spaces);              if (!v.space) err.space = 'Choose a space type.';
    v.address = clean(f.address, 150);                  if (v.address.length < 3) err.address = 'Enter the location of your space.';
    v.timeline = inList(f.timeline, CFG.timelines);     if (!v.timeline) err.timeline = 'Choose when you want to start.';
    v.name = clean(f.name, 60);
    if (v.name.length < 2 || /[<>{}\[\]\\|^~`]/.test(v.name)) err.name = 'Enter your name.';
    v.phone = validPhone(f.phone);                      if (!v.phone) err.phone = 'Enter a valid 10-digit number.';
    v.email = clean(f.email, 120);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email)) err.email = 'Enter a valid email.';
    var ok = true, k; for (k in err) ok = false;
    if (!ok) return { ok: false, errors: err };
    var text = 'Hi TAAS, I want to apply for the ₹1.45L Design Challenge.\n' +
      'Space: ' + v.space + '\nArea: ' + v.address + '\nStart: ' + v.timeline + '\n' +
      'Name: ' + v.name + '\nWhatsApp: +91 ' + v.phone + '\nEmail: ' + v.email;
    return { ok: true, values: v, text: text, url: waUrl(text) };
  }

  function openChat(text) {
    var url = waUrl(text), left = false;
    function away() { left = true; }
    window.addEventListener('blur', away);
    D.addEventListener('visibilitychange', away);
    try {
      if (isMobile()) location.href = url;
      else {
        var a = el('a', null, { href: url, target: '_blank', rel: 'noopener noreferrer' });
        D.body.appendChild(a); a.click(); D.body.removeChild(a);
      }
    } catch (e) { handle('lead', 'openChat failed: ' + e.message); }
    setTimeout(function () {
      window.removeEventListener('blur', away);
      D.removeEventListener('visibilitychange', away);
      if (!left) {
        record('lead', 'WhatsApp did not open (blocked or not installed)');
        showFallback(text, url);
      }
    }, 1800);
  }

  function showFallback(text, url) {
    var ta = el('textarea', { width: '100%', boxSizing: 'border-box', font: '13px/1.4 ' + FONT, padding: '10px',
      borderRadius: '10px', border: '1px solid #c9c4ba' }, { value: text, readOnly: true, rows: 7 });
    var cb = button('Copy message', false, function () { copyText(text, ta, cb); });
    panel('WhatsApp didn’t open', [
      el('p', { margin: '0 0 10px' }, { textContent: 'No problem. Copy your details, then send them to ' + CFG.phoneDisplay + ' on WhatsApp.' }),
      ta,
      el('div', null, null, [
        link('Open WhatsApp', url, true), cb,
        link('Call ' + CFG.phoneDisplay, 'tel:+' + CFG.phone, false),
        button('Close', false, closePanel)
      ])
    ]);
  }

  function submitLead(fields) {
    var r = buildLead(fields);
    if (r.ok) openChat(r.text);
    return r;
  }

  function showDebug() {
    if (!D.body) return;
    var log = load(), nodes = [], i, e;
    if (!log.length) nodes.push(el('p', null, { textContent: 'No problems recorded on this device.' }));
    for (i = log.length - 1; i >= 0; i--) {
      e = log[i];
      nodes.push(el('div', { borderTop: '1px solid #eee', padding: '8px 0', wordBreak: 'break-word', fontSize: '13px' }, null, [
        el('div', { fontWeight: '700' }, { textContent: e.id + '  ·  ' + e.type + '  ·  ×' + (e.n || 1) }),
        el('div', null, { textContent: e.msg }),
        el('div', { color: '#777' }, { textContent: (e.page || '') + '  ·  ' + (e.vp || '') + '  ·  ' + (e.first || '') })
      ]));
    }
    var out = JSON.stringify(log, null, 2);
    var ta = el('textarea', { position: 'absolute', left: '-9999px' }, { value: out, readOnly: true });
    var cb = button('Copy all', true, function () { copyText(out, ta, cb); });
    nodes.push(ta, el('div', { marginTop: '10px' }, null, [
      cb, button('Clear', false, function () { save([]); closePanel(); }), button('Close', false, closePanel)
    ]));
    panel('TAAS bug log (this device)', nodes);
  }
  function checkHash() { if (location.hash === '#bugs') showDebug(); }
  window.addEventListener('hashchange', checkHash);
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', checkHash); else checkHash();

  window.TAASBug = Object.freeze({
    version: '1.0.0',
    log: load,
    clear: function () { save([]); },
    report: handle,
    buildLead: buildLead,
    submitLead: submitLead,
    openChat: openChat,
    validPhone: validPhone,
    revealFailsafe: revealFailsafe,
    showDebug: showDebug
  });
})();
