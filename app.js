/* =====================================================================
   Furniture Agreement & Business Management System  -  app.js
   Vanilla JS + Supabase. Runs on GitHub Pages (static).
   ---------------------------------------------------------------------
   1) Put your Supabase URL and ANON (public) key below.
      NEVER put the service_role key in this file.
   ===================================================================== */
(() => {
'use strict';

const SUPABASE_URL = 'https://eovwxriofqpwjzgzhvxj.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_nJf_uCel_LpkjemO1f0jgw_gD_yEW0l';
const CONFIGURED = !/YOUR-/.test(SUPABASE_URL + SUPABASE_ANON_KEY);

/* ---------- state ---------- */
const S = {
  lang: localStorage.getItem('fs_lang') || '',
  theme: localStorage.getItem('fs_theme') || (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'),
  user: null, profile: null, settings: null, branding: null,
  fin: null, lookups: {}, route: '', alerts: [], unread: 0
};

/* ---------- tiny helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => { const n = parseFloat(String(v ?? '').replace(/,/g, '')); return isFinite(n) ? n : 0; };
const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;
const localISO = (d = new Date()) => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const today = () => localISO();
const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + n); return localISO(d); };
const ROLES = ['owner', 'admin', 'accountant', 'sales', 'production', 'delivery'];
const MGR = ['owner', 'admin'], FIN = ['owner', 'admin', 'accountant'];
const role = () => S.profile && S.profile.role;
const hasRole = list => list.includes(role());

function t(key, ...a) {
  const d = I[S.lang] || I.en;
  let s = d[key] ?? I.en[key] ?? key;
  a.forEach((v, i) => { s = s.replace('{' + i + '}', v); });
  return s;
}
function fmtDate(d) {
  if (!d) return '—';
  const iso = String(d).slice(0, 10), m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return esc(d);
  const f = (S.settings && S.settings.date_format) || (S.branding && S.branding.date_format) || 'DD/MM/YYYY';
  return f === 'YYYY-MM-DD' ? iso : f === 'MM/DD/YYYY' ? `${m[2]}/${m[3]}/${m[1]}` : `${m[3]}/${m[2]}/${m[1]}`;
}
function fmtDateTime(d) { if (!d) return '—'; const x = new Date(d); return fmtDate(localISO(x)) + ' ' + x.toTimeString().slice(0, 5); }
const cur = () => (S.settings && S.settings.currency) || (S.branding && S.branding.currency) || '';
function fmtMoney(n, c) {
  return Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ' + esc(c ?? cur());
}
const bizName = () => (S.settings && S.settings.business_name) || (S.branding && S.branding.name) || 'Furniture Business';

/* ---------- icons ---------- */
const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5V21H3z"/><path d="M9 21v-7h6v7"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.4c2.2.6 3.5 2.5 3.5 5.6"/>',
  box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  file: '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  card: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19M6 15h4"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/>',
  tool: '<path d="M14.5 6.5a4 4 0 0 0-5 5L3 18l3 3 6.5-6.5a4 4 0 0 0 5-5l-2.5 2.5-2.5-.5-.5-2.5z"/>',
  truck: '<path d="M2 6h11v10H2zM13 9h4l4 4v3h-8z"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 12.5 9 5 9-5"/>',
  store: '<path d="M4 9v11h16V9M3 9l2-5h14l2 5z"/><path d="M10 20v-6h4v6"/>',
  wallet: '<path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z"/><circle cx="16.5" cy="14.5" r="1"/>',
  badge: '<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="10" r="2.5"/><path d="M7.5 17c.8-2 2.4-3 4.5-3s3.7 1 4.5 3"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 3 3 5-6"/>',
  chart: '<path d="M4 20V4M4 20h16"/><path d="M8 16v-5M12 16V8M16 16v-8"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
  shield: '<path d="M12 3 4 6v6c0 4.5 3.2 8 8 9 4.8-1 8-4.5 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  printer: '<path d="M7 9V3h10v6M7 17H4V9h16v8h-3"/><rect x="7" y="14" width="10" height="7"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  x: '<path d="M5 5l14 14M19 5 5 19"/>',
  logout: '<path d="M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4M16 8l4 4-4 4M20 12H9"/>',
  qr: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM20 14v1M14 20h3M20 18v3"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  share: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M4 16V6a2 2 0 0 1 2-2h10"/>',
  refresh: '<path d="M20 5v5h-5M4 19v-5h5"/><path d="M18.5 10A7 7 0 0 0 6 7.5M5.5 14A7 7 0 0 0 18 16.5"/>',
  archive: '<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11h14V8M10 12h4"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
  more: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>'
};
const ic = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;

/* ---------- toast / loading / modal / confirm ---------- */
function toast(msg, type = 'ok', ms = 4200) {
  const box = $('#toasts'); if (!box) return;
  const el = document.createElement('div');
  el.className = 'toast ' + type; el.setAttribute('role', 'status');
  el.innerHTML = `<span>${esc(msg)}</span>`;
  box.appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, ms);
}
let busyN = 0;
function busy(on) {
  busyN = Math.max(0, busyN + (on ? 1 : -1));
  const l = $('#loader'); if (l) l.classList.toggle('show', busyN > 0);
}
function errText(e) {
  const m = (e && (e.message || e.error_description || e.msg)) || String(e);
  const c = e && e.code;
  if (c === '23505' || /duplicate key/i.test(m)) return t('err_duplicate');
  if (c === '23503' || /foreign key/i.test(m)) return t('err_inuse');
  if (c === '42501' || /row-level security|permission denied|not allowed/i.test(m)) return t('err_perm');
  if (/Invalid login/i.test(m)) return t('err_login');
  if (/Failed to fetch|NetworkError|network/i.test(m)) return t('err_network');
  return m;
}
async function Q(p) { const { data, error } = await p; if (error) throw error; return data; }
/* run an async action with loader + error toast. Returns result or undefined on error */
async function act(fn, okMsg) {
  busy(true);
  try { const r = await fn(); if (okMsg) toast(t(okMsg)); return r === undefined ? true : r; }
  catch (e) { console.error(e); toast(errText(e), 'err', 7000); return undefined; }
  finally { busy(false); }
}

function modal(title, body, opts = {}) {
  const root = $('#modalRoot');
  const wrap = document.createElement('div');
  wrap.className = 'backdrop';
  wrap.innerHTML = `<div class="modal ${opts.size || ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="modal-h"><h3>${esc(title)}</h3><button class="icon-btn" data-close aria-label="${esc(t('close'))}">${ic('x')}</button></div>
    <div class="modal-b">${body}</div></div>`;
  root.appendChild(wrap);
  const close = () => { wrap.remove(); if (opts.onClose) opts.onClose(); };
  wrap.addEventListener('mousedown', e => { if (e.target === wrap && !opts.sticky) close(); });
  $('[data-close]', wrap).onclick = close;
  const first = $('input:not([type=hidden]),select,textarea', wrap); if (first && !opts.noFocus) setTimeout(() => first.focus(), 30);
  return { el: wrap, body: $('.modal-b', wrap), close };
}
function confirmBox(msg, { danger = true, okLabel } = {}) {
  return new Promise(res => {
    const m = modal(t('confirm'), `<p class="confirm-msg">${esc(msg)}</p>
      <div class="form-actions"><button class="btn" data-no>${esc(t('cancel'))}</button>
      <button class="btn ${danger ? 'danger' : 'primary'}" data-yes>${esc(okLabel || t('yes_continue'))}</button></div>`, { size: 'sm', noFocus: true, onClose: () => res(false) });
    $('[data-no]', m.el).onclick = () => { m.close(); };
    $('[data-yes]', m.el).onclick = () => { m.el.remove(); res(true); };
  });
}

/* ---------- csv / excel / download ---------- */
function download(name, content, mime) {
  const blob = new Blob([content], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
const plain = v => String(v ?? '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
function toCSV(head, rows) {
  const cell = v => { let s = plain(v); if (/^[=+\-@]/.test(s) && isNaN(Number(s))) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  return '﻿' + [head, ...rows].map(r => r.map(cell).join(',')).join('\r\n');
}
function exportCSV(name, head, rows) { download(name + '.csv', toCSV(head, rows), 'text/csv;charset=utf-8'); }
function exportXLS(name, head, rows) {   // HTML table with an .xls extension: opens in Excel / Google Sheets
  const tr = (r, tag) => '<tr>' + r.map(c => `<${tag}>${esc(plain(c))}</${tag}>`).join('') + '</tr>';
  const html = `<html><head><meta charset="utf-8"></head><body><table border="1">${tr(head, 'th')}${rows.map(r => tr(r, 'td')).join('')}</table></body></html>`;
  download(name + '.xls', html, 'application/vnd.ms-excel;charset=utf-8');
}

/* ---------- print / pdf / qr ---------- */
function printHTML(html) {
  const pa = $('#printArea'); pa.innerHTML = html;
  const done = () => { pa.innerHTML = ''; window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  setTimeout(() => window.print(), 150);
}
async function savePDF(node, filename) {
  if (!window.html2pdf) { toast(t('pdf_unavailable'), 'warn'); printHTML(node.outerHTML); return; }
  const stage = document.createElement('div');       // render at fixed A4 width so phones get the same PDF as desktops
  stage.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px;background:#fff';
  const clone = node.cloneNode(true); clone.style.width = '794px'; clone.style.maxWidth = 'none';
  stage.appendChild(clone); document.body.appendChild(stage);
  await act(async () => {
    await window.html2pdf().set({ margin: clone.classList.contains('d2') ? 0 : [6, 6, 6, 6], filename, image: { type: 'jpeg', quality: .96 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff', windowWidth: 794 }, jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      pagebreak: { mode: ['css', 'legacy'] } }).from(clone).save();
  });
  stage.remove();
}
function qrDataURL(text, size = 200) {
  return new Promise(res => {
    if (!window.QRCode) return res('');
    const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:-9999px;top:0';
    document.body.appendChild(d);
    try {
      new window.QRCode(d, { text, width: size, height: size, correctLevel: window.QRCode.CorrectLevel.M });
      setTimeout(() => {
        const cv = $('canvas', d), im = $('img', d);
        let u = ''; try { u = cv ? cv.toDataURL('image/png') : (im ? im.src : ''); } catch (e) { u = im ? im.src : ''; }
        d.remove(); res(u);
      }, 60);
    } catch (e) { d.remove(); res(''); }
  });
}
function portalLink(token) {
  const base = (S.settings && S.settings.portal_url && S.settings.portal_url.trim()) || (location.origin + location.pathname);
  return base.replace(/[?#].*$/, '') + '?t=' + encodeURIComponent(token);
}
const digits = s => String(s || '').replace(/\D/g, '');

/* =====================================================================
   SUPABASE CLIENT, AUTH, SHELL, ROUTER
   ===================================================================== */
let sb = null;
const VIEWS = {};
const NAV = [
  ['dashboard', 'home', ROLES],
  ['customers', 'users', ['owner', 'admin', 'accountant', 'sales']],
  ['products', 'box', ROLES],
  ['agreements', 'file', ['owner', 'admin', 'accountant', 'sales']],
  ['payments', 'card', ['owner', 'admin', 'accountant', 'sales']],
  ['debts', 'alert', ['owner', 'admin', 'accountant', 'sales']],
  ['production', 'tool', ['owner', 'admin', 'production', 'sales']],
  ['delivery', 'truck', ['owner', 'admin', 'delivery', 'sales', 'production']],
  ['inventory', 'layers', ['owner', 'admin', 'accountant', 'production']],
  ['suppliers', 'store', FIN],
  ['expenses', 'wallet', FIN],
  ['employees', 'badge', MGR],
  ['tasks', 'check', ROLES],
  ['reports', 'chart', FIN],
  ['notifications', 'bell', MGR],
  ['audit', 'shield', MGR],
  ['settings', 'gear', MGR]
];
const PARENT = { agreement: 'agreements', 'agreement-new': 'agreements', 'agreement-edit': 'agreements', customer: 'customers' };

function applyTheme() { document.documentElement.dataset.theme = S.theme; }
function setLang(l) {
  S.lang = l; localStorage.setItem('fs_lang', l); document.documentElement.lang = l === 'so' ? 'so' : 'en';
  document.title = bizName();
}

async function loadBranding() {
  try { const b = await Q(sb.rpc('public_branding')); if (b) S.branding = b; } catch (e) { /* tables not created yet */ }
  if (!S.lang) setLang((S.branding && S.branding.language) || 'en'); else setLang(S.lang);
}

/* ---------- unauthenticated screens ---------- */
function brandMark() {
  const logo = S.branding && S.branding.logo;
  return logo ? `<img class="brand-logo" src="${esc(logo)}" alt="" crossorigin="anonymous">` : `<span class="brand-logo ph">${esc(bizName().charAt(0).toUpperCase())}</span>`;
}
function langThemeSwitch() {
  return `<div class="lt-switch"><select class="lang-select" data-lang aria-label="${esc(t('language'))}">
    <option value="en" ${S.lang === 'en' ? 'selected' : ''}>English</option><option value="so" ${S.lang === 'so' ? 'selected' : ''}>Soomaali</option></select>
    <button class="icon-btn" data-theme-toggle aria-label="${esc(t('theme'))}">${ic(S.theme === 'dark' ? 'sun' : 'moon')}</button></div>`;
}
function bindLangTheme(root, rerender) {
  const ls = $('[data-lang]', root); if (ls) ls.onchange = () => { setLang(ls.value); rerender(); };
  const tb = $('[data-theme-toggle]', root); if (tb) tb.onclick = () => { S.theme = S.theme === 'dark' ? 'light' : 'dark'; localStorage.setItem('fs_theme', S.theme); applyTheme(); rerender(); };
}
function viewSetup() {
  $('#app').innerHTML = `<div class="login-wrap single"><div class="login-card"><h1>${esc(t('setup_title'))}</h1>
   <p>${esc(t('setup_body'))}</p><pre class="code">const SUPABASE_URL = 'https://xxxx.supabase.co';\nconst SUPABASE_ANON_KEY = 'eyJ...';</pre>
   <p class="muted">${esc(t('setup_hint'))}</p></div></div>`;
}
function viewLogin(msg) {
  $('#app').innerHTML = `<div class="login-wrap">
   <div class="login-art"><div class="art-inner">${brandMark()}<h2>${esc(bizName())}</h2><p>${esc(t('login_tagline'))}</p>
     <ul class="art-list"><li>${ic('file')} ${esc(t('nav_agreements'))}</li><li>${ic('card')} ${esc(t('nav_payments'))}</li><li>${ic('qr')} QR</li><li>${ic('truck')} ${esc(t('nav_delivery'))}</li></ul></div></div>
   <div class="login-card">${langThemeSwitch()}
     <h1>${esc(t('login_title'))}</h1><p class="muted">${esc(t('login_sub'))}</p>
     ${msg ? `<div class="alert err">${esc(msg)}</div>` : ''}
     <form id="loginForm" class="form" autocomplete="on">
       <label class="fld"><span>${esc(t('email'))}</span><input type="email" name="email" required autocomplete="username" inputmode="email"></label>
       <label class="fld"><span>${esc(t('password'))}</span><input type="password" name="password" required autocomplete="current-password" minlength="6"></label>
       <button class="btn primary block" type="submit">${esc(t('login'))}</button>
       <button class="link-btn" type="button" id="forgotBtn">${esc(t('forgot_password'))}</button>
     </form></div></div>`;
  bindLangTheme($('#app'), () => viewLogin(msg));
  $('#loginForm').onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target);
    busy(true);
    const { error } = await sb.auth.signInWithPassword({ email: String(f.get('email')).trim(), password: String(f.get('password')) });
    busy(false);
    if (error) toast(errText(error), 'err');
  };
  $('#forgotBtn').onclick = () => {
    const m = modal(t('forgot_password'), `<form class="form"><p class="muted">${esc(t('forgot_help'))}</p>
      <label class="fld"><span>${esc(t('email'))}</span><input type="email" name="email" required></label>
      <div class="form-actions"><button class="btn primary" type="submit">${esc(t('send_reset'))}</button></div></form>`, { size: 'sm' });
    $('form', m.el).onsubmit = async e => {
      e.preventDefault();
      const ok = await act(async () => { await Q(sb.auth.resetPasswordForEmail(String(new FormData(e.target).get('email')).trim(), { redirectTo: location.origin + location.pathname })); }, 'reset_sent');
      if (ok) m.close();
    };
  };
}
function viewRecovery() {
  $('#app').innerHTML = `<div class="login-wrap single"><div class="login-card"><h1>${esc(t('set_new_password'))}</h1>
   <form class="form" id="recForm"><label class="fld"><span>${esc(t('new_password'))}</span><input type="password" name="p1" minlength="8" required autocomplete="new-password"></label>
   <label class="fld"><span>${esc(t('confirm_password'))}</span><input type="password" name="p2" minlength="8" required autocomplete="new-password"></label>
   <button class="btn primary block">${esc(t('save'))}</button></form></div></div>`;
  $('#recForm').onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target);
    if (f.get('p1') !== f.get('p2')) return toast(t('pw_mismatch'), 'err');
    const ok = await act(async () => { await Q(sb.auth.updateUser({ password: String(f.get('p1')) })); }, 'saved');
    if (ok) { S.recovering = false; history.replaceState(null, '', location.pathname); afterAuth(); }
  };
}
function viewPending(reason) {
  $('#app').innerHTML = `<div class="login-wrap single"><div class="login-card center">${brandMark()}<h1>${esc(t('pending_title'))}</h1>
   <p>${esc(reason || t('pending_body'))}</p><button class="btn" id="pendLogout">${esc(t('logout'))}</button></div></div>`;
  $('#pendLogout').onclick = () => sb.auth.signOut();
}

/* ---------- auth lifecycle ---------- */
async function afterAuth() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { S.user = S.profile = null; return viewLogin(); }
  S.user = session.user;
  busy(true);
  try {
    const p = await sb.from('profiles').select('*').eq('id', S.user.id).maybeSingle();
    if (p.error) throw p.error;
    S.profile = p.data;
    if (!S.profile) return viewPending(t('no_profile'));
    if (!S.profile.is_active) return viewPending();
    const st = await sb.from('settings').select('*').eq('id', 1).maybeSingle();
    S.settings = st.data || { business_name: bizName(), currency: 'USD', date_format: 'DD/MM/YYYY' };
    if (!localStorage.getItem('fs_lang') && S.settings.language) setLang(S.settings.language);
    renderShell(); route(); refreshAlerts();
  } catch (e) { console.error(e); viewLogin(errText(e)); }
  finally { busy(false); }
}

function renderShell() {
  const items = NAV.filter(n => hasRole(n[2]));
  const nm = S.profile.full_name || S.user.email;
  $('#app').innerHTML = `<div class="shell">
   <aside class="sidebar" id="sidebar" aria-label="Navigation">
     <div class="side-brand">${brandMark()}<span class="side-name">${esc(bizName())}</span></div>
     <nav class="nav">${items.map(n => `<a href="#/${n[0]}" data-nav="${n[0]}">${ic(n[1])}<span>${esc(t('nav_' + n[0]))}</span></a>`).join('')}</nav>
     <div class="side-foot"><span class="role-chip">${esc(t('role_' + role()))}</span></div>
   </aside><div class="scrim" id="scrim"></div>
   <div class="main"><header class="topbar">
     <button class="icon-btn only-mobile" id="menuBtn" aria-label="Menu">${ic('menu')}</button>
     <h2 id="pageTitle"></h2><div class="spacer"></div>
     ${langThemeSwitch()}
     ${hasRole(MGR) ? `<a class="icon-btn bell" href="#/notifications" aria-label="${esc(t('nav_notifications'))}">${ic('bell')}<span class="dot" id="bellDot" hidden></span></a>` : ''}
     <div class="user-menu"><button class="user-btn" id="userBtn"><span class="avatar">${esc(nm.charAt(0).toUpperCase())}</span><span class="uname">${esc(nm)}</span></button>
       <div class="pop" id="userPop" hidden><button data-um="profile">${ic('user')} ${esc(t('my_profile'))}</button><button data-um="password">${ic('lock')} ${esc(t('change_password'))}</button><button data-um="logout">${ic('logout')} ${esc(t('logout'))}</button></div></div>
   </header><main id="view" class="view" tabindex="-1"></main></div></div>`;
  bindLangTheme($('#app'), () => { renderShell(); route(); });
  const sidebar = $('#sidebar'), scrim = $('#scrim');
  $('#menuBtn').onclick = () => { sidebar.classList.add('open'); scrim.classList.add('show'); };
  scrim.onclick = () => { sidebar.classList.remove('open'); scrim.classList.remove('show'); };
  const pop = $('#userPop');
  $('#userBtn').onclick = e => { e.stopPropagation(); pop.hidden = !pop.hidden; };
  if (!window.__popBound) { window.__popBound = true; document.addEventListener('click', () => { const p = $('#userPop'); if (p) p.hidden = true; }); }
  pop.onclick = e => {
    const b = e.target.closest('[data-um]'); if (!b) return;
    if (b.dataset.um === 'logout') doLogout(); else if (b.dataset.um === 'password') passwordModal(); else profileModal();
  };
  updateBell();
}
async function doLogout() { await sb.auth.signOut(); }

function profileModal() {
  const p = S.profile;
  const m = modal(t('my_profile'), `<form class="form"><label class="fld"><span>${esc(t('full_name'))}</span><input name="full_name" value="${esc(p.full_name)}" required></label>
   <label class="fld"><span>${esc(t('phone'))}</span><input name="phone" value="${esc(p.phone || '')}"></label>
   <label class="fld"><span>${esc(t('email'))}</span><input value="${esc(S.user.email)}" disabled></label>
   <label class="fld"><span>${esc(t('role'))}</span><input value="${esc(t('role_' + p.role))}" disabled></label>
   <div class="form-actions"><button class="btn primary">${esc(t('save'))}</button></div></form>`, { size: 'sm' });
  $('form', m.el).onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target);
    const ok = await act(async () => {
      const r = await Q(sb.from('profiles').update({ full_name: String(f.get('full_name')).trim(), phone: String(f.get('phone')).trim() || null }).eq('id', p.id).select().single());
      S.profile = r;
    }, 'saved');
    if (ok) { m.close(); renderShell(); route(); }
  };
}
function passwordModal() {
  const m = modal(t('change_password'), `<form class="form"><label class="fld"><span>${esc(t('new_password'))}</span><input type="password" name="p1" minlength="8" required autocomplete="new-password"></label>
   <label class="fld"><span>${esc(t('confirm_password'))}</span><input type="password" name="p2" minlength="8" required autocomplete="new-password"></label>
   <p class="muted">${esc(t('pw_rule'))}</p><div class="form-actions"><button class="btn primary">${esc(t('save'))}</button></div></form>`, { size: 'sm' });
  $('form', m.el).onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target);
    if (f.get('p1') !== f.get('p2')) return toast(t('pw_mismatch'), 'err');
    const ok = await act(async () => { await Q(sb.auth.updateUser({ password: String(f.get('p1')) })); }, 'saved');
    if (ok) m.close();
  };
}

/* ---------- router ---------- */
function go(h) { location.hash = '#/' + h; }
async function route() {
  if (!S.profile || !S.profile.is_active || !$('#view')) return;
  const h = location.hash.replace(/^#\/?/, '');
  const [name, ...rest] = (h && !h.startsWith('access_token') ? h : 'dashboard').split('/');
  let n = VIEWS[name] ? name : 'dashboard';
  const parent = PARENT[n] || n;
  const nav = NAV.find(x => x[0] === parent);
  if (nav && !hasRole(nav[2])) { n = 'dashboard'; }
  S.route = n;
  const par = PARENT[n] || n;
  $$('[data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === par));
  $('#pageTitle').textContent = t('nav_' + par);
  $('#sidebar').classList.remove('open'); $('#scrim').classList.remove('show');
  const v = $('#view'); v._acts = {}; v.innerHTML = `<div class="skeleton"><div></div><div></div><div></div></div>`;
  try { await VIEWS[n](rest.join('/')); v.focus({ preventScroll: true }); window.scrollTo(0, 0); }
  catch (e) { console.error(e); $('#view').innerHTML = `<div class="empty">${ic('alert')}<p>${esc(errText(e))}</p><button class="btn" onclick="location.reload()">${esc(t('retry'))}</button></div>`; }
}
window.addEventListener('hashchange', route);

/* ---------- shared UI builders ---------- */
const pageHead = (title, actions = '', sub = '') => `<div class="page-head"><div><h1>${esc(title)}</h1>${sub ? `<p class="muted">${sub}</p>` : ''}</div><div class="head-actions">${actions}</div></div>`;
const emptyState = (icn, key) => `<div class="empty">${ic(icn)}<p>${esc(t(key || 'empty'))}</p></div>`;
const badge = (prefix, v) => v ? `<span class="badge b-${esc(v)}">${esc(t(prefix + '_' + v))}</span>` : '—';
const btn = (act, icn, label, id = '', cls = '') => `<button class="btn ${cls}" data-act="${act}" ${id !== '' ? `data-id="${esc(id)}"` : ''}>${ic(icn)}<span>${esc(label)}</span></button>`;
const ib = (act, icn, title, id, cls = '') => `<button class="icon-btn ${cls}" data-act="${act}" data-id="${esc(id)}" title="${esc(title)}" aria-label="${esc(title)}">${ic(icn)}</button>`;
function tableHTML(cols, rows, empty = 'empty') {
  if (!rows.length) return emptyState('list', empty);
  return `<div class="table-wrap"><table class="tbl"><thead><tr>${cols.map(c => `<th class="${c.cls || ''}">${esc(c.h)}</th>`).join('')}</tr></thead><tbody>${
    rows.map(r => `<tr>${cols.map(c => `<td data-label="${esc(c.h)}" class="${c.cls || ''}">${c.f(r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function bindActs(root, handlers) {   // one delegated listener per element; handlers are merged (reset per route)
  root._acts = Object.assign(root._acts || {}, handlers);
  if (root._actsBound) return;
  root._actsBound = true;
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b || !root.contains(b)) return;
    const fn = root._acts[b.dataset.act]; if (fn) { e.preventDefault(); fn(b.dataset.id, b); }
  });
}
const debounce = (fn, ms = 200) => { let h; return (...a) => { clearTimeout(h); h = setTimeout(() => fn(...a), ms); }; };

/* ---------- lookups (cached lists used in selects) ---------- */
async function lookup(name) {
  if (S.lookups[name]) return S.lookups[name];
  let q;
  if (name === 'customers') q = sb.from('customers').select('*').eq('is_archived', false).order('full_name');
  else if (name === 'products') q = sb.from('products').select('*').eq('is_archived', false).order('name');
  else if (name === 'profiles') q = sb.from('profiles').select('id,full_name,role,is_active,email,phone').order('full_name');
  else if (name === 'suppliers') q = sb.from('suppliers').select('id,name').order('name');
  else if (name === 'materials') q = sb.from('materials').select('*').order('name');
  S.lookups[name] = await Q(q);
  return S.lookups[name];
}
const dropLookups = (...n) => { if (!n.length) S.lookups = {}; else n.forEach(k => delete S.lookups[k]); };
const profName = id => { const p = (S.lookups.profiles || []).find(x => x.id === id); return p ? p.full_name : '—'; };

/* ---------- finance cache: agreements + payments ---------- */
async function loadFin(force) {
  if (S.fin && !force && Date.now() - S.fin.at < 20000) return S.fin;
  const [agr, pay] = await Promise.all([
    Q(sb.from('agreements').select('*, customers(full_name,phone,address)').order('created_at', { ascending: false }).limit(5000)),
    Q(sb.from('payments').select('*, customers(full_name,phone), agreements(agreement_no)').order('created_at', { ascending: false }).limit(10000))
  ]);
  const paid = {}; pay.forEach(p => { paid[p.agreement_id] = r2((paid[p.agreement_id] || 0) + Number(p.amount)); });
  agr.forEach(a => { a._paid = paid[a.id] || 0; a._bal = r2(Number(a.total) - a._paid); });
  S.fin = { agr, pay, paid, at: Date.now() };
  return S.fin;
}
const invalidate = () => { S.fin = null; };

/* =====================================================================
   GENERIC CRUD (customers, products, suppliers, expenses, materials, tasks)
   ===================================================================== */
function fieldHTML(f, val) {
  const id = 'f_' + f.k, label = esc(t(f.l || f.k)), req = f.req ? ' required' : '';
  const v = val ?? f.def ?? '';
  let inner;
  if (f.type === 'textarea') inner = `<textarea id="${id}" name="${f.k}" rows="${f.rows || 3}"${req}>${esc(v)}</textarea>`;
  else if (f.type === 'select') inner = `<select id="${id}" name="${f.k}"${req}>${f.blank ? `<option value="">—</option>` : ''}${(f.opts || []).map(o => `<option value="${esc(o[0])}" ${String(o[0]) === String(v) ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select>`;
  else if (f.type === 'checkbox') return `<label class="fld chk"><input type="checkbox" id="${id}" name="${f.k}" ${(val ?? f.def) ? 'checked' : ''}><span>${label}</span></label>`;
  else if (f.type === 'image') inner = `<div class="img-up"><div class="img-prev" id="${id}_prev">${v ? `<img src="${esc(v)}" alt="">` : ic('box')}</div>
     <input type="hidden" name="${f.k}" id="${id}" value="${esc(v)}"><input type="file" accept="image/*" data-up="${esc(f.bucket)}" data-for="${id}"></div>`;
  else inner = `<input id="${id}" name="${f.k}" type="${f.type || 'text'}" value="${esc(v)}"${f.type === 'number' ? ` step="${f.step || '0.01'}" min="${f.min ?? 0}"` : ''}${req}${f.max ? ` maxlength="${f.max}"` : ''}>`;
  return `<label class="fld ${f.wide ? 'wide' : ''}"><span>${label}${f.req ? ' *' : ''}</span>${inner}</label>`;
}
function collect(form, fields) {
  const o = {};
  fields.forEach(f => {
    const el = form.elements[f.k]; if (!el) return;
    if (f.type === 'checkbox') o[f.k] = el.checked;
    else if (f.type === 'number') o[f.k] = el.value === '' ? (f.nullable ? null : 0) : num(el.value);
    else { const s = String(el.value).trim(); o[f.k] = s === '' ? (f.req ? '' : null) : s; }
  });
  return o;
}
function bindUploads(root) {
  $$('input[type=file][data-up]', root).forEach(inp => inp.onchange = async () => {
    const file = inp.files[0]; if (!file) return;
    if (!/^image\//.test(file.type)) return toast(t('err_image'), 'err');
    if (file.size > 4.5 * 1024 * 1024) return toast(t('err_image_size'), 'err');
    const url = await act(async () => {
      const ext = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'png';
      const path = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
      await Q(sb.storage.from(inp.dataset.up).upload(path, file, { contentType: file.type, cacheControl: '31536000' }));
      return sb.storage.from(inp.dataset.up).getPublicUrl(path).data.publicUrl;
    });
    if (url && url !== true) { $('#' + inp.dataset.for).value = url; $('#' + inp.dataset.for + '_prev').innerHTML = `<img src="${esc(url)}" alt="">`; }
  });
}
async function crudForm(c, row, onDone) {
  if (c.lookups) for (const l of c.lookups) await lookup(l);
  const fields = typeof c.fields === 'function' ? c.fields(row) : c.fields;
  const m = modal(t(row ? 'edit' : 'add') + ' — ' + t(c.single), `<form class="form grid2">${fields.map(f => fieldHTML(f, row ? row[f.k] : undefined)).join('')}
    <div class="form-actions wide"><button type="button" class="btn" data-close2>${esc(t('cancel'))}</button><button class="btn primary" type="submit">${esc(t('save'))}</button></div></form>`, { size: c.size || '' });
  bindUploads(m.el);
  if (c.onOpen) c.onOpen(m.el, row);
  $('[data-close2]', m.el).onclick = m.close;
  $('form', m.el).onsubmit = async e => {
    e.preventDefault();
    const payload = collect(e.target, fields);
    const err = c.validate && c.validate(payload, row); if (err) return toast(t(err), 'err');
    const ok = await act(async () => {
      if (c.beforeSave) await c.beforeSave(payload, row);
      if (row) await Q(sb.from(c.table).update(payload).eq('id', row.id));
      else await Q(sb.from(c.table).insert(payload));
      if (c.afterSave) await c.afterSave(payload, row);
    }, 'saved');
    if (ok) { m.close(); dropLookups(); invalidate(); onDone && onDone(); }
  };
}

async function crudList(c) {
  const canW = hasRole(c.w), canD = c.d && hasRole(c.d);
  const v = $('#view');
  let rows = [], q = '', flt = '';
  const load = async () => {
    let qq = sb.from(c.table).select(c.select || '*');
    if (c.base) qq = c.base(qq);
    qq = qq.order(c.order[0], { ascending: c.order[1] }).limit(3000);
    rows = await Q(qq);
    if (c.after) await c.after(rows);
  };
  await load();
  v.innerHTML = pageHead(t('nav_' + c.key), (c.exportable !== false ? btn('export', 'download', t('export_csv'), '', '') : '') + (canW && !c.noAdd ? btn('add', 'plus', t('add'), '', 'primary') : ''), c.sub ? c.sub() : '') +
    `<div class="card"><div class="toolbar"><div class="search">${ic('search')}<input type="search" id="q" placeholder="${esc(t('search'))}…" aria-label="${esc(t('search'))}"></div>
     ${c.filter ? `<select id="flt"><option value="">${esc(t(c.filter.label))}: ${esc(t('all'))}</option>${c.filter.opts.map(o => `<option value="${esc(o[0])}">${esc(o[1])}</option>`).join('')}</select>` : ''}
     <span class="count" id="cnt"></span></div><div id="listBox"></div><div id="listFoot"></div></div>`;
  const view = () => {
    const ql = q.toLowerCase();
    const list = rows.filter(r => (!ql || c.search.some(k => String(r[k] ?? '').toLowerCase().includes(ql))) && (!flt || String(r[c.filter.k]) === flt));
    $('#cnt').textContent = t('n_records', list.length);
    const cols = c.cols.concat([{ h: t('actions'), cls: 'acts', f: r => `<div class="row-acts">${
      (c.view ? ib('view', 'eye', t('view'), r.id) : '') +
      (c.actions || []).filter(a => (!a.show || a.show(r)) && (!a.roles || hasRole(a.roles))).map(a => ib('x_' + a.n, a.icon, t(a.l), r.id)).join('') +
      (canW && !c.noEdit ? ib('edit', 'edit', t('edit'), r.id) : '') +
      (canW && c.archive ? ib('archive', 'archive', t('archive'), r.id) : '') +
      (canD && !c.archive ? ib('del', 'trash', t('delete'), r.id, 'danger') : '')}</div>` }]);
    $('#listBox').innerHTML = tableHTML(cols, list, 'empty');
    $('#listFoot').innerHTML = c.footer ? c.footer(list) : '';
    view.list = list;
  };
  const reload = async () => { await act(load); view(); };
  const find = id => rows.find(r => r.id === id);
  const handlers = {
    add: () => crudForm(c, null, reload),
    edit: id => crudForm(c, find(id), reload),
    view: id => c.view(find(id)),
    export: () => exportCSV(c.key, c.cols.map(x => x.h), view.list.map(r => c.cols.map(x => x.f(r)))),
    archive: async id => { if (await confirmBox(t('confirm_archive'), { danger: false })) { if (await act(async () => { await Q(sb.from(c.table).update({ is_archived: true }).eq('id', id)); }, 'archived')) { dropLookups(); await reload(); } } },
    del: async id => { if (await confirmBox(t('confirm_delete'))) { if (await act(async () => { await Q(sb.from(c.table).delete().eq('id', id)); }, 'deleted')) { dropLookups(); invalidate(); await reload(); } } }
  };
  (c.actions || []).forEach(a => { handlers['x_' + a.n] = id => a.fn(find(id), reload); });
  bindActs(v, handlers);
  $('#q').oninput = debounce(e => { q = e.target.value; view(); }, 120);
  if (c.filter) $('#flt').onchange = e => { flt = e.target.value; view(); };
  view();
}

/* =====================================================================
   CUSTOMERS / PRODUCTS / SUPPLIERS / EXPENSES / INVENTORY / TASKS
   ===================================================================== */
const CATS = ['beds', 'doors', 'wardrobes', 'tables', 'chairs', 'sofas', 'cabinets', 'custom', 'other'];
const METHODS = ['cash', 'bank', 'mobile', 'other'];
const catOpts = () => CATS.map(k => [k, t('cat_' + k)]);
const methodOpts = () => METHODS.map(k => [k, t('pm_' + k)]);
const methodLabel = m => t('pm_' + m);

const cfgCustomers = () => ({
  key: 'customers', single: 'customer', table: 'customers', w: ['owner', 'admin', 'sales'], d: MGR, archive: true,
  order: ['created_at', false], base: q => q.eq('is_archived', false), search: ['full_name', 'phone', 'phone2', 'address'],
  fields: [{ k: 'full_name', l: 'full_name', req: 1, max: 120 }, { k: 'phone', l: 'phone', type: 'tel', req: 1 }, { k: 'phone2', l: 'phone2', type: 'tel' },
    { k: 'address', l: 'address', type: 'textarea', wide: 1 }, { k: 'notes', l: 'notes', type: 'textarea', wide: 1 }],
  cols: [{ h: t('full_name'), f: r => `<a href="#/customer/${esc(r.id)}"><b>${esc(r.full_name)}</b></a>` }, { h: t('phone'), f: r => esc(r.phone) },
    { h: t('address'), f: r => esc(r.address || '—') }, { h: t('registered'), f: r => fmtDate(r.created_at) }],
  view: r => go('customer/' + r.id),
  validate: p => (digits(p.phone).length < 5 ? 'err_phone' : null),
  async beforeSave(p, row) {
    if (row) return;
    const list = await Q(sb.from('customers').select('id,full_name').eq('is_archived', false).ilike('full_name', p.full_name));
    if (list.length && !(await confirmBox(t('dup_name_warn'), { danger: false, okLabel: t('save_anyway') }))) throw { message: t('cancelled') };
  }
});
VIEWS.customers = () => crudList(cfgCustomers());

const cfgProducts = () => ({
  key: 'products', single: 'product', table: 'products', w: ['owner', 'admin', 'sales'], d: MGR, archive: true, order: ['created_at', false],
  base: q => q.eq('is_archived', false), search: ['name', 'description', 'material', 'dimensions'],
  filter: { k: 'category', label: 'category', opts: catOpts() },
  fields: [{ k: 'name', l: 'product_name', req: 1, max: 140 }, { k: 'category', l: 'category', type: 'select', opts: catOpts(), req: 1 },
    { k: 'price', l: 'standard_price', type: 'number', req: 1 }, { k: 'custom_price', l: 'custom_price', type: 'number', nullable: 1 },
    { k: 'dimensions', l: 'dimensions' }, { k: 'material', l: 'material' },
    { k: 'description', l: 'description', type: 'textarea', wide: 1 }, { k: 'image_url', l: 'image', type: 'image', bucket: 'product-images', wide: 1 },
    { k: 'available', l: 'available', type: 'checkbox', def: true }],
  cols: [{ h: '', f: r => `<span class="thumb">${r.image_url ? `<img src="${esc(r.image_url)}" alt="" loading="lazy">` : ic('box')}</span>` },
    { h: t('product_name'), f: r => `<b>${esc(r.name)}</b><div class="muted sm">${esc(r.dimensions || '')}</div>` }, { h: t('category'), f: r => esc(t('cat_' + r.category)) },
    { h: t('material'), f: r => esc(r.material || '—') }, { h: t('standard_price'), cls: 'num', f: r => fmtMoney(r.price) },
    { h: t('custom_price'), cls: 'num', f: r => r.custom_price == null ? '—' : fmtMoney(r.custom_price) },
    { h: t('availability'), f: r => `<span class="badge ${r.available ? 'b-delivered' : 'b-cancelled'}">${esc(t(r.available ? 'available' : 'unavailable'))}</span>` }]
});
VIEWS.products = () => crudList(cfgProducts());

const cfgExpenses = () => ({
  key: 'expenses', single: 'expense', table: 'expenses', w: FIN, d: MGR, order: ['spent_on', false], search: ['description'],
  filter: { k: 'category', label: 'category', opts: ['materials', 'transport', 'salaries', 'rent', 'electricity', 'maintenance', 'other'].map(k => [k, t('ex_' + k)]) },
  fields: [{ k: 'category', l: 'category', type: 'select', req: 1, opts: ['materials', 'transport', 'salaries', 'rent', 'electricity', 'maintenance', 'other'].map(k => [k, t('ex_' + k)]) },
    { k: 'amount', l: 'amount', type: 'number', req: 1, min: 0.01 }, { k: 'spent_on', l: 'date', type: 'date', req: 1, def: today() },
    { k: 'method', l: 'payment_method', type: 'select', opts: methodOpts() }, { k: 'description', l: 'description', type: 'textarea', wide: 1 }],
  validate: p => (p.amount <= 0 ? 'err_amount' : null),
  cols: [{ h: t('date'), f: r => fmtDate(r.spent_on) }, { h: t('category'), f: r => esc(t('ex_' + r.category)) }, { h: t('description'), f: r => esc(r.description || '—') },
    { h: t('payment_method'), f: r => esc(methodLabel(r.method)) }, { h: t('amount'), cls: 'num', f: r => fmtMoney(r.amount) }],
  footer: list => `<div class="foot-total">${esc(t('total'))}: <b>${fmtMoney(list.reduce((s, r) => s + Number(r.amount), 0))}</b></div>`
});
VIEWS.expenses = () => crudList(cfgExpenses());

/* ----- suppliers ----- */
const cfgSuppliers = () => ({
  key: 'suppliers', single: 'supplier', table: 'suppliers', w: FIN, d: MGR, order: ['name', true], search: ['name', 'phone', 'materials', 'address'],
  fields: [{ k: 'name', l: 'supplier_name', req: 1 }, { k: 'phone', l: 'phone', type: 'tel' }, { k: 'address', l: 'address', wide: 1 },
    { k: 'materials', l: 'purchased_materials', wide: 1 }, { k: 'notes', l: 'notes', type: 'textarea', wide: 1 }],
  async after(rows) {
    const mv = await Q(sb.from('stock_movements').select('supplier_id,kind,quantity,unit_cost,paid_amount').not('supplier_id', 'is', null).limit(20000));
    const bal = {}, tot = {};
    mv.forEach(m => { const b = (m.kind === 'purchase' ? m.quantity * m.unit_cost : 0) - Number(m.paid_amount); bal[m.supplier_id] = (bal[m.supplier_id] || 0) + b; if (m.kind === 'purchase') tot[m.supplier_id] = (tot[m.supplier_id] || 0) + m.quantity * m.unit_cost; });
    rows.forEach(r => { r._bal = r2(bal[r.id] || 0); r._tot = r2(tot[r.id] || 0); });
  },
  cols: [{ h: t('supplier_name'), f: r => `<b>${esc(r.name)}</b>` }, { h: t('phone'), f: r => esc(r.phone || '—') }, { h: t('purchased_materials'), f: r => esc(r.materials || '—') },
    { h: t('total_purchases'), cls: 'num', f: r => fmtMoney(r._tot) }, { h: t('supplier_balance'), cls: 'num', f: r => `<span class="${r._bal > 0.005 ? 'neg' : ''}">${fmtMoney(r._bal)}</span>` }],
  actions: [
    { n: 'hist', icon: 'list', l: 'purchase_history', fn: r => supplierHistory(r) },
    { n: 'pay', icon: 'card', l: 'pay_supplier', roles: FIN, fn: (r, reload) => crudForm({ table: 'stock_movements', single: 'supplier_payment', size: 'sm', fields: [
      { k: 'paid_amount', l: 'amount', type: 'number', req: 1, min: 0.01 }, { k: 'moved_on', l: 'date', type: 'date', req: 1, def: today() }, { k: 'note', l: 'notes', type: 'textarea', wide: 1 }],
      validate: p => (p.paid_amount <= 0 ? 'err_amount' : null), beforeSave: p => { p.kind = 'supplier_payment'; p.supplier_id = r.id; p.quantity = 0; } }, null, reload) }
  ]
});
async function supplierHistory(s) {
  const rows = await act(() => Q(sb.from('stock_movements').select('*, materials(name,unit)').eq('supplier_id', s.id).order('moved_on', { ascending: false }).limit(500)));
  if (!rows || rows === true) return;
  const cols = [{ h: t('date'), f: r => fmtDate(r.moved_on) }, { h: t('type'), f: r => esc(t('mv_' + r.kind)) },
    { h: t('material'), f: r => esc(r.materials ? r.materials.name : '—') }, { h: t('quantity'), cls: 'num', f: r => r.kind === 'purchase' ? `${r.quantity} ${esc(r.materials ? r.materials.unit : '')}` : '—' },
    { h: t('total'), cls: 'num', f: r => r.kind === 'purchase' ? fmtMoney(r.quantity * r.unit_cost) : '—' }, { h: t('paid'), cls: 'num', f: r => fmtMoney(r.paid_amount) }, { h: t('notes'), f: r => esc(r.note || '') }];
  const owed = rows.reduce((a, r) => a + (r.kind === 'purchase' ? r.quantity * r.unit_cost : 0) - Number(r.paid_amount), 0);
  modal(s.name, `<div class="kpi-line">${esc(t('supplier_balance'))}: <b class="${owed > 0 ? 'neg' : ''}">${fmtMoney(owed)}</b></div>${tableHTML(cols, rows)}`, { size: 'lg' });
}
VIEWS.suppliers = () => crudList(cfgSuppliers());

/* ----- inventory (materials + stock movements) ----- */
const cfgMaterials = () => {
  const canCost = hasRole(FIN);
  return {
    key: 'inventory', single: 'material', table: 'materials', w: MGR, d: MGR, order: ['name', true], search: ['name', 'category'],
    fields: [{ k: 'name', l: 'material_name', req: 1 }, { k: 'category', l: 'category' }, { k: 'unit', l: 'unit', req: 1, def: 'pcs' },
      { k: 'min_quantity', l: 'min_quantity', type: 'number' }, { k: 'unit_cost', l: 'unit_cost', type: 'number' }],
    cols: [{ h: t('material_name'), f: r => `<b>${esc(r.name)}</b><div class="muted sm">${esc(r.category || '')}</div>` },
      { h: t('quantity'), cls: 'num', f: r => `${Number(r.quantity)} ${esc(r.unit)} ${Number(r.quantity) <= Number(r.min_quantity) ? `<span class="badge b-cancelled">${esc(t('low_stock'))}</span>` : ''}` },
      { h: t('min_quantity'), cls: 'num', f: r => `${Number(r.min_quantity)} ${esc(r.unit)}` }]
      .concat(canCost ? [{ h: t('unit_cost'), cls: 'num', f: r => fmtMoney(r.unit_cost) }, { h: t('stock_value'), cls: 'num', f: r => fmtMoney(r.quantity * r.unit_cost) }] : []),
    footer: list => canCost ? `<div class="foot-total">${esc(t('stock_value'))}: <b>${fmtMoney(list.reduce((s, r) => s + r.quantity * r.unit_cost, 0))}</b></div>` : '',
    actions: [
      { n: 'buy', icon: 'download', l: 'mv_purchase', roles: FIN, fn: (r, rl) => moveForm(r, 'purchase', rl) },
      { n: 'use', icon: 'tool', l: 'mv_usage', roles: ['owner', 'admin', 'accountant', 'production'], fn: (r, rl) => moveForm(r, 'usage', rl) },
      { n: 'adj', icon: 'refresh', l: 'mv_adjustment', roles: FIN, fn: (r, rl) => moveForm(r, 'adjustment', rl) },
      { n: 'hist', icon: 'list', l: 'stock_history', fn: r => stockHistory(r) }
    ]
  };
};
async function moveForm(mat, kind, reload) {
  const f = [{ k: 'quantity', l: kind === 'adjustment' ? 'counted_quantity' : 'quantity', type: 'number', req: 1, min: kind === 'adjustment' ? 0 : 0.01, def: kind === 'adjustment' ? mat.quantity : '' }];
  if (kind === 'purchase') {
    const sup = await lookup('suppliers');
    f.push({ k: 'unit_cost', l: 'unit_cost', type: 'number', def: mat.unit_cost }, { k: 'supplier_id', l: 'supplier', type: 'select', blank: 1, opts: sup.map(s => [s.id, s.name]) }, { k: 'paid_amount', l: 'paid', type: 'number', def: 0 });
  }
  f.push({ k: 'moved_on', l: 'date', type: 'date', req: 1, def: today() }, { k: 'note', l: 'notes', type: 'textarea', wide: 1 });
  crudForm({ table: 'stock_movements', single: 'mv_' + kind, size: 'sm', fields: f,
    validate: p => (kind !== 'adjustment' && p.quantity <= 0 ? 'err_amount' : null),
    beforeSave: p => { p.kind = kind; p.material_id = mat.id; if (!p.supplier_id) p.supplier_id = null; } }, null, reload);
}
async function stockHistory(m) {
  const rows = await act(() => Q(sb.from('stock_movements').select('*, suppliers(name)').eq('material_id', m.id).order('created_at', { ascending: false }).limit(500)));
  if (!rows || rows === true) return;
  const canCost = hasRole(FIN);
  const cols = [{ h: t('date'), f: r => fmtDate(r.moved_on) }, { h: t('type'), f: r => esc(t('mv_' + r.kind)) },
    { h: t('quantity'), cls: 'num', f: r => `${r.kind === 'usage' ? '−' : r.kind === 'purchase' ? '+' : '='}${Number(r.quantity)} ${esc(m.unit)}` }]
    .concat(canCost ? [{ h: t('unit_cost'), cls: 'num', f: r => r.kind === 'purchase' ? fmtMoney(r.unit_cost) : '—' }, { h: t('supplier'), f: r => esc(r.suppliers ? r.suppliers.name : '—') }] : [])
    .concat([{ h: t('notes'), f: r => esc(r.note || '') }]);
  modal(m.name + ' — ' + t('stock_history'), tableHTML(cols, rows), { size: 'lg' });
}
VIEWS.inventory = async () => {
  const c = cfgMaterials();
  await crudList(c);
};

/* ----- employee tasks ----- */
const cfgTasks = () => ({
  key: 'tasks', single: 'task', table: 'tasks', w: MGR, d: MGR, order: ['created_at', false], search: ['title', 'description'], lookups: ['profiles'], after: () => lookup('profiles'),
  filter: { k: 'status', label: 'status', opts: ['todo', 'doing', 'done'].map(k => [k, t('ts_' + k)]) },
  fields: () => [{ k: 'title', l: 'title', req: 1, wide: 1 }, { k: 'assigned_to', l: 'assigned_to', type: 'select', blank: 1, opts: (S.lookups.profiles || []).filter(p => p.is_active).map(p => [p.id, p.full_name]) },
    { k: 'deadline', l: 'deadline', type: 'date' }, { k: 'status', l: 'status', type: 'select', opts: ['todo', 'doing', 'done'].map(k => [k, t('ts_' + k)]) },
    { k: 'description', l: 'description', type: 'textarea', wide: 1 }],
  beforeSave: p => { p.done_at = p.status === 'done' ? new Date().toISOString() : null; },
  cols: [{ h: t('title'), f: r => `<b>${esc(r.title)}</b><div class="muted sm">${esc(r.description || '')}</div>` }, { h: t('assigned_to'), f: r => esc(profName(r.assigned_to)) },
    { h: t('deadline'), f: r => { const late = r.deadline && r.deadline < today() && r.status !== 'done'; return `<span class="${late ? 'neg' : ''}">${fmtDate(r.deadline)}</span>`; } },
    { h: t('status'), f: r => badge('ts', r.status) }],
  actions: ['todo', 'doing', 'done'].map(s => ({ n: 's_' + s, icon: s === 'done' ? 'check' : s === 'doing' ? 'tool' : 'refresh', l: 'ts_' + s, show: r => r.status !== s,
    fn: async (r, reload) => { if (await act(async () => { await Q(sb.from('tasks').update({ status: s, done_at: s === 'done' ? new Date().toISOString() : null }).eq('id', r.id)); }, 'saved')) reload(); } }))
});
VIEWS.tasks = async () => { await lookup('profiles'); const c = cfgTasks(); if (!hasRole(MGR)) { c.w = []; c.noAdd = true; } await crudList(c); };

/* =====================================================================
   CUSTOMER PROFILE
   ===================================================================== */
VIEWS.customer = async id => {
  const [c, fin] = await Promise.all([Q(sb.from('customers').select('*').eq('id', id).maybeSingle()), loadFin(true)]);
  if (!c) { $('#view').innerHTML = emptyState('alert', 'not_found'); return; }
  const agr = fin.agr.filter(a => a.customer_id === id), pay = fin.pay.filter(p => p.customer_id === id);
  const live = agr.filter(a => a.status !== 'cancelled');
  const total = live.reduce((s, a) => s + Number(a.total), 0), paid = pay.reduce((s, p) => s + Number(p.amount), 0), bal = live.reduce((s, a) => s + a._bal, 0);
  const canW = hasRole(['owner', 'admin', 'sales']);
  $('#view').innerHTML = pageHead(c.full_name, `<a class="btn" href="#/customers">${esc(t('back'))}</a>` + (canW ? btn('edit', 'edit', t('edit')) + `<a class="btn primary" href="#/agreement-new/${esc(id)}">${ic('plus')}<span>${esc(t('new_agreement'))}</span></a>` : ''),
    `${ic('phone', 'sm')} ${esc(c.phone)}${c.phone2 ? ' · ' + esc(c.phone2) : ''}${c.address ? ' · ' + esc(c.address) : ''} · ${esc(t('registered'))}: ${fmtDate(c.created_at)}`) +
    (c.notes ? `<div class="card note-card">${esc(c.notes)}</div>` : '') +
    `<div class="kpis"><div class="kpi"><span>${esc(t('total_agreements'))}</span><b>${agr.length}</b></div><div class="kpi"><span>${esc(t('total_sales'))}</span><b>${fmtMoney(total)}</b></div>
     <div class="kpi"><span>${esc(t('total_received'))}</span><b>${fmtMoney(paid)}</b></div><div class="kpi ${bal > 0.005 ? 'warn' : ''}"><span>${esc(t('outstanding'))}</span><b>${fmtMoney(bal)}</b></div></div>
     <div class="card"><h3>${esc(t('agreement_history'))}</h3>${tableHTML([
      { h: t('agreement_no'), f: a => `<a href="#/agreement/${esc(a.id)}"><b>${esc(a.agreement_no)}</b></a>` }, { h: t('date'), f: a => fmtDate(a.agreement_date) },
      { h: t('total'), cls: 'num', f: a => fmtMoney(a.total) }, { h: t('paid'), cls: 'num', f: a => fmtMoney(a._paid) }, { h: t('balance'), cls: 'num', f: a => fmtMoney(a._bal) }, { h: t('status'), f: a => badge('st', a.status) }], agr)}</div>
     <div class="card"><h3>${esc(t('payment_history'))}</h3>${tableHTML([
      { h: t('receipt_no'), f: p => `<a href="#" data-act="rcpt" data-id="${esc(p.id)}">${esc(p.receipt_no)}</a>` }, { h: t('date'), f: p => fmtDate(p.paid_on) }, { h: t('agreement_no'), f: p => esc(p.agreements ? p.agreements.agreement_no : '') },
      { h: t('payment_method'), f: p => esc(methodLabel(p.method)) }, { h: t('amount'), cls: 'num', f: p => fmtMoney(p.amount) }], pay)}</div>`;
  bindActs($('#view'), { edit: () => crudForm(cfgCustomers(), c, () => route()), rcpt: pid => openReceipt(pid) });
};

/* =====================================================================
   AGREEMENTS
   ===================================================================== */
const STATUSES = ['pending', 'approved', 'in_production', 'ready', 'delivered', 'completed', 'cancelled'];
const STATUS_ALLOWED = {
  owner: STATUSES, admin: STATUSES, sales: ['pending', 'approved', 'cancelled'], accountant: ['completed'], production: ['in_production', 'ready'], delivery: ['delivered']
};
const canEditAgr = a => hasRole(MGR) || (role() === 'sales' && ['pending', 'approved'].includes(a.status));
const isUUID = s => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s || '');

VIEWS.agreements = async () => {
  const fin = await loadFin(true);
  const canNew = hasRole(['owner', 'admin', 'sales']);
  let q = '', st = '', from = '', to = '';
  $('#view').innerHTML = pageHead(t('nav_agreements'), btn('export', 'download', t('export_csv')) + (canNew ? `<a class="btn primary" href="#/agreement-new">${ic('plus')}<span>${esc(t('new_agreement'))}</span></a>` : '')) +
    `<div class="card"><div class="toolbar"><div class="search">${ic('search')}<input type="search" id="q" placeholder="${esc(t('search_agreements'))}"></div>
     <select id="st"><option value="">${esc(t('status'))}: ${esc(t('all'))}</option>${STATUSES.map(s => `<option value="${s}">${esc(t('st_' + s))}</option>`).join('')}</select>
     <label class="inline-date"><span>${esc(t('from'))}</span><input type="date" id="df"></label><label class="inline-date"><span>${esc(t('to'))}</span><input type="date" id="dt"></label>
     <span class="count" id="cnt"></span></div><div id="box"></div></div>`;
  let list = [];
  const cols = [
    { h: t('agreement_no'), f: a => `<a href="#/agreement/${esc(a.id)}"><b>${esc(a.agreement_no)}</b></a>` },
    { h: t('customer'), f: a => `${esc(a.customers ? a.customers.full_name : '—')}<div class="muted sm">${esc(a.customers ? a.customers.phone : '')}</div>` },
    { h: t('date'), f: a => fmtDate(a.agreement_date) }, { h: t('expected_delivery'), f: a => fmtDate(a.expected_delivery) },
    { h: t('total'), cls: 'num', f: a => fmtMoney(a.total) }, { h: t('paid'), cls: 'num', f: a => fmtMoney(a._paid) },
    { h: t('balance'), cls: 'num', f: a => `<span class="${a._bal > 0.005 && a.status !== 'cancelled' ? 'neg' : ''}">${fmtMoney(a._bal)}</span>` },
    { h: t('status'), f: a => badge('st', a.status) },
    { h: t('actions'), cls: 'acts', f: a => `<div class="row-acts">${ib('view', 'eye', t('view'), a.id)}${canEditAgr(a) ? ib('edit', 'edit', t('edit'), a.id) : ''}${ib('print', 'printer', t('print'), a.id)}${a.status !== 'cancelled' && a._bal > 0.005 ? ib('pay', 'card', t('record_payment'), a.id) : ''}</div>` }
  ];
  const draw = () => {
    const ql = q.toLowerCase();
    list = fin.agr.filter(a => (!st || a.status === st) && (!from || a.agreement_date >= from) && (!to || a.agreement_date <= to) &&
      (!ql || a.agreement_no.toLowerCase().includes(ql) || (a.customers && (a.customers.full_name.toLowerCase().includes(ql) || a.customers.phone.includes(ql)))));
    $('#cnt').textContent = t('n_records', list.length);
    $('#box').innerHTML = tableHTML(cols, list, 'no_agreements');
  };
  $('#q').oninput = debounce(e => { q = e.target.value; draw(); }, 120);
  $('#st').onchange = e => { st = e.target.value; draw(); };
  $('#df').onchange = e => { from = e.target.value; draw(); };
  $('#dt').onchange = e => { to = e.target.value; draw(); };
  bindActs($('#view'), {
    view: id => go('agreement/' + id), edit: id => go('agreement-edit/' + id), print: id => openAgreementDoc(id, 'agreement'),
    pay: id => payForm(id, () => VIEWS.agreements()),
    export: () => exportCSV('agreements', cols.slice(0, 8).map(c => c.h), list.map(a => cols.slice(0, 8).map(c => c.f(a))))
  });
  draw();
};

/* ---------- agreement form (create / edit) ---------- */
function itemRowHTML(it, prods) {
  return `<div class="item" data-item>
   <div class="item-top"><select data-f="product_id" aria-label="${esc(t('product'))}"><option value="">${esc(t('custom_item'))}</option>${prods.map(p => `<option value="${esc(p.id)}" ${p.id === it.product_id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>
   <button type="button" class="icon-btn danger" data-act="rm" aria-label="${esc(t('remove'))}">${ic('trash')}</button></div>
   <div class="item-grid">
    <label class="fld wide"><span>${esc(t('product_description'))} *</span><input data-f="description" value="${esc(it.description || '')}" maxlength="300"></label>
    <label class="fld"><span>${esc(t('quantity'))}</span><input data-f="quantity" type="number" min="0.01" step="0.01" value="${esc(it.quantity ?? 1)}" inputmode="decimal"></label>
    <label class="fld"><span>${esc(t('unit_price'))}</span><input data-f="unit_price" type="number" min="0" step="0.01" value="${esc(it.unit_price ?? '')}" inputmode="decimal"></label>
    <label class="fld"><span>${esc(t('measurements'))}</span><input data-f="measurements" value="${esc(it.measurements || '')}"></label>
    <label class="fld"><span>${esc(t('material'))}</span><input data-f="material" value="${esc(it.material || '')}"></label>
    <label class="fld"><span>${esc(t('color'))}</span><input data-f="color" value="${esc(it.color || '')}"></label>
    <div class="fld line-total"><span>${esc(t('item_total'))}</span><b data-lt>0.00</b></div></div></div>`;
}
async function agreementForm(id, preCustomer) {
  if (!hasRole(['owner', 'admin', 'sales'])) { $('#view').innerHTML = emptyState('lock', 'err_perm'); return; }
  const [custs, prods] = await Promise.all([lookup('customers'), lookup('products')]);
  let a = null, items = [{ quantity: 1 }];
  if (id) {
    if (!isUUID(id)) return go('agreements');
    a = await Q(sb.from('agreements').select('*').eq('id', id).maybeSingle());
    if (!a) { $('#view').innerHTML = emptyState('alert', 'not_found'); return; }
    if (!canEditAgr(a)) { $('#view').innerHTML = emptyState('lock', 'err_locked'); return; }
    items = await Q(sb.from('agreement_items').select('*').eq('agreement_id', id).order('position'));
  }
  const oldIds = items.filter(i => i.id).map(i => i.id);
  const custOpts = (sel, q = '') => `<option value="">— ${esc(t('select_customer'))} —</option>` + custs.filter(c => c.id === sel || custMatches(c, q)).map(c => `<option value="${esc(c.id)}" ${c.id === sel ? 'selected' : ''}>${esc(custLabel(c))}</option>`).join('');
  const v = $('#view');
  v.innerHTML = pageHead(t(a ? 'edit_agreement' : 'new_agreement') + (a ? ' — ' + a.agreement_no : ''), `<a class="btn" href="#/${a ? 'agreement/' + esc(id) : 'agreements'}">${esc(t('cancel'))}</a>`) +
    `<form id="agrForm" class="agr-form" novalidate>
     <div class="card"><h3>${esc(t('customer_info'))}</h3>
       <div class="search cust-search">${ic('search')}<input type="search" id="custQ" placeholder="${esc(t('search_customer_hint'))}" autocomplete="off"></div>
       <div class="fld"><span>${esc(t('customer'))} <b class="req">*</b></span><div class="with-btn"><select id="cust" required>${custOpts(a ? a.customer_id : preCustomer)}</select>
         <button type="button" class="btn" id="newCust">${ic('plus')}<span>${esc(t('new'))}</span></button><button type="button" class="btn" id="editCust" disabled>${ic('edit')}<span>${esc(t('edit'))}</span></button></div></div>
       <div id="custCard" class="cust-card"></div></div>
     <div class="card"><h3>${esc(t('agreement_info'))}</h3><div class="grid3">
       <label class="fld"><span>${esc(t('agreement_no'))}</span><input value="${esc(a ? a.agreement_no : t('auto_generated'))}" disabled></label>
       <label class="fld"><span>${esc(t('agreement_date'))} *</span><input type="date" id="adate" value="${esc(a ? a.agreement_date : today())}" required></label>
       <label class="fld"><span>${esc(t('expected_delivery'))}</span><input type="date" id="edate" value="${esc(a ? a.expected_delivery || '' : '')}"></label></div></div>
     <div class="card"><div class="card-h"><h3>${esc(t('furniture_items'))}</h3><button type="button" class="btn" data-act="add">${ic('plus')}<span>${esc(t('add_item'))}</span></button></div>
       <div id="items">${items.map(i => itemRowHTML(i, prods)).join('')}</div></div>
     <div class="grid2">
      <div class="card"><h3>${esc(t('notes'))}</h3>
        <label class="fld"><span>${esc(t('additional_notes'))} <small>(${esc(t('visible_customer'))})</small></span><textarea id="notes" rows="3">${esc(a ? a.notes || '' : '')}</textarea></label>
        <label class="fld"><span>${esc(t('staff_notes'))} <small>(${esc(t('staff_only'))})</small></span><textarea id="snotes" rows="2">${esc(a ? a.staff_notes || '' : '')}</textarea></label>
        <label class="fld"><span>${esc(t('terms'))}</span><textarea id="terms" rows="6">${esc(a ? a.terms || '' : (S.settings.terms || ''))}</textarea></label></div>
      <div class="card sums"><h3>${esc(t('summary'))}</h3>
        <div class="sum-row"><span>${esc(t('subtotal'))}</span><b id="sSub">0.00</b></div>
        <label class="sum-row"><span>${esc(t('discount'))}</span><input type="number" id="disc" min="0" step="0.01" value="${esc(a ? a.discount : 0)}" inputmode="decimal"></label>
        <div class="sum-row big"><span>${esc(t('total'))}</span><b id="sTot">0.00</b></div>
        ${a ? '' : `<label class="sum-row"><span>${esc(t('advance_payment'))}</span><input type="number" id="adv" min="0" step="0.01" value="0" inputmode="decimal"></label>
        <label class="sum-row"><span>${esc(t('payment_method'))}</span><select id="advm">${methodOpts().map(o => `<option value="${o[0]}">${esc(o[1])}</option>`).join('')}</select></label>
        <div class="sum-row"><span>${esc(t('remaining_balance'))}</span><b id="sBal">0.00</b></div>`}
        <p class="muted sm">${esc(t('currency'))}: ${esc(cur())}</p>
        <button class="btn primary block" type="submit">${esc(t('save_agreement'))}</button></div></div></form>`;

  const itemsBox = $('#items');
  const readItems = () => $$('[data-item]', itemsBox).map((row, i) => {
    const g = k => row.querySelector(`[data-f="${k}"]`).value;
    return { product_id: g('product_id') || null, description: g('description').trim(), quantity: num(g('quantity')), unit_price: num(g('unit_price')),
      measurements: g('measurements').trim() || null, material: g('material').trim() || null, color: g('color').trim() || null, position: i };
  });
  const recalc = () => {
    let sub = 0;
    $$('[data-item]', itemsBox).forEach(row => {
      const q = num(row.querySelector('[data-f=quantity]').value), p = num(row.querySelector('[data-f=unit_price]').value), lt = r2(q * p);
      row.querySelector('[data-lt]').textContent = fmtMoney(lt); sub += lt;
    });
    const disc = num($('#disc').value), tot = Math.max(0, r2(sub - disc));
    $('#sSub').textContent = fmtMoney(sub); $('#sTot').textContent = fmtMoney(tot);
    if ($('#adv')) $('#sBal').textContent = fmtMoney(Math.max(0, tot - num($('#adv').value)));
    return { sub: r2(sub), disc, tot };
  };
  const showCust = () => {
    const c = custs.find(x => x.id === $('#cust').value);
    $('#custCard').innerHTML = custSummaryHTML(c); $('#editCust').disabled = !c;
  };
  itemsBox.addEventListener('input', recalc);
  itemsBox.addEventListener('change', e => {
    if (e.target.dataset.f !== 'product_id') return;
    const p = prods.find(x => x.id === e.target.value), row = e.target.closest('[data-item]');
    if (p) {
      const set = (k, val) => { row.querySelector(`[data-f="${k}"]`).value = val ?? ''; };
      set('description', p.name + (p.description ? ' — ' + p.description : '')); set('unit_price', p.price); set('measurements', p.dimensions); set('material', p.material);
      recalc();
    }
  });
  bindActs(v, {
    add: () => { itemsBox.insertAdjacentHTML('beforeend', itemRowHTML({ quantity: 1 }, prods)); recalc(); },
    rm: (_, b) => { if ($$('[data-item]', itemsBox).length > 1) { b.closest('[data-item]').remove(); recalc(); } else toast(t('err_one_item'), 'warn'); }
  });
  $('#cust').onchange = showCust;
  ['disc', 'adv'].forEach(k => { if ($('#' + k)) $('#' + k).oninput = recalc; });
  const afterCust = async saved => {
    const fresh = await lookup('customers'); custs.splice(0, custs.length, ...fresh);
    $('#custQ').value = ''; $('#cust').innerHTML = custOpts(saved.id); showCust();
  };
  $('#newCust').onclick = () => customerModal(null, afterCust);
  $('#editCust').onclick = () => { const c = custs.find(x => x.id === $('#cust').value); if (c) customerModal(c, afterCust); };
  $('#custQ').oninput = debounce(e => { $('#cust').innerHTML = custOpts($('#cust').value, e.target.value); showCust(); }, 120);
  showCust(); recalc();

  $('#agrForm').onsubmit = async e => {
    e.preventDefault();
    const customer_id = $('#cust').value; if (!customer_id) return toast(t('err_customer'), 'err');
    const its = readItems().filter(i => i.description || i.unit_price > 0);
    if (!its.length) return toast(t('err_one_item'), 'err');
    if (its.some(i => !i.description)) return toast(t('err_item_desc'), 'err');
    if (its.some(i => i.quantity <= 0 || i.unit_price < 0)) return toast(t('err_item_num'), 'err');
    const { sub, disc, tot } = recalc();
    if (disc < 0 || disc > sub) return toast(t('err_discount'), 'err');
    const adv = a ? 0 : num($('#adv').value);
    if (adv < 0 || adv > tot + 0.001) return toast(t('err_advance'), 'err');
    const payload = { customer_id, agreement_date: $('#adate').value, expected_delivery: $('#edate').value || null, discount: disc,
      notes: $('#notes').value.trim() || null, staff_notes: $('#snotes').value.trim() || null, terms: $('#terms').value.trim() || null };
    if (!payload.agreement_date) return toast(t('err_date'), 'err');
    if (payload.expected_delivery && payload.expected_delivery < payload.agreement_date) return toast(t('err_delivery_date'), 'err');
    const res = await act(async () => {
      let aid = id;
      if (a) await Q(sb.from('agreements').update(payload).eq('id', id));
      else aid = (await Q(sb.from('agreements').insert(payload).select('id').single())).id;
      // insert the new lines first, then remove the old ones, so a failure never leaves an agreement without items
      await Q(sb.from('agreement_items').insert(its.map(i => ({ ...i, agreement_id: aid }))));
      if (oldIds.length) await Q(sb.from('agreement_items').delete().in('id', oldIds));
      if (adv > 0) {
        try { await Q(sb.from('payments').insert({ agreement_id: aid, customer_id, amount: adv, paid_on: payload.agreement_date, method: $('#advm').value, is_advance: true, notes: t('advance_payment') })); }
        catch (pe) { toast(t('adv_failed') + ' ' + errText(pe), 'warn', 9000); }
      }
      return aid;
    }, 'saved');
    if (res && res !== true) { invalidate(); go('agreement/' + res); }
  };
}
VIEWS['agreement-new'] = id => agreementForm(null, id);
VIEWS['agreement-edit'] = id => agreementForm(id);

/* ---------- agreement detail ---------- */
function auditLine(r) {
  const d = r.details || {};
  if (r.table_name === 'agreements') {
    if (r.action === 'INSERT') return t('h_created');
    if (r.action === 'UPDATE') {
      const ks = Object.keys(d).filter(k => !['updated_at', 'subtotal', 'total'].includes(k));
      return ks.map(k => k === 'status' ? `${t('status')} → ${t('st_' + d.status)}` : k === 'public_token' ? t('h_token_changed') : k === 'token_revoked' ? t('h_token_revoked') : t('h_edited') + ' ' + k).join(', ') || t('h_edited');
    }
  }
  if (r.table_name === 'payments') return `${t(r.action === 'INSERT' ? 'h_payment' : 'h_payment_deleted')} ${d.receipt_no || ''} · ${fmtMoney(d.amount)}`;
  return r.table_name + ' ' + r.action;
}
VIEWS.agreement = async id => {
  if (!isUUID(id)) return go('agreements');
  const [a, items, fin, dels, tasks] = await Promise.all([
    Q(sb.from('agreements').select('*, customers(*)').eq('id', id).maybeSingle()),
    Q(sb.from('agreement_items').select('*').eq('agreement_id', id).order('position')),
    loadFin(true),
    Q(sb.from('deliveries').select('*').eq('agreement_id', id).order('created_at', { ascending: false })).catch(() => []),
    Q(sb.from('production_tasks').select('*').eq('agreement_id', id).order('created_at')).catch(() => [])
  ]);
  if (!a) { $('#view').innerHTML = emptyState('alert', 'not_found'); return; }
  const pays = fin.pay.filter(p => p.agreement_id === id).slice().reverse();
  const paid = pays.reduce((s, p) => s + Number(p.amount), 0), bal = r2(Number(a.total) - paid), pct = a.total > 0 ? Math.min(100, Math.round(paid / a.total * 100)) : 0;
  let hist = [];
  if (hasRole(MGR)) {
    await lookup('profiles');
    hist = (await Q(sb.from('audit_logs').select('*').or(`record_id.eq.${id},details->>agreement_id.eq.${id}`).order('created_at', { ascending: false }).limit(150)).catch(() => []))
      .filter(r => r.table_name === 'agreements' || r.table_name === 'payments');
  }
  const link = portalLink(a.public_token);
  const allowed = STATUS_ALLOWED[role()] || [];
  const canCancel = !['cancelled', 'completed'].includes(a.status) && hasRole(['owner', 'admin', 'sales']);
  const canPay = a.status !== 'cancelled' && bal > 0.005 && hasRole(['owner', 'admin', 'accountant', 'sales']);
  const canTok = hasRole(['owner', 'admin', 'sales']);
  $('#view').innerHTML = pageHead(a.agreement_no, `<a class="btn" href="#/agreements">${esc(t('back'))}</a>` + (canEditAgr(a) ? `<a class="btn" href="#/agreement-edit/${esc(id)}">${ic('edit')}<span>${esc(t('edit'))}</span></a>` : '') +
    btn('doc', 'printer', t('print_agreement')) + btn('inv', 'file', t('invoice')) + (canCancel ? btn('cancel', 'x', t('cancel_agreement'), '', 'danger') : ''),
    `${badge('st', a.status)} · ${esc(t('agreement_date'))}: ${fmtDate(a.agreement_date)}`) +
    `<div class="grid2 top"><div class="card"><h3>${esc(t('customer'))}</h3>
       <p><b><a href="#/customer/${esc(a.customer_id)}">${esc(a.customers.full_name)}</a></b></p><p>${ic('phone', 'sm')} ${esc(a.customers.phone)}${a.customers.phone2 ? ' · ' + esc(a.customers.phone2) : ''}</p><p>${esc(a.customers.address || '')}</p><p><span class="badge b-ct-${ctypeOf(a.customers)}">${esc(t('ct_' + ctypeOf(a.customers)))}</span></p>${custMoreHTML(a.customers)}
       <hr><p><span class="muted">${esc(t('expected_delivery'))}:</span> <b>${fmtDate(a.expected_delivery)}</b></p>
       ${a.notes ? `<p><span class="muted">${esc(t('additional_notes'))}:</span><br>${esc(a.notes)}</p>` : ''}
       ${a.staff_notes ? `<p class="staff-note"><span class="muted">${esc(t('staff_notes'))}:</span><br>${esc(a.staff_notes)}</p>` : ''}
       ${allowed.length ? `<hr><div class="status-ctl"><select id="stSel">${allowed.map(s => `<option value="${s}" ${s === a.status ? 'selected' : ''}>${esc(t('st_' + s))}</option>`).join('')}${allowed.includes(a.status) ? '' : `<option value="" selected disabled>${esc(t('st_' + a.status))}</option>`}</select>${btn('setst', 'check', t('update_status'), '', 'primary')}</div>` : ''}</div>
     <div class="card"><h3>${esc(t('payment_progress'))}</h3>
       <div class="progress"><div style="width:${pct}%"></div></div><p class="muted sm">${pct}%</p>
       <div class="sum-row"><span>${esc(t('subtotal'))}</span><b>${fmtMoney(a.subtotal)}</b></div>
       <div class="sum-row"><span>${esc(t('discount'))}</span><b>− ${fmtMoney(a.discount)}</b></div>
       <div class="sum-row big"><span>${esc(t('total'))}</span><b>${fmtMoney(a.total)}</b></div>
       <div class="sum-row"><span>${esc(t('paid'))}</span><b class="pos">${fmtMoney(paid)}</b></div>
       <div class="sum-row big"><span>${esc(t('remaining_balance'))}</span><b class="${bal > 0.005 ? 'neg' : 'pos'}">${fmtMoney(bal)}</b></div>
       ${canPay ? btn('pay', 'card', t('record_payment'), '', 'primary block') : ''}</div></div>
     <div class="card"><h3>${esc(t('furniture_items'))}</h3>${tableHTML([
      { h: '#', f: i => items.indexOf(i) + 1 }, { h: t('product_description'), f: i => `<b>${esc(i.description)}</b>` }, { h: t('measurements'), f: i => esc(i.measurements || '—') },
      { h: t('material'), f: i => esc(i.material || '—') }, { h: t('color'), f: i => esc(i.color || '—') }, { h: t('quantity'), cls: 'num', f: i => Number(i.quantity) },
      { h: t('unit_price'), cls: 'num', f: i => fmtMoney(i.unit_price) }, { h: t('item_total'), cls: 'num', f: i => fmtMoney(i.line_total) }], items)}</div>
     <div class="card"><h3>${esc(t('payment_history'))}</h3>${tableHTML([
      { h: t('receipt_no'), f: p => `<a href="#" data-act="rcpt" data-id="${esc(p.id)}">${esc(p.receipt_no)}</a>` }, { h: t('date'), f: p => fmtDate(p.paid_on) }, { h: t('payment_method'), f: p => esc(methodLabel(p.method)) },
      { h: t('reference'), f: p => esc(p.reference || '—') }, { h: t('amount'), cls: 'num', f: p => fmtMoney(p.amount) }, { h: t('remaining_balance'), cls: 'num', f: p => fmtMoney(p.remaining_balance) },
      { h: t('actions'), cls: 'acts', f: p => ib('rcpt', 'printer', t('receipt'), p.id) }], pays, 'no_payments')}</div>
     ${(dels.length || tasks.length) ? `<div class="card"><h3>${esc(t('production_delivery'))}</h3>${tasks.map(x => `<p>${ic('tool', 'sm')} ${esc(x.title)} — ${badge('ps', x.status)}</p>`).join('')}${dels.map(x => `<p>${ic('truck', 'sm')} ${badge('ds', x.status)} ${fmtDate(x.scheduled_date)}</p>`).join('')}</div>` : ''}
     <div class="card qr-card"><h3>${esc(t('qr_portal'))}</h3><div class="qr-wrap">
       <div class="qr-box" id="qrBox">${a.token_revoked ? `<div class="qr-off">${ic('lock')}<span>${esc(t('link_revoked'))}</span></div>` : ''}</div>
       <div class="qr-info"><p class="muted sm">${esc(t('qr_help'))}</p>${a.token_revoked ? '' : `<input class="link-in" readonly value="${esc(link)}" id="linkIn">`}
        <div class="row-acts wrap">${a.token_revoked ? '' : btn('copy', 'copy', t('copy_link')) + `<a class="btn" target="_blank" rel="noopener" href="${esc(link)}">${ic('globe')}<span>${esc(t('open_portal'))}</span></a>` + btn('qrprint', 'printer', t('print_qr'))}
        ${canTok ? btn('regen', 'refresh', t(a.token_revoked ? 'restore_link' : 'regen_link')) + (a.token_revoked ? '' : btn('revoke', 'lock', t('revoke_link'), '', 'danger')) : ''}</div></div></div></div>
     ${hist.length ? `<div class="card"><h3>${esc(t('agreement_history'))}</h3><ul class="timeline">${hist.map(r => `<li><span class="muted sm">${fmtDateTime(r.created_at)} · ${esc(profName(r.user_id))}</span><div>${esc(auditLine(r))}</div></li>`).join('')}</ul></div>` : ''}`;
  if (!a.token_revoked) qrDataURL(link, 180).then(u => { const b = $('#qrBox'); if (b && u) b.innerHTML = `<img src="${u}" alt="QR" width="180" height="180">`; });
  const reloadMe = () => { invalidate(); VIEWS.agreement(id); };
  bindActs($('#view'), {
    doc: () => openAgreementDoc(id, 'agreement'), inv: () => openAgreementDoc(id, 'invoice'), rcpt: pid => openReceipt(pid),
    pay: () => payForm(id, reloadMe),
    copy: async () => { try { await navigator.clipboard.writeText(link); toast(t('copied')); } catch (e) { $('#linkIn').select(); document.execCommand('copy'); toast(t('copied')); } },
    qrprint: async () => { const u = await qrDataURL(link, 300); printHTML(`<div class="doc qr-print">${bizHead('qr_portal', [['agreement_no', esc(a.agreement_no)]])}<div class="qr-center"><img src="${u}" width="300" height="300" alt="QR"><p>${esc(t('scan_to_track'))}</p></div></div>`); },
    setst: async () => { const s = $('#stSel').value; if (!s || s === a.status) return; if (s === 'cancelled' && !(await confirmBox(t('confirm_cancel_agreement')))) return; if (await act(async () => { await Q(sb.rpc('set_agreement_status', { p_id: id, p_status: s })); }, 'saved')) reloadMe(); },
    cancel: async () => { if (await confirmBox(t('confirm_cancel_agreement'))) if (await act(async () => { await Q(sb.rpc('set_agreement_status', { p_id: id, p_status: 'cancelled' })); }, 'saved')) reloadMe(); },
    regen: async () => { if (await confirmBox(t('confirm_regen'), { danger: false })) if (await act(async () => { await Q(sb.rpc('rotate_public_token', { p_id: id, p_revoke: false })); }, 'saved')) reloadMe(); },
    revoke: async () => { if (await confirmBox(t('confirm_revoke'))) if (await act(async () => { await Q(sb.rpc('rotate_public_token', { p_id: id, p_revoke: true })); }, 'saved')) reloadMe(); }
  });
};

/* =====================================================================
   PRINTABLE DOCUMENTS (agreement, invoice, receipt)
   ===================================================================== */
function bizHead(titleKey, meta) {
  const s = S.settings || {};
  return `<div class="doc-head"><div class="doc-biz">${s.logo_url ? `<img src="${esc(s.logo_url)}" crossorigin="anonymous" alt="">` : ''}<div><div class="doc-name">${esc(s.business_name)}</div>
    <div class="doc-sm">${esc(s.address || '')}</div><div class="doc-sm">${[s.phone, s.whatsapp && 'WhatsApp ' + s.whatsapp, s.email].filter(Boolean).map(esc).join(' · ')}</div></div></div>
    <div class="doc-title"><h1>${esc(t(titleKey))}</h1>${meta.map(([k, v]) => `<div><span>${esc(t(k))}:</span> <b>${v}</b></div>`).join('')}</div></div>`;
}
function sigBlock(left) {
  const s = S.settings || {};
  return `<div class="doc-sign"><div><div class="line"></div><span>${esc(left)}</span></div><div><div class="line"></div><span>${esc(s.signature_name || t('authorized_signature'))}</span>${s.signature_title ? `<small>${esc(s.signature_title)}</small>` : ''}</div></div>`;
}
const docWrap = inner => `<div class="doc" style="--accent:${esc((S.settings && S.settings.invoice_color) || '#8a5a2b')}">${inner}</div>`;
function itemsTable(items) {
  return `<table class="doc-tbl"><thead><tr><th>#</th><th>${esc(t('product_description'))}</th><th>${esc(t('measurements'))}</th><th>${esc(t('material'))}</th><th>${esc(t('color'))}</th><th class="r">${esc(t('quantity'))}</th><th class="r">${esc(t('unit_price'))}</th><th class="r">${esc(t('item_total'))}</th></tr></thead><tbody>${
    items.map((i, n) => `<tr><td>${n + 1}</td><td>${esc(i.description)}</td><td>${esc(i.measurements || '')}</td><td>${esc(i.material || '')}</td><td>${esc(i.color || '')}</td><td class="r">${Number(i.quantity)}</td><td class="r">${fmtMoney(i.unit_price)}</td><td class="r">${fmtMoney(i.line_total)}</td></tr>`).join('')}</tbody></table>`;
}
async function openAgreementDoc(id, type) {
  const r = await act(async () => {
    const [a, items, fin] = await Promise.all([Q(sb.from('agreements').select('*, customers(*)').eq('id', id).single()), Q(sb.from('agreement_items').select('*').eq('agreement_id', id).order('position')), loadFin(true)]);
    const pays = fin.pay.filter(p => p.agreement_id === id).slice().reverse();
    const qr = !a.token_revoked ? await qrDataURL(portalLink(a.public_token), 160) : '';
    return { a, items, pays, qr };
  });
  if (!r || r === true) return;
  const paid = r.pays.reduce((s, p) => s + Number(p.amount), 0);
  if (type === 'invoice') showDoc(t('invoice') + ' — ' + r.a.agreement_no, c => docInvoice(r.a, r.items, r.pays, c), 'Invoice-' + r.a.agreement_no + '.pdf');
  else showDoc(t('agreement_doc') + ' — ' + r.a.agreement_no, c => docAgreement(r.a, r.items, paid, r.qr, c, r.pays), 'Agreement-' + r.a.agreement_no + '.pdf');
}
async function openReceipt(pid) {
  let fin = await loadFin(); let p = fin.pay.find(x => x.id === pid);
  if (!p) { fin = await loadFin(true); p = fin.pay.find(x => x.id === pid); }
  if (!p) return toast(t('not_found'), 'err');
  const a = fin.agr.find(x => x.id === p.agreement_id);
  const link = a && !a.token_revoked ? portalLink(a.public_token) : '';
  const qr = link ? await qrDataURL(link, 120) : '';
  const phone = digits(p.customers && p.customers.phone);
  const msg = t('wa_receipt', (p.customers && p.customers.full_name) || '', p.receipt_no, fmtMoney(p.amount).replace(/&amp;/g, '&'), fmtMoney(p.remaining_balance)) + (link ? '\n' + link : '');
  const extra = btn('share', 'share', t('share')) + (phone ? `<a class="btn" target="_blank" rel="noopener" href="https://wa.me/${phone}?text=${encodeURIComponent(msg)}">${ic('phone')}<span>WhatsApp</span></a>` : '');
  const m = showDoc(t('receipt') + ' — ' + p.receipt_no, c => docReceipt(p, a, qr, c), 'Receipt-' + p.receipt_no + '.pdf', extra);
  bindActs(m.el, { share: async () => { try { if (navigator.share) await navigator.share({ title: p.receipt_no, text: msg }); else { await navigator.clipboard.writeText(msg); toast(t('copied')); } } catch (e) { /* cancelled */ } } });
}

/* =====================================================================
   PAYMENTS, RECEIPTS, OUTSTANDING DEBTS
   ===================================================================== */
async function payForm(preId, done) {
  const fin = await loadFin(true);
  const open = fin.agr.filter(a => a.status !== 'cancelled' && a._bal > 0.005);
  if (!open.length) return toast(t('no_open_agreements'), 'warn');
  const m = modal(t('record_payment'), `<form class="form grid2" id="payF"><label class="fld wide"><span>${esc(t('agreement'))} *</span><select name="agreement_id" required>${
    open.map(a => `<option value="${esc(a.id)}" ${a.id === preId ? 'selected' : ''}>${esc(a.agreement_no)} — ${esc(a.customers ? a.customers.full_name : '')} (${esc(t('balance'))} ${fmtMoney(a._bal)})</option>`).join('')}</select></label>
    <div class="pay-info wide" id="payInfo"></div>
    <label class="fld"><span>${esc(t('amount'))} *</span><input name="amount" type="number" step="0.01" min="0.01" required inputmode="decimal"></label>
    <label class="fld"><span>${esc(t('payment_date'))} *</span><input name="paid_on" type="date" value="${today()}" required></label>
    <label class="fld"><span>${esc(t('payment_method'))}</span><select name="method">${methodOpts().map(o => `<option value="${o[0]}">${esc(o[1])}</option>`).join('')}</select></label>
    <label class="fld"><span>${esc(t('reference'))}</span><input name="reference" maxlength="80"></label>
    <label class="fld wide"><span>${esc(t('notes'))}</span><textarea name="notes" rows="2"></textarea></label>
    <div class="form-actions wide"><button type="button" class="btn" data-c2>${esc(t('cancel'))}</button><button class="btn primary">${esc(t('save_payment'))}</button></div></form>`, { size: 'md' });
  const f = $('#payF', m.el), cur_ = () => open.find(a => a.id === f.elements.agreement_id.value);
  const info = () => { const a = cur_(), amt = num(f.elements.amount.value); $('#payInfo', m.el).innerHTML = `${esc(t('total'))}: <b>${fmtMoney(a.total)}</b> · ${esc(t('paid'))}: <b>${fmtMoney(a._paid)}</b> · ${esc(t('balance'))}: <b>${fmtMoney(a._bal)}</b> → ${esc(t('after_payment'))}: <b>${fmtMoney(Math.max(0, a._bal - amt))}</b>`; };
  f.elements.agreement_id.onchange = info; f.elements.amount.oninput = info; info();
  $('[data-c2]', m.el).onclick = m.close;
  f.onsubmit = async e => {
    e.preventDefault(); const a = cur_(), amt = r2(num(f.elements.amount.value));
    if (amt <= 0) return toast(t('err_amount'), 'err');
    if (amt > a._bal + 0.001) return toast(t('err_overpay'), 'err');
    const row = await act(async () => Q(sb.from('payments').insert({ agreement_id: a.id, customer_id: a.customer_id, amount: amt, paid_on: f.elements.paid_on.value, method: f.elements.method.value,
      reference: f.elements.reference.value.trim() || null, notes: f.elements.notes.value.trim() || null, is_advance: a._paid === 0 }).select().single()), 'saved');
    if (row && row !== true) { m.close(); invalidate(); done && await done(); openReceipt(row.id); }
  };
}
VIEWS.payments = async () => {
  const fin = await loadFin(true);
  const canW = hasRole(['owner', 'admin', 'accountant', 'sales']);
  let q = '', mth = '', from = '', to = '', list = [];
  $('#view').innerHTML = pageHead(t('nav_payments'), btn('export', 'download', t('export_csv')) + (canW ? btn('add', 'plus', t('record_payment'), '', 'primary') : '')) +
    `<div class="card"><div class="toolbar"><div class="search">${ic('search')}<input type="search" id="q" placeholder="${esc(t('search_receipts'))}"></div>
     <select id="mth"><option value="">${esc(t('payment_method'))}: ${esc(t('all'))}</option>${methodOpts().map(o => `<option value="${o[0]}">${esc(o[1])}</option>`).join('')}</select>
     <label class="inline-date"><span>${esc(t('from'))}</span><input type="date" id="df"></label><label class="inline-date"><span>${esc(t('to'))}</span><input type="date" id="dt"></label><span class="count" id="cnt"></span></div>
     <div id="box"></div><div id="foot"></div></div>`;
  const cols = [{ h: t('receipt_no'), f: p => `<a href="#" data-act="rcpt" data-id="${esc(p.id)}"><b>${esc(p.receipt_no)}</b></a>` }, { h: t('date'), f: p => fmtDate(p.paid_on) },
    { h: t('customer'), f: p => esc(p.customers ? p.customers.full_name : '') }, { h: t('agreement_no'), f: p => p.agreements ? `<a href="#/agreement/${esc(p.agreement_id)}">${esc(p.agreements.agreement_no)}</a>` : '' },
    { h: t('payment_method'), f: p => esc(methodLabel(p.method)) }, { h: t('reference'), f: p => esc(p.reference || '—') },
    { h: t('amount'), cls: 'num', f: p => fmtMoney(p.amount) }, { h: t('remaining_balance'), cls: 'num', f: p => fmtMoney(p.remaining_balance) }, { h: t('actions'), cls: 'acts', f: p => ib('rcpt', 'printer', t('receipt'), p.id) }];
  const draw = () => {
    const ql = q.toLowerCase();
    list = fin.pay.filter(p => (!mth || p.method === mth) && (!from || p.paid_on >= from) && (!to || p.paid_on <= to) &&
      (!ql || p.receipt_no.toLowerCase().includes(ql) || (p.customers && p.customers.full_name.toLowerCase().includes(ql)) || (p.agreements && p.agreements.agreement_no.toLowerCase().includes(ql)) || (p.reference || '').toLowerCase().includes(ql)));
    $('#cnt').textContent = t('n_records', list.length); $('#box').innerHTML = tableHTML(cols, list, 'no_payments');
    $('#foot').innerHTML = `<div class="foot-total">${esc(t('total'))}: <b>${fmtMoney(list.reduce((s, p) => s + Number(p.amount), 0))}</b></div>`;
  };
  $('#q').oninput = debounce(e => { q = e.target.value; draw(); }, 120); $('#mth').onchange = e => { mth = e.target.value; draw(); };
  $('#df').onchange = e => { from = e.target.value; draw(); }; $('#dt').onchange = e => { to = e.target.value; draw(); };
  bindActs($('#view'), { rcpt: id => openReceipt(id), add: () => payForm(null, () => VIEWS.payments()), export: () => exportCSV('payments', cols.slice(0, 8).map(c => c.h), list.map(p => cols.slice(0, 8).map(c => c.f(p)))) });
  draw();
};
VIEWS.debts = async () => {
  const fin = await loadFin(true);
  const list = fin.agr.filter(a => a.status !== 'cancelled' && a._bal > 0.005).sort((x, y) => y._bal - x._bal);
  const total = list.reduce((s, a) => s + a._bal, 0);
  const wa = a => { const ph = digits(a.customers && a.customers.phone); if (!ph) return ''; const msg = t('wa_reminder', a.customers.full_name, a.agreement_no, fmtMoney(a._bal).replace(/&amp;/g, '&')); return `<a class="icon-btn" target="_blank" rel="noopener" title="WhatsApp" href="https://wa.me/${ph}?text=${encodeURIComponent(msg)}">${ic('phone')}</a>`; };
  const cols = [{ h: t('agreement_no'), f: a => `<a href="#/agreement/${esc(a.id)}"><b>${esc(a.agreement_no)}</b></a>` }, { h: t('customer'), f: a => `${esc(a.customers.full_name)}<div class="muted sm">${esc(a.customers.phone)}</div>` },
    { h: t('date'), f: a => fmtDate(a.agreement_date) }, { h: t('total'), cls: 'num', f: a => fmtMoney(a.total) }, { h: t('paid'), cls: 'num', f: a => fmtMoney(a._paid) },
    { h: t('balance'), cls: 'num', f: a => `<b class="neg">${fmtMoney(a._bal)}</b>` }, { h: t('status'), f: a => badge('st', a.status) },
    { h: t('actions'), cls: 'acts', f: a => `<div class="row-acts">${ib('pay', 'card', t('record_payment'), a.id)}${wa(a)}</div>` }];
  $('#view').innerHTML = pageHead(t('nav_debts'), btn('export', 'download', t('export_csv'))) +
    `<div class="kpis"><div class="kpi warn"><span>${esc(t('outstanding'))}</span><b>${fmtMoney(total)}</b></div><div class="kpi"><span>${esc(t('agreements_with_balance'))}</span><b>${list.length}</b></div></div><div class="card">${tableHTML(cols, list, 'no_debts')}</div>`;
  bindActs($('#view'), { pay: id => payForm(id, () => VIEWS.debts()), export: () => exportCSV('outstanding-debts', cols.slice(0, 7).map(c => c.h), list.map(a => cols.slice(0, 7).map(c => c.f(a)))) });
};

/* =====================================================================
   CUSTOMER INFORMATION (Individual / Company / Government)  -  used inside the Agreement form
   Storage: existing columns (full_name, phone, phone2, address, notes) are reused.
   New type-specific fields live in customers.details (jsonb); customers.customer_type
   defaults to 'individual', so old records keep working unchanged.
   ===================================================================== */
const CUST_TYPES = ['individual', 'company', 'government'];
const CUST_COLS = ['full_name', 'phone', 'phone2', 'address', 'notes'];     // real columns that already existed
const CF = (k, l, o = {}) => ({ k, l, ...o });
const CT_SECTIONS = {
  individual: [
    { id: 'basic', t: 'sec_basic', open: 1, f: [CF('full_name', 'full_name', { req: 1 }), CF('customer_code', 'customer_code'), CF('gender', 'gender', { type: 'select', opts: [['', ''], ['male', 'g_male'], ['female', 'g_female']] }), CF('national_id', 'national_id')] },
    { id: 'contact', t: 'sec_contact', open: 1, f: [CF('phone', 'phone', { req: 1, type: 'tel' }), CF('phone2', 'phone2', { type: 'tel' }), CF('email', 'email', { type: 'email' })] },
    { id: 'address', t: 'sec_address', f: [CF('country', 'country'), CF('region', 'region'), CF('subcity', 'subcity'), CF('address', 'street_address'), CF('address_details', 'address_details', { wide: 1 })] },
    { id: 'notes', t: 'sec_notes', f: [CF('notes', 'customer_notes', { type: 'textarea', wide: 1 })] }
  ],
  company: [
    { id: 'basic', t: 'sec_basic', open: 1, f: [CF('full_name', 'company_name', { req: 1 }), CF('reg_no', 'reg_no'), CF('tin', 'tin'), CF('license_no', 'license_no'), CF('industry', 'industry'), CF('logo_url', 'company_logo', { type: 'image', wide: 1 })] },
    { id: 'contact', t: 'sec_contact', open: 1, f: [CF('phone', 'company_phone', { req: 1, type: 'tel' }), CF('phone2', 'phone2', { type: 'tel' }), CF('email', 'company_email', { type: 'email' }), CF('website', 'website', { type: 'url' })] },
    { id: 'address', t: 'sec_address', f: [CF('country', 'country'), CF('region', 'region'), CF('address', 'office_address', { wide: 1 }), CF('postal_address', 'postal_address', { wide: 1 })] },
    { id: 'person', t: 'sec_contact_person', f: [CF('cp_name', 'cp_name'), CF('cp_position', 'cp_position'), CF('cp_phone', 'cp_phone', { type: 'tel' }), CF('cp_email', 'cp_email', { type: 'email' })] },
    { id: 'rep', t: 'sec_rep', f: [CF('auth_rep', 'auth_rep'), CF('rep_id', 'rep_id')] },
    { id: 'notes', t: 'sec_notes', f: [CF('notes', 'additional_notes', { type: 'textarea', wide: 1 })] }
  ],
  government: [
    { id: 'basic', t: 'sec_basic', open: 1, f: [CF('full_name', 'institution_name', { req: 1 }), CF('inst_type', 'inst_type'), CF('ministry', 'ministry'), CF('gov_reg_no', 'gov_reg_no'), CF('tin', 'tin')] },
    { id: 'contact', t: 'sec_contact', open: 1, f: [CF('phone', 'official_phone', { req: 1, type: 'tel' }), CF('email', 'official_email', { type: 'email' })] },
    { id: 'proc', t: 'sec_procurement', f: [CF('procurement_ref', 'procurement_ref'), CF('po_number', 'po_number'), CF('contract_ref', 'contract_ref')] },
    { id: 'address', t: 'sec_address', f: [CF('country', 'country'), CF('region', 'region'), CF('address', 'office_address', { wide: 1 }), CF('department_name', 'department_name')] },
    { id: 'person', t: 'sec_contact_person', f: [CF('cp_name', 'cp_name'), CF('cp_position', 'cp_position'), CF('cp_phone', 'cp_phone', { type: 'tel' }), CF('cp_email', 'cp_email', { type: 'email' })] },
    { id: 'auth', t: 'sec_auth', f: [CF('auth_officer', 'auth_officer'), CF('approval_ref', 'approval_ref')] },
    { id: 'notes', t: 'sec_notes', f: [CF('notes', 'additional_notes', { type: 'textarea', wide: 1 })] }
  ]
};
const ctypeOf = c => (c && CUST_TYPES.includes(c.customer_type) ? c.customer_type : 'individual');   // old records => Individual
const custVal = (c, k) => (CUST_COLS.includes(k) ? c[k] : (c.details || {})[k]);
function custLabel(c) { const ty = ctypeOf(c); return `${c.full_name} · ${c.phone}${ty !== 'individual' ? ' [' + t('ct_' + ty) + ']' : ''}`; }
function custMatches(c, q) {
  q = String(q || '').trim().toLowerCase(); if (!q) return true;
  const hay = [c.full_name, c.phone, c.phone2, c.address, ...Object.values(c.details || {})].filter(Boolean).join(' ').toLowerCase();
  const qd = digits(q);
  return hay.includes(q) || (qd.length >= 3 && digits([c.phone, c.phone2, (c.details || {}).cp_phone].join(' ')).includes(qd));
}
function custFacts(c) {   // [[labelKey, value]] for every non-empty extra field of the customer's type
  const out = [];
  CT_SECTIONS[ctypeOf(c)].forEach(sec => sec.f.forEach(f => {
    if (f.k === 'full_name' || f.type === 'image') return;
    const v = custVal(c, f.k); if (v) out.push([f.l, f.k === 'gender' ? t('g_' + v) : v]);
  }));
  return out;
}
function custSummaryHTML(c) {
  if (!c) return `<p class="muted">${esc(t('no_customer_selected'))}</p>`;
  const ty = ctypeOf(c), logo = (c.details || {}).logo_url, facts = custFacts(c);
  return `<div class="cust-sum"><div class="cs-head">${logo ? `<img class="cs-logo" src="${esc(logo)}" alt="">` : ''}<div><b>${esc(c.full_name)}</b> <span class="badge b-ct-${ty}">${esc(t('ct_' + ty))}</span><div class="muted sm">${ic('phone', 'sm')} ${esc(c.phone)}${c.address ? ' · ' + esc(c.address) : ''}</div></div></div>
   ${facts.length ? `<details class="cs-more"><summary>${esc(t('view_details'))} (${facts.length})</summary><dl>${facts.map(([k, v]) => `<div><dt>${esc(t(k))}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></details>` : ''}</div>`;
}
function custMoreHTML(c) {
  const facts = custFacts(c);
  return facts.length ? `<details class="cs-more"><summary>${esc(t('view_details'))} (${facts.length})</summary><dl>${facts.map(([k, v]) => `<div><dt>${esc(t(k))}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></details>` : '';
}
function docCustBox(titleKey, c) {
  const d = c.details || {}, ty = ctypeOf(c);
  const ex = [['tin', d.tin], ['reg_no', d.reg_no], ['gov_reg_no', d.gov_reg_no], ['po_number', d.po_number], ['contract_ref', d.contract_ref], ['procurement_ref', d.procurement_ref], ['email', d.email],
    ['cp_name', d.cp_name], ['cp_phone', d.cp_phone], ['auth_rep', d.auth_rep], ['auth_officer', d.auth_officer]].filter(x => x[1]);
  return `<div class="doc-box"><h4>${esc(t(titleKey))}${ty !== 'individual' ? ' — ' + esc(t('ct_' + ty)) : ''}</h4><p><b>${esc(c.full_name)}</b></p><p>${esc(c.phone)}</p><p>${esc(c.address || '')}</p>${ex.map(([k, v]) => `<p class="doc-sm">${esc(t(k))}: ${esc(v)}</p>`).join('')}</div>`;
}

/* ---------- add / edit customer form (modal) ---------- */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, URL_RE = /^(https?:\/\/)?[^\s.\/]+(\.[^\s.\/]+)+(\/\S*)?$/i;
function cfieldHTML(f, val) {
  const id = 'cf_' + f.k, opt = f.req ? '' : ` <em class="opt">(${esc(t('optional'))})</em>`, v = val ?? '';
  let inner;
  if (f.type === 'textarea') inner = `<textarea id="${id}" name="${f.k}" rows="3">${esc(v)}</textarea>`;
  else if (f.type === 'select') inner = `<select id="${id}" name="${f.k}">${f.opts.map(o => `<option value="${esc(o[0])}" ${o[0] === v ? 'selected' : ''}>${o[1] ? esc(t(o[1])) : '—'}</option>`).join('')}</select>`;
  else if (f.type === 'image') return `<div class="fld wide"><span>${esc(t(f.l))}${opt}</span><div class="img-up"><div class="img-prev" id="${id}_prev">${v ? `<img src="${esc(v)}" alt="">` : ic('box')}</div><input type="hidden" name="${f.k}" id="${id}" value="${esc(v)}"><input type="file" accept="image/*" data-up="product-images" data-for="${id}"></div></div>`;
  else inner = `<input id="${id}" name="${f.k}" type="${f.type || 'text'}" value="${esc(v)}" maxlength="200" ${f.type === 'tel' ? 'inputmode="tel"' : f.type === 'email' ? 'inputmode="email"' : ''} ${f.req ? 'required' : ''} autocomplete="off">`;
  return `<label class="fld ${f.wide ? 'wide' : ''}"><span>${esc(t(f.l))}${f.req ? ' <b class="req">*</b>' : opt}</span>${inner}<small class="ferr" data-err="${f.k}"></small></label>`;
}
async function customerModal(row, onSaved) {
  const vals = {};
  if (row) { CUST_COLS.forEach(k => { vals[k] = row[k]; }); Object.assign(vals, row.details || {}); }
  let type = ctypeOf(row);
  const m = modal(t(row ? 'edit_customer' : 'new_customer'), `<form id="custF" class="form" novalidate>
    <div class="fld"><span>${esc(t('customer_type'))} <b class="req">*</b></span><div class="seg" role="radiogroup">${CUST_TYPES.map(c => `<label class="seg-i"><input type="radio" name="ctype" value="${c}" ${c === type ? 'checked' : ''}><span>${esc(t('ct_' + c))}</span></label>`).join('')}</div></div>
    <div id="ctBody"></div><p class="muted sm"><b class="req">*</b> ${esc(t('required_hint'))}</p>
    <div class="form-actions"><button type="button" class="btn" data-c3>${esc(t('cancel'))}</button><button class="btn primary" type="submit">${esc(t('save'))}</button></div></form>`, { size: 'lg', sticky: true });
  const body = $('#ctBody', m.el);
  const render = () => {
    body.innerHTML = CT_SECTIONS[type].map(sec => `<details class="cs" data-sec="${sec.id}" ${sec.open ? 'open' : ''}><summary>${esc(t(sec.t))}</summary><div class="grid2 cs-b">${sec.f.map(f => cfieldHTML(f, vals[f.k])).join('')}</div></details>`).join('');
    bindUploads(body);
  };
  const grab = () => CT_SECTIONS[type].forEach(sec => sec.f.forEach(f => { const el = $(`[name="${f.k}"]`, body); if (el) vals[f.k] = el.value; }));
  $$('input[name=ctype]', m.el).forEach(r => { r.onchange = () => { grab(); type = r.value; render(); }; });
  $('[data-c3]', m.el).onclick = m.close;
  render();
  $('#custF', m.el).onsubmit = async e => {
    e.preventDefault(); grab();
    $$('.ferr', body).forEach(x => { x.textContent = ''; });
    const bad = [];
    const flag = (k, msg) => { const el = $(`[data-err="${k}"]`, body); if (el) el.textContent = t(msg); bad.push(k); };
    CT_SECTIONS[type].forEach(sec => sec.f.forEach(f => {
      const v = String(vals[f.k] ?? '').trim();
      if (f.req && !v) return flag(f.k, f.k === 'phone' ? 'err_phone_req' : 'err_name_req');
      if (!v) return;
      if (f.type === 'tel' && digits(v).length < 5) flag(f.k, 'err_phone_bad');
      if (f.type === 'email' && !EMAIL_RE.test(v)) flag(f.k, 'err_email_bad');
      if (f.type === 'url' && !URL_RE.test(v)) flag(f.k, 'err_url_bad');
    }));
    if (bad.length) {
      const first = $(`[data-err="${bad[0]}"]`, body); const det = first.closest('details'); if (det) det.open = true;
      $$('details.cs', body).forEach(d => { if ($('.ferr:not(:empty)', d)) d.open = true; });
      first.scrollIntoView({ block: 'center', behavior: 'smooth' }); toast(t('err_cust_fix'), 'err'); return;
    }
    const cols = {}, det = { ...((row && row.details) || {}) };
    CT_SECTIONS[type].forEach(sec => sec.f.forEach(f => {
      const v = String(vals[f.k] ?? '').trim();
      if (CUST_COLS.includes(f.k)) cols[f.k] = v || null; else if (v) det[f.k] = v; else delete det[f.k];
    }));
    // soft duplicate warnings (the database also blocks a duplicate phone number)
    const others = (S.lookups.customers || []).filter(c => !row || c.id !== row.id);
    const sameName = others.find(c => c.full_name.trim().toLowerCase() === cols.full_name.toLowerCase());
    const sameTin = det.tin && others.find(c => String((c.details || {}).tin || '').toLowerCase() === det.tin.toLowerCase());
    if ((sameName && !row) && !(await confirmBox(t('dup_name_warn'), { danger: false, okLabel: t('save_anyway') }))) return;
    if (sameTin && !(await confirmBox(t('dup_tin_warn'), { danger: false, okLabel: t('save_anyway') }))) return;
    const payload = { customer_type: type, ...cols, details: det };
    const saved = await act(async () => {
      try { return row ? await Q(sb.from('customers').update(payload).eq('id', row.id).select().single()) : await Q(sb.from('customers').insert(payload).select().single()); }
      catch (er) { if (/customer_type|details|schema cache/i.test(er.message || '')) throw new Error(t('cust_migration_needed')); throw er; }
    }, 'cust_saved');
    if (saved && saved !== true) { m.close(); dropLookups('customers'); invalidate(); onSaved && onSaved(saved); }
  };
}

/* =====================================================================
   PROFESSIONAL DOCUMENT TEMPLATE (agreement / invoice / receipt) - 5 selectable colours
   ===================================================================== */
const DOC_LOGO = 'data:image/png;base64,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';
const DOC_STAMP = 'data:image/png;base64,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';
const DOC_COLORS = [['Royal Blue', '#0B2D5B'], ['Electric Cyan', '#00B4D8'], ['Gold', '#D4AF37'], ['Emerald Green', '#0F9D58'], ['Royal Purple', '#6A0DAD']];
const BRAND_DEFAULT = { name: 'Istanbul Furniture', phones: ['0915214144', '0915465857'], email: 'nuraden0904@gmail.com', address: 'Jigjiga, Ethiopia' };
const _stampImg = new Image(); _stampImg.src = DOC_STAMP;
const _tintCache = {};
function tintStamp(color) {     // recolour the one-ink stamp to the chosen document colour (canvas, so PDF export keeps it)
  if (_tintCache[color]) return _tintCache[color];
  try {
    if (!_stampImg.complete || !_stampImg.naturalWidth) return DOC_STAMP;
    const cv = document.createElement('canvas'); cv.width = _stampImg.naturalWidth; cv.height = _stampImg.naturalHeight;
    const cx = cv.getContext('2d'); cx.drawImage(_stampImg, 0, 0); cx.globalCompositeOperation = 'source-in'; cx.fillStyle = color; cx.fillRect(0, 0, cv.width, cv.height);
    return (_tintCache[color] = cv.toDataURL('image/png'));
  } catch (e) { return DOC_STAMP; }
}
const hexRGB = h => { h = String(h || '').replace('#', ''); if (h.length === 3) h = h.split('').map(x => x + x).join(''); const n = parseInt(h, 16); return isNaN(n) ? [11, 45, 91] : [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mixHex = (h, to, p) => { const a = hexRGB(h), b = hexRGB(to); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * p).toString(16).padStart(2, '0')).join(''); };
function docColor() { const c = (S.docColor || (S.settings && S.settings.invoice_color) || '').trim(); return !/^#[0-9a-f]{6}$/i.test(c) || c.toLowerCase() === '#8a5a2b' ? DOC_COLORS[0][1] : c; }
const D2IC = {
  phone: '<path d="M6.6 10.8a15 15 0 006.6 6.6l2.2-2.2a1 1 0 011-.25 11 11 0 003.5.56 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.2.2 2.4.56 3.5a1 1 0 01-.25 1z"/>',
  mail: '<path d="M3 5h18a1 1 0 011 1v12a1 1 0 01-1 1H3a1 1 0 01-1-1V6a1 1 0 011-1zm9 7.2L20 7H4l8 5.2zM4 9v8h16V9l-8 5.2L4 9z"/>',
  pin: '<path d="M12 2a7 7 0 00-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 00-7-7zm0 9.5A2.5 2.5 0 1114.5 9 2.5 2.5 0 0112 11.5z"/>',
  ok: '<path d="M12 2a10 10 0 1010 10A10 10 0 0012 2zm-1.4 14.4L6.6 12.4l1.4-1.4 2.6 2.6 5.4-5.4 1.4 1.4z"/>'
};
const d2i = (k, col) => `<svg viewBox="0 0 24 24" width="15" height="15" fill="${col}" style="flex:none">${D2IC[k]}</svg>`;
function d2Frame(inner, title, color) {
  const s = S.settings || {}, dk = mixHex(color, '#000000', .38), a2 = mixHex(color, '#ffffff', .35), a3 = mixHex(color, '#ffffff', .92);
  const phones = (s.phone ? String(s.phone).split(/[\/,;]+/).map(x => x.trim()).filter(Boolean) : BRAND_DEFAULT.phones);
  const email = s.email || BRAND_DEFAULT.email, addr = s.address || BRAND_DEFAULT.address, bname = s.business_name || BRAND_DEFAULT.name;
  const logo = s.logo_url ? esc(s.logo_url) : DOC_LOGO;
  const waveTop = `<svg class="d2-w" viewBox="0 0 794 96" preserveAspectRatio="none"><path d="M0 0H794V34C650 104 470 22 300 54C180 76 80 98 0 72Z" fill="${dk}"/><path d="M0 0H794V18C655 84 480 8 310 38C190 58 90 80 0 54Z" fill="${color}"/><path d="M0 0H794V6C664 58 490 -4 322 22C200 40 100 56 0 36Z" fill="${a2}"/></svg>`;
  const waveBot = `<svg class="d2-w" viewBox="0 0 794 70" preserveAspectRatio="none"><path d="M0 34C150 -8 330 64 520 34C640 16 720 8 794 24V70H0Z" fill="${a2}"/><path d="M0 46C170 10 340 70 540 44C660 28 730 22 794 36V70H0Z" fill="${color}"/></svg>`;
  return `<div class="doc d2" style="--accent:${color};--dk:${dk};--a2:${a2};--a3:${a3}">${waveTop}
    <div class="d2-head"><img class="d2-logo" src="${logo}" ${s.logo_url ? 'crossorigin="anonymous"' : ''} alt="${esc(bname)}">
      <div class="d2-contact">${phones.map(p => `<div>${d2i('phone', color)}<span>${esc(p)}</span></div>`).join('')}<div>${d2i('mail', color)}<span>${esc(email)}</span></div><div>${d2i('pin', color)}<span>${esc(addr)}</span></div></div></div>
    <div class="d2-title"><span>${esc(title)}</span></div>
    <div class="d2-body">${inner}</div>
    <div class="d2-foot">${waveBot}<div class="d2-thanks">${esc(t('thank_you_choose', bname))}</div></div></div>`;
}
const d2Box = (title, rows, extra = '') => `<div class="d2-box"><div class="d2-pill">${esc(title)}</div><dl>${rows.filter(r => r[1] !== '' && r[1] != null).map(([k, v]) => `<div><dt>${esc(t(k))}</dt><dd>${v}</dd></div>`).join('')}</dl>${extra}</div>`;
function d2Items(items) {
  return `<table class="d2-tbl"><thead><tr><th class="c">${'#'}</th><th>${esc(t('product_description'))}</th><th class="c">${esc(t('quantity'))}</th><th class="r">${esc(t('unit_price'))}</th><th class="r">${esc(t('item_total'))}</th></tr></thead><tbody>${
    items.map((i, n) => { const sub = [i.measurements, i.material, i.color].filter(Boolean).map(esc).join(' · '); return `<tr><td class="c">${n + 1}</td><td><b>${esc(i.description)}</b>${sub ? `<div class="d2-sub">${sub}</div>` : ''}</td><td class="c">${Number(i.quantity)}</td><td class="r">${fmtMoney(i.unit_price)}</td><td class="r">${fmtMoney(i.line_total)}</td></tr>`; }).join('')}</tbody></table>`;
}
const d2Tot = rows => `<table class="d2-tot">${rows.map(([k, v, c]) => `<tr class="${c || ''}"><th>${esc(t(k))}:</th><td>${v}</td></tr>`).join('')}</table>`;
function d2Sign(color, qr, bal) {
  const s = S.settings || {};
  return `<div class="d2-sig"><div class="d2-sg"><div class="d2-pill sm">${esc(t('customer_signature'))}</div><div class="d2-line"></div></div>
    <img class="d2-stamp" src="${tintStamp(color)}" alt="">
    <div class="d2-sg"><div class="d2-pill sm">${esc(t('company_signature'))}</div><div class="d2-line"></div><b>${esc(s.signature_name || s.business_name || BRAND_DEFAULT.name)}</b>${s.signature_title ? `<small>${esc(s.signature_title)}</small>` : ''}</div>
    ${qr ? `<div class="d2-qr"><img src="${qr}" alt="QR"><div class="d2-pill sm">${esc(t('scan_to_verify'))}</div></div>` : ''}</div>`;
}
const d2Paid = (color, ok) => `<div class="d2-paid ${ok ? '' : 'part'}">${ok ? d2i('ok', '#0F9D58') : ''}<span>${esc(t(ok ? 'payment_completed' : 'partial_payment'))}</span></div>`;
const d2Terms = txt => txt ? `<div class="d2-terms"><div class="d2-pill">${esc(t('terms'))}</div><div class="pre">${esc(txt)}</div></div>` : '<div></div>';
function docInvoice(a, items, pays, color = docColor()) {
  const paid = pays.reduce((s, p) => s + Number(p.amount), 0), c = a.customers, no = 'INV-' + a.agreement_no.replace(/^AGR-/, ''), bal = r2(a.total - paid);
  const hist = pays.length ? `<div class="d2-pill hp">${esc(t('payment_history'))}</div><table class="d2-tbl sm"><thead><tr><th>${esc(t('receipt_no'))}</th><th>${esc(t('date'))}</th><th>${esc(t('payment_method'))}</th><th class="r">${esc(t('amount'))}</th></tr></thead><tbody>${
    pays.map(p => `<tr><td>${esc(p.receipt_no)}</td><td>${fmtDate(p.paid_on)}</td><td>${esc(methodLabel(p.method))}</td><td class="r">${fmtMoney(p.amount)}</td></tr>`).join('')}</tbody></table>` : '';
  const inner = `<div class="d2-cols">${docCustBox2('bill_to', c)}${d2Box(t('invoice_details'), [['invoice_no', '<b>' + esc(no) + '</b>'], ['agreement_no', esc(a.agreement_no)], ['date', fmtDate(today())], ['expected_delivery', fmtDate(a.expected_delivery)]])}</div>` +
    d2Items(items) + `<div class="d2-mid">${d2Terms((S.settings && (S.settings.terms)) || '')}${d2Tot([['subtotal', fmtMoney(a.subtotal)], ['discount', '− ' + fmtMoney(a.discount)], ['total', fmtMoney(a.total), 'grand'], ['paid', fmtMoney(paid)], ['amount_due', fmtMoney(bal), 'bal']])}</div>` + hist +
    (bal <= 0.005 && a.total > 0 ? d2Paid(color, true) : '') + (S.settings && S.settings.invoice_footer ? `<p class="d2-fn">${esc(S.settings.invoice_footer)}</p>` : '') + d2Sign(color, '');
  return d2Frame(inner, t('invoice'), color);
}
function docReceipt(p, a, qr, color = docColor()) {
  const c = a.customers || p.customers || {}, done = Number(p.remaining_balance) <= 0.005;
  const inner = `<div class="d2-cols">${docCustBox2('received_from', c)}${d2Box(t('receipt_details'), [['receipt_no', '<b>' + esc(p.receipt_no) + '</b>'], ['payment_date', fmtDate(p.paid_on)], ['agreement_no', esc(a.agreement_no)], ['payment_method', esc(methodLabel(p.method))], ['reference', p.reference ? esc(p.reference) : '']])}</div>
    <div class="d2-mid">${p.notes ? `<div class="d2-terms"><div class="d2-pill">${esc(t('notes'))}</div><div class="pre">${esc(p.notes)}</div></div>` : '<div></div>'}${d2Tot([['previous_balance', fmtMoney(p.previous_balance)], ['amount_paid', fmtMoney(p.amount), 'grand'], ['remaining_balance', fmtMoney(p.remaining_balance), 'bal']])}</div>` +
    d2Paid(color, done) + (S.settings && S.settings.receipt_footer ? `<p class="d2-fn">${esc(S.settings.receipt_footer)}</p>` : '') + d2Sign(color, qr);
  return d2Frame(inner, t('receipt'), color);
}
function docCustBox2(titleKey, c) {     // same customer facts as before (type, TIN, reg no, PO, contact person...), new look
  const d = c.details || {}, ty = ctypeOf(c);
  const ex = [['tin', d.tin], ['reg_no', d.reg_no], ['gov_reg_no', d.gov_reg_no], ['po_number', d.po_number], ['contract_ref', d.contract_ref], ['procurement_ref', d.procurement_ref], ['email', d.email],
    ['cp_name', d.cp_name], ['cp_phone', d.cp_phone], ['auth_rep', d.auth_rep], ['auth_officer', d.auth_officer]].filter(x => x[1]);
  return d2Box(t(titleKey) + (ty !== 'individual' ? ' — ' + t('ct_' + ty) : ''), [['name', '<b>' + esc(c.full_name) + '</b>'], ['phone', esc(c.phone)], ['address', esc(c.address || '')], ...ex.map(([k, v]) => [k, esc(v)])]);
}
function showDoc(title, build, filename, extra = '') {
  const fn = typeof build === 'function'; let color = docColor(), html = fn ? build(color) : build;
  const dot = h => `<button type="button" class="sw-dot ${h.toLowerCase() === color.toLowerCase() ? 'on' : ''}" data-c="${h}" style="background:${h}" aria-label="${h}"></button>`;
  const sw = fn ? `<div class="color-sw"><span class="muted sm">${esc(t('doc_color'))}</span>${DOC_COLORS.map(x => dot(x[1])).join('')}<label class="sw-dot custom" title="${esc(t('custom_color'))}">+<input type="color" id="docCustom" value="${color}"></label>${hasRole(['owner', 'admin']) ? btn('defc', 'check', t('set_default'), '', '') : ''}</div>` : '';
  const m = modal(title, `<div class="doc-actions">${btn('print', 'printer', t('print'), '', 'primary')}${btn('pdf', 'download', t('download_pdf'))}${extra}</div>${sw}<div class="doc-scroll" id="docNode">${html}</div>`, { size: 'xl' });
  const apply = c => { color = c; html = build(c); $('#docNode', m.el).innerHTML = html; $$('.sw-dot[data-c]', m.el).forEach(b => b.classList.toggle('on', b.dataset.c.toLowerCase() === c.toLowerCase())); };
  $$('.sw-dot[data-c]', m.el).forEach(b => { b.onclick = () => apply(b.dataset.c); });
  const cu = $('#docCustom', m.el); if (cu) cu.oninput = () => apply(cu.value);
  bindActs(m.el, { print: () => printHTML(html), pdf: () => savePDF($('.doc', m.el), filename),
    defc: async () => { if (await act(async () => { await Q(sb.from('settings').update({ invoice_color: color }).eq('id', 1)); }, 'saved')) { S.settings.invoice_color = color; S.docColor = ''; } } });
  return m;
}

/* =====================================================================
   PREMIUM PRINTABLE AGREEMENT  (navy + gold + wood). Same data as the QR page.
   ===================================================================== */
function bizInfo() {
  const s = S.settings || {};
  return { name: s.business_name || BRAND_DEFAULT.name, logo: s.logo_url ? esc(s.logo_url) : DOC_LOGO, ext: !!s.logo_url,
    phones: s.phone ? String(s.phone).split(/[\/,;]+/).map(x => x.trim()).filter(Boolean) : BRAND_DEFAULT.phones,
    email: s.email || BRAND_DEFAULT.email, addr: s.address || BRAND_DEFAULT.address, sig: s.signature_name || '', sigT: s.signature_title || '' };
}
function termLines(txt) { return String(txt || '').split(/\r?\n/).map(x => x.replace(/^\s*(\d+|[a-z])[\.\)]\s*/i, '').trim()).filter(Boolean); }
function payStatusKey(total, paid) { return total > 0 && total - paid <= 0.005 ? 'payment_completed' : paid > 0.005 ? 'partial_payment' : 'pay_unpaid'; }
function paRows(rows) { return rows.filter(r => r[1] !== '' && r[1] != null).map(([k, v]) => `<div><dt>${esc(t(k))}</dt><dd>${v}</dd></div>`).join(''); }
function custRows(c) {
  const d = c.details || {};
  const ex = [['tin', d.tin], ['reg_no', d.reg_no], ['gov_reg_no', d.gov_reg_no], ['po_number', d.po_number], ['contract_ref', d.contract_ref], ['procurement_ref', d.procurement_ref], ['email', d.email],
    ['cp_name', d.cp_name], ['cp_phone', d.cp_phone], ['auth_rep', d.auth_rep], ['auth_officer', d.auth_officer]].filter(x => x[1]);
  return [['name', '<b>' + esc(c.full_name) + '</b>'], ['phone', esc(c.phone)], ['address', esc(c.address || '')], ...ex.map(([k, v]) => [k, esc(v)])];
}
function docAgreement(a, items, paid, qr, color = docColor(), pays = []) {
  const c = a.customers || {}, bz = bizInfo(), bal = r2(a.total - paid), ty = ctypeOf(c);
  const nv = color, nv2 = mixHex(color, '#000000', .4), cream = '#fbf7ef', stKey = payStatusKey(Number(a.total), paid);
  const terms = termLines(a.terms || (S.settings && S.settings.terms) || '');
  const head = `<div class="pa-top"><div class="pa-plate"><img src="${bz.logo}" ${bz.ext ? 'crossorigin="anonymous"' : ''} alt=""></div>
      <div class="pa-biz"><div class="pa-bname">${esc(bz.name)}</div><div class="pa-tag">${esc(t('agreement_tag'))}</div>
      <div class="pa-ct">${bz.phones.map(p => `<span>${d2i('phone', '#E3C06B')}${esc(p)}</span>`).join('')}<span>${d2i('mail', '#E3C06B')}${esc(bz.email)}</span><span>${d2i('pin', '#E3C06B')}${esc(bz.addr)}</span></div></div></div>
    <div class="pa-gold"></div><div class="pa-wood"></div>`;
  const title = `<div class="pa-title"><div class="pa-orn"><i></i><b>◆</b><i></i></div><h1>${esc(t('agreement_title'))}</h1>
    <div class="pa-meta"><div><span>${esc(t('agreement_no'))}</span><b>${esc(a.agreement_no)}</b></div><div><span>${esc(t('agreement_date'))}</span><b>${fmtDate(a.agreement_date)}</b></div>
    <div><span>${esc(t('status'))}</span><b>${esc(t('st_' + a.status))}</b></div><div><span>${esc(t('expected_delivery'))}</span><b>${fmtDate(a.expected_delivery)}</b></div></div></div>`;
  const parties = `<div class="pa-cols"><div class="pa-card"><div class="pa-h">${esc(t('seller'))}</div><dl>${paRows([['name', '<b>' + esc(bz.name) + '</b>'], ['phone', bz.phones.map(esc).join(' / ')], ['email', esc(bz.email)], ['address', esc(bz.addr)]])}</dl></div>
    <div class="pa-card"><div class="pa-h">${esc(t('buyer'))}${ty !== 'individual' ? ' — ' + esc(t('ct_' + ty)) : ''}</div><dl>${paRows(custRows(c))}</dl></div></div>`;
  const tbl = `<div class="pa-sec">${esc(t('furniture_items'))}</div><table class="pa-tbl"><thead><tr><th class="c">#</th><th>${esc(t('product_description'))}</th><th class="c">${esc(t('quantity'))}</th><th class="r">${esc(t('unit_price'))}</th><th class="r">${esc(t('item_total'))}</th></tr></thead><tbody>${
    items.map((i, n) => { const sp = [i.measurements, i.material, i.color].filter(Boolean).map(esc).join(' · '); return `<tr><td class="c">${n + 1}</td><td><b>${esc(i.description)}</b>${sp ? `<div class="pa-sp">${sp}</div>` : ''}</td><td class="c">${Number(i.quantity)}</td><td class="r">${fmtMoney(i.unit_price)}</td><td class="r">${fmtMoney(i.line_total)}</td></tr>`; }).join('')}</tbody></table>`;
  const payTbl = pays.length ? `<table class="pa-tbl sm"><thead><tr><th>${esc(t('date'))}</th><th>${esc(t('receipt_no'))}</th><th>${esc(t('payment_method'))}</th><th class="r">${esc(t('amount'))}</th></tr></thead><tbody>${
    pays.map(p => `<tr><td>${fmtDate(p.paid_on)}</td><td>${esc(p.receipt_no)}</td><td>${esc(methodLabel(p.method))}</td><td class="r">${fmtMoney(p.amount)}</td></tr>`).join('')}</tbody></table>` : `<p class="pa-none">${esc(t('no_payments_yet'))}</p>`;
  const fin = `<div class="pa-fin"><div><div class="pa-sec">${esc(t('payments_received'))}</div>${payTbl}</div>
    <div><div class="pa-sec">${esc(t('summary'))}</div><table class="pa-tot"><tr><th>${esc(t('subtotal'))}</th><td>${fmtMoney(a.subtotal)}</td></tr><tr><th>${esc(t('discount'))}</th><td>− ${fmtMoney(a.discount)}</td></tr>
      <tr class="g"><th>${esc(t('total'))}</th><td>${fmtMoney(a.total)}</td></tr><tr><th>${esc(t('paid'))}</th><td>${fmtMoney(paid)}</td></tr><tr class="b"><th>${esc(t('remaining_balance'))}</th><td>${fmtMoney(bal)}</td></tr></table>
      <div class="pa-pay ${stKey}">${esc(t(stKey))}</div></div></div>`;
  const tc = terms.length ? `<div class="pa-sec">${esc(t('terms'))}</div><ol class="pa-terms">${terms.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : '';
  const note = a.notes ? `<div class="pa-note"><b>${esc(t('additional_notes'))}:</b> ${esc(a.notes)}</div>` : '';
  const sign = `<p class="pa-accept">${esc(t('acceptance_text'))}</p><div class="pa-sig"><div class="pa-sg"><div class="pa-line"></div><b>${esc(t('customer_signature'))}</b><small>${esc(c.full_name || '')}</small><small>${esc(t('date'))}: ____ / ____ / ________</small></div>
    <div class="pa-mid"><img class="pa-stamp" src="${tintStamp(nv)}" alt="">${qr ? `<div class="pa-qr"><img src="${qr}" alt="QR"><small>${esc(t('scan_to_verify'))}</small></div>` : ''}</div>
    <div class="pa-sg"><div class="pa-line"></div><b>${esc(t('company_signature'))}</b><small>${esc(bz.sig || bz.name)}</small>${bz.sigT ? `<small>${esc(bz.sigT)}</small>` : ''}<small>${esc(t('date'))}: ____ / ____ / ________</small></div></div>`;
  const foot = `<div class="pa-foot"><div class="pa-gold"></div><div class="pa-fb"><b>${esc(bz.name)}</b><span>${esc(bz.addr)}</span><span>${bz.phones.map(esc).join(' · ')} · ${esc(bz.email)}</span><i>${esc(t('thank_you_choose', bz.name))}</i></div></div>`;
  return `<div class="doc pa" style="--nv:${nv};--nv2:${nv2};--cream:${cream}">${head}<div class="pa-body">${title}${parties}${tbl}${fin}${note}${tc}${sign}</div>${foot}</div>`;
}

/* =====================================================================
   PRODUCTION & DELIVERY
   ===================================================================== */
const OPS_ROLES = ['owner', 'admin', 'production', 'delivery'];
async function ordersList() {
  if (hasRole(OPS_ROLES)) return Q(sb.from('v_orders_ops').select('*').order('agreement_date', { ascending: false }).limit(3000));
  const fin = await loadFin();
  return fin.agr.map(a => ({ id: a.id, agreement_no: a.agreement_no, status: a.status, agreement_date: a.agreement_date, expected_delivery: a.expected_delivery,
    customer_name: a.customers && a.customers.full_name, customer_phone: a.customers && a.customers.phone, customer_address: a.customers && a.customers.address }));
}
async function orderItemsModal(orderId, no) {
  const tbl = hasRole(OPS_ROLES) ? 'v_items_ops' : 'agreement_items';
  const items = await act(() => Q(sb.from(tbl).select('*').eq('agreement_id', orderId)));
  if (!items || items === true) return;
  modal(no, tableHTML([{ h: t('product_description'), f: i => `<b>${esc(i.description)}</b>` }, { h: t('quantity'), cls: 'num', f: i => Number(i.quantity) }, { h: t('measurements'), f: i => esc(i.measurements || '—') },
    { h: t('material'), f: i => esc(i.material || '—') }, { h: t('color'), f: i => esc(i.color || '—') }], items), { size: 'lg' });
}
const setStatusRPC = (id, s) => Q(sb.rpc('set_agreement_status', { p_id: id, p_status: s }));
const orderLabel = o => `${o.agreement_no} — ${o.customer_name || ''}`;

VIEWS.production = async () => {
  const canW = hasRole(['owner', 'admin', 'production']);
  const [orders, tasks] = await Promise.all([ordersList(), Q(sb.from('production_tasks').select('*').order('created_at', { ascending: false }).limit(3000)), lookup('profiles')]);
  const byId = Object.fromEntries(orders.map(o => [o.id, o]));
  const delayed = x => x.expected_date && x.expected_date < today() && !['completed', 'ready'].includes(x.status);
  const waiting = orders.filter(o => ['approved', 'in_production'].includes(o.status) && !tasks.some(x => x.agreement_id === o.id));
  const cfg = {
    table: 'production_tasks', single: 'production_task', size: 'md',
    fields: row => [{ k: 'agreement_id', l: 'agreement', type: 'select', req: 1, opts: orders.filter(o => ['approved', 'in_production', 'ready'].includes(o.status) || (row && o.id === row.agreement_id)).map(o => [o.id, orderLabel(o)]) },
      { k: 'title', l: 'task_title', req: 1, wide: 1 }, { k: 'assigned_to', l: 'assigned_to', type: 'select', blank: 1, opts: (S.lookups.profiles || []).filter(p => p.is_active).map(p => [p.id, p.full_name]) },
      { k: 'status', l: 'status', type: 'select', opts: ['waiting', 'started', 'in_progress', 'completed', 'ready'].map(s => [s, t('ps_' + s)]) },
      { k: 'start_date', l: 'start_date', type: 'date' }, { k: 'expected_date', l: 'expected_completion', type: 'date' }, { k: 'actual_date', l: 'actual_completion', type: 'date' },
      { k: 'notes', l: 'production_notes', type: 'textarea', wide: 1 }],
    beforeSave: p => {
      if (p.status !== 'waiting' && !p.start_date) p.start_date = today();
      if (['completed', 'ready'].includes(p.status) && !p.actual_date) p.actual_date = today();
    },
    async afterSave(p) {
      const o = byId[p.agreement_id]; if (!o) return;
      try {
        if (['started', 'in_progress'].includes(p.status) && o.status === 'approved') await setStatusRPC(o.id, 'in_production');
        if (p.status === 'ready' && o.status !== 'ready') await setStatusRPC(o.id, 'ready');
      } catch (e) { toast(t('status_sync_failed') + ' ' + errText(e), 'warn', 8000); }
    }
  };
  const draw = () => VIEWS.production();
  let q = '', fs = '';
  $('#view').innerHTML = pageHead(t('nav_production'), canW ? btn('add', 'plus', t('add_task'), '', 'primary') : '') +
    `<div class="kpis"><div class="kpi"><span>${esc(t('awaiting_production'))}</span><b>${waiting.length}</b></div><div class="kpi"><span>${esc(t('ps_in_progress'))}</span><b>${tasks.filter(x => ['started', 'in_progress'].includes(x.status)).length}</b></div>
     <div class="kpi ${tasks.filter(delayed).length ? 'warn' : ''}"><span>${esc(t('delayed'))}</span><b>${tasks.filter(delayed).length}</b></div><div class="kpi"><span>${esc(t('ps_ready'))}</span><b>${tasks.filter(x => x.status === 'ready').length}</b></div></div>` +
    (waiting.length ? `<div class="card"><h3>${esc(t('orders_awaiting'))}</h3>${tableHTML([{ h: t('agreement_no'), f: o => `<b>${esc(o.agreement_no)}</b>` }, { h: t('customer'), f: o => esc(o.customer_name) },
      { h: t('expected_delivery'), f: o => fmtDate(o.expected_delivery) }, { h: t('status'), f: o => badge('st', o.status) },
      { h: t('actions'), cls: 'acts', f: o => `<div class="row-acts">${ib('items', 'list', t('view_items'), o.id)}${canW ? ib('mk', 'plus', t('add_task'), o.id) : ''}</div>` }], waiting)}</div>` : '') +
    `<div class="card"><div class="toolbar"><div class="search">${ic('search')}<input type="search" id="q" placeholder="${esc(t('search'))}…"></div>
     <select id="fs"><option value="">${esc(t('status'))}: ${esc(t('all'))}</option>${['waiting', 'started', 'in_progress', 'completed', 'ready'].map(s => `<option value="${s}">${esc(t('ps_' + s))}</option>`).join('')}</select></div><div id="box"></div></div>`;
  const cols = [{ h: t('agreement_no'), f: x => { const o = byId[x.agreement_id]; return o ? `<b>${esc(o.agreement_no)}</b><div class="muted sm">${esc(o.customer_name || '')}</div>` : '—'; } },
    { h: t('task_title'), f: x => `<b>${esc(x.title)}</b><div class="muted sm">${esc(x.notes || '')}</div>` }, { h: t('assigned_to'), f: x => esc(profName(x.assigned_to)) },
    { h: t('status'), f: x => badge('ps', x.status) + (delayed(x) ? ` <span class="badge b-cancelled">${esc(t('delayed'))}</span>` : '') },
    { h: t('start_date'), f: x => fmtDate(x.start_date) }, { h: t('expected_completion'), f: x => fmtDate(x.expected_date) }, { h: t('actual_completion'), f: x => fmtDate(x.actual_date) },
    { h: t('actions'), cls: 'acts', f: x => `<div class="row-acts">${ib('items', 'list', t('view_items'), x.agreement_id)}${canW ? ib('edit', 'edit', t('edit'), x.id) : ''}${hasRole(MGR) ? ib('del', 'trash', t('delete'), x.id, 'danger') : ''}</div>` }];
  const paint = () => {
    const ql = q.toLowerCase();
    $('#box').innerHTML = tableHTML(cols, tasks.filter(x => (!fs || x.status === fs) && (!ql || x.title.toLowerCase().includes(ql) || ((byId[x.agreement_id] || {}).agreement_no || '').toLowerCase().includes(ql) || ((byId[x.agreement_id] || {}).customer_name || '').toLowerCase().includes(ql))), 'no_tasks');
  };
  $('#q').oninput = debounce(e => { q = e.target.value; paint(); }, 120); $('#fs').onchange = e => { fs = e.target.value; paint(); };
  bindActs($('#view'), {
    add: () => crudForm(cfg, null, draw), edit: id => crudForm(cfg, tasks.find(x => x.id === id), draw),
    mk: id => crudForm({ ...cfg, fields: r => cfg.fields(r).map(f => f.k === 'agreement_id' ? { ...f, def: id } : f) }, null, draw),
    items: id => orderItemsModal(id, (byId[id] || {}).agreement_no || ''),
    del: async id => { if (await confirmBox(t('confirm_delete'))) if (await act(async () => { await Q(sb.from('production_tasks').delete().eq('id', id)); }, 'deleted')) draw(); }
  });
  paint();
};

VIEWS.delivery = async () => {
  const canW = hasRole(['owner', 'admin', 'delivery', 'sales']);
  const [orders, dels] = await Promise.all([ordersList(), Q(sb.from('deliveries').select('*').order('created_at', { ascending: false }).limit(3000)), lookup('profiles')]);
  const byId = Object.fromEntries(orders.map(o => [o.id, o]));
  const readyNo = orders.filter(o => o.status === 'ready' && !dels.some(d => d.agreement_id === o.id && d.status !== 'delivered'));
  const cfg = {
    table: 'deliveries', single: 'delivery', size: 'md',
    fields: row => [{ k: 'agreement_id', l: 'agreement', type: 'select', req: 1, opts: orders.filter(o => ['ready', 'delivered'].includes(o.status) || (row && o.id === row.agreement_id)).map(o => [o.id, orderLabel(o)]) },
      { k: 'status', l: 'status', type: 'select', opts: ['not_scheduled', 'scheduled', 'out', 'delivered', 'delayed'].map(s => [s, t('ds_' + s)]) },
      { k: 'scheduled_date', l: 'delivery_date', type: 'date' }, { k: 'assigned_to', l: 'delivery_staff', type: 'select', blank: 1, opts: (S.lookups.profiles || []).filter(p => p.is_active && ['delivery', 'admin', 'owner'].includes(p.role)).map(p => [p.id, p.full_name]) },
      { k: 'address', l: 'delivery_address', type: 'textarea', wide: 1 }, { k: 'notes', l: 'delivery_notes', type: 'textarea', wide: 1 }],
    onOpen(el, row) {
      const sel = $('[name=agreement_id]', el), ad = $('[name=address]', el);
      const fill = () => { const o = byId[sel.value]; if (o && !ad.value.trim()) ad.value = o.customer_address || ''; };
      sel.onchange = fill; if (!row) fill();
    },
    validate: p => (['scheduled', 'out'].includes(p.status) && !p.scheduled_date ? 'err_delivery_date_req' : null),
    beforeSave: p => { p.delivered_at = p.status === 'delivered' ? new Date().toISOString() : null; },
    async afterSave(p) {
      const o = byId[p.agreement_id];
      if (p.status === 'delivered' && o && o.status === 'ready') { try { await setStatusRPC(o.id, 'delivered'); } catch (e) { toast(t('status_sync_failed') + ' ' + errText(e), 'warn', 8000); } }
    }
  };
  const draw = () => { invalidate(); VIEWS.delivery(); };
  let fs = '';
  $('#view').innerHTML = pageHead(t('nav_delivery'), canW ? btn('add', 'plus', t('schedule_delivery'), '', 'primary') : '') +
    `<div class="kpis"><div class="kpi"><span>${esc(t('ready_orders'))}</span><b>${orders.filter(o => o.status === 'ready').length}</b></div><div class="kpi"><span>${esc(t('ds_scheduled'))}</span><b>${dels.filter(d => d.status === 'scheduled').length}</b></div>
     <div class="kpi"><span>${esc(t('ds_out'))}</span><b>${dels.filter(d => d.status === 'out').length}</b></div><div class="kpi ${dels.filter(d => d.status === 'delayed').length ? 'warn' : ''}"><span>${esc(t('ds_delayed'))}</span><b>${dels.filter(d => d.status === 'delayed').length}</b></div></div>` +
    (readyNo.length ? `<div class="card"><h3>${esc(t('ready_unscheduled'))}</h3>${tableHTML([{ h: t('agreement_no'), f: o => `<b>${esc(o.agreement_no)}</b>` }, { h: t('customer'), f: o => `${esc(o.customer_name)}<div class="muted sm">${esc(o.customer_phone || '')}</div>` },
      { h: t('address'), f: o => esc(o.customer_address || '—') }, { h: t('expected_delivery'), f: o => fmtDate(o.expected_delivery) },
      { h: t('actions'), cls: 'acts', f: o => `<div class="row-acts">${canW ? ib('mk', 'truck', t('schedule_delivery'), o.id) : ''}</div>` }], readyNo)}</div>` : '') +
    `<div class="card"><div class="toolbar"><select id="fs"><option value="">${esc(t('status'))}: ${esc(t('all'))}</option>${['not_scheduled', 'scheduled', 'out', 'delivered', 'delayed'].map(s => `<option value="${s}">${esc(t('ds_' + s))}</option>`).join('')}</select></div><div id="box"></div></div>`;
  const cols = [{ h: t('agreement_no'), f: d => { const o = byId[d.agreement_id]; return o ? `<b>${esc(o.agreement_no)}</b><div class="muted sm">${esc(o.customer_name || '')} ${esc(o.customer_phone || '')}</div>` : '—'; } },
    { h: t('delivery_date'), f: d => { const late = d.scheduled_date && d.scheduled_date < today() && d.status !== 'delivered'; return `<span class="${late ? 'neg' : ''}">${fmtDate(d.scheduled_date)}</span>`; } },
    { h: t('delivery_address'), f: d => esc(d.address || '—') }, { h: t('delivery_staff'), f: d => esc(profName(d.assigned_to)) }, { h: t('status'), f: d => badge('ds', d.status) },
    { h: t('delivery_notes'), f: d => esc(d.notes || '') },
    { h: t('actions'), cls: 'acts', f: d => `<div class="row-acts">${canW && d.status !== 'delivered' ? ib('done', 'check', t('confirm_delivery'), d.id) : ''}${canW ? ib('edit', 'edit', t('edit'), d.id) : ''}${hasRole(MGR) ? ib('del', 'trash', t('delete'), d.id, 'danger') : ''}</div>` }];
  const paint = () => { $('#box').innerHTML = tableHTML(cols, dels.filter(d => !fs || d.status === fs), 'no_deliveries'); };
  $('#fs').onchange = e => { fs = e.target.value; paint(); };
  bindActs($('#view'), {
    add: () => crudForm(cfg, null, draw), edit: id => crudForm(cfg, dels.find(d => d.id === id), draw),
    mk: id => crudForm({ ...cfg, fields: r => cfg.fields(r).map(f => f.k === 'agreement_id' ? { ...f, def: id } : f) }, null, draw),
    done: async id => {
      const d = dels.find(x => x.id === id), o = byId[d.agreement_id];
      if (!(await confirmBox(t('confirm_delivered'), { danger: false, okLabel: t('confirm_delivery') }))) return;
      if (await act(async () => { await Q(sb.from('deliveries').update({ status: 'delivered', delivered_at: new Date().toISOString(), scheduled_date: d.scheduled_date || today() }).eq('id', id)); if (o && o.status === 'ready') await setStatusRPC(o.id, 'delivered'); }, 'saved')) draw();
    },
    del: async id => { if (await confirmBox(t('confirm_delete'))) if (await act(async () => { await Q(sb.from('deliveries').delete().eq('id', id)); }, 'deleted')) draw(); }
  });
  paint();
};

/* =====================================================================
   ALERTS & NOTIFICATIONS
   ===================================================================== */
async function computeAlerts() {
  if (!hasRole(MGR)) return [];
  const out = [], td = today(), soon = addDays(td, 3);
  const [fin, tasks, mats] = await Promise.all([loadFin(), Q(sb.from('production_tasks').select('*, agreements(agreement_no)').not('status', 'in', '(completed,ready)').lt('expected_date', td)).catch(() => []), Q(sb.from('materials').select('*')).catch(() => [])]);
  fin.agr.filter(a => !['delivered', 'completed', 'cancelled'].includes(a.status) && a.expected_delivery).forEach(a => {
    if (a.expected_delivery < td) out.push({ k: 'late', lvl: 'err', title: t('al_delayed_order', a.agreement_no), body: `${a.customers ? a.customers.full_name : ''} · ${t('expected_delivery')}: ${fmtDate(a.expected_delivery)}`, link: 'agreement/' + a.id });
    else if (a.expected_delivery <= soon) out.push({ k: 'soon', lvl: 'warn', title: t('al_delivery_soon', a.agreement_no), body: `${a.customers ? a.customers.full_name : ''} · ${fmtDate(a.expected_delivery)}`, link: 'agreement/' + a.id });
  });
  tasks.forEach(x => out.push({ k: 'ptask', lvl: 'warn', title: t('al_task_delayed', x.title), body: `${x.agreements ? x.agreements.agreement_no : ''} · ${fmtDate(x.expected_date)}`, link: 'production' }));
  const unpaid = fin.agr.filter(a => ['delivered', 'completed'].includes(a.status) && a._bal > 0.005);
  if (unpaid.length) out.push({ k: 'debt', lvl: 'warn', title: t('al_unpaid_delivered', unpaid.length), body: fmtMoney(unpaid.reduce((s, a) => s + a._bal, 0)), link: 'debts' });
  mats.filter(m => Number(m.quantity) <= Number(m.min_quantity)).forEach(m => out.push({ k: 'stock', lvl: 'warn', title: t('al_low_stock', m.name), body: `${Number(m.quantity)} ${m.unit}`, link: 'inventory' }));
  return out;
}
async function refreshAlerts() {
  if (!hasRole(MGR)) return;
  try {
    S.alerts = await computeAlerts();
    const { count } = await sb.from('notifications').select('id', { count: 'exact', head: true }).eq('is_read', false);
    S.unread = count || 0;
  } catch (e) { console.warn(e); }
  updateBell();
}
function updateBell() { const d = $('#bellDot'); if (d) { const n = (S.alerts || []).length + (S.unread || 0); d.hidden = !n; d.textContent = n > 99 ? '99+' : n; } }

VIEWS.notifications = async () => {
  const [list] = await Promise.all([Q(sb.from('notifications').select('*').order('created_at', { ascending: false }).limit(200)), loadFin(true)]);
  const alerts = await computeAlerts(); S.alerts = alerts; S.unread = list.filter(n => !n.is_read).length; updateBell();
  const nLink = n => n.kind === 'low_stock' ? 'inventory' : (n.ref_id && isUUID(n.ref_id) ? 'agreement/' + n.ref_id : 'notifications');
  const title = n => n.kind === 'agreement' ? t('n_new_agreement', n.title.replace(/^New agreement /, '')) : n.kind === 'payment' ? t('n_new_payment', n.title.replace(/^New payment /, '')) : n.kind === 'low_stock' ? t('al_low_stock', n.title.replace(/^Low stock: /, '')) : n.title;
  const body = n => n.kind === 'payment' ? fmtMoney(n.body) : esc(n.body || '');
  $('#view').innerHTML = pageHead(t('nav_notifications'), btn('readall', 'check', t('mark_all_read'))) +
    `<div class="card"><h3>${esc(t('important_alerts'))}</h3>${alerts.length ? `<ul class="alert-list">${alerts.map(a => `<li class="${a.lvl}"><a href="#/${esc(a.link)}"><b>${esc(a.title)}</b><span>${esc(a.body)}</span></a></li>`).join('')}</ul>` : emptyState('check', 'no_alerts')}</div>
     <div class="card"><h3>${esc(t('system_events'))}</h3>${list.length ? `<ul class="notif-list">${list.map(n => `<li class="${n.is_read ? '' : 'unread'}"><a href="#/${esc(nLink(n))}" data-act="open" data-id="${esc(n.id)}"><b>${esc(title(n))}</b><span>${body(n)}</span><small>${fmtDateTime(n.created_at)}</small></a>
       <span class="row-acts">${n.is_read ? '' : ib('read', 'check', t('mark_read'), n.id)}${ib('del', 'trash', t('delete'), n.id, 'danger')}</span></li>`).join('')}</ul>` : emptyState('bell', 'no_notifications')}</div>`;
  const re = () => VIEWS.notifications();
  bindActs($('#view'), {
    readall: async () => { if (await act(async () => { await Q(sb.from('notifications').update({ is_read: true }).eq('is_read', false)); })) re(); },
    read: async id => { if (await act(async () => { await Q(sb.from('notifications').update({ is_read: true }).eq('id', id)); })) re(); },
    open: id => { sb.from('notifications').update({ is_read: true }).eq('id', id).then(() => { }); },
    del: async id => { if (await act(async () => { await Q(sb.from('notifications').delete().eq('id', id)); })) re(); }
  });
};

/* =====================================================================
   EMPLOYEES (staff accounts)
   ===================================================================== */
VIEWS.employees = async () => {
  dropLookups('profiles'); const people = await lookup('profiles');
  const [ptasks, tasks] = await Promise.all([Q(sb.from('production_tasks').select('assigned_to,status,title,expected_date,actual_date')).catch(() => []), Q(sb.from('tasks').select('*')).catch(() => [])]);
  const canOwner = role() === 'owner';
  const roleOpts = ROLES.filter(r => canOwner || r !== 'owner').map(r => [r, t('role_' + r)]);
  const cols = [{ h: t('full_name'), f: p => `<b>${esc(p.full_name)}</b>${p.id === S.user.id ? ` <span class="badge">${esc(t('you'))}</span>` : ''}<div class="muted sm">${esc(p.email || '')}</div>` }, { h: t('phone'), f: p => esc(p.phone || '—') },
    { h: t('role'), f: p => esc(t('role_' + p.role)) }, { h: t('status'), f: p => `<span class="badge ${p.is_active ? 'b-delivered' : 'b-cancelled'}">${esc(t(p.is_active ? 'active' : 'inactive'))}</span>` },
    { h: t('open_tasks'), cls: 'num', f: p => tasks.filter(x => x.assigned_to === p.id && x.status !== 'done').length + ptasks.filter(x => x.assigned_to === p.id && !['completed', 'ready'].includes(x.status)).length },
    { h: t('actions'), cls: 'acts', f: p => `<div class="row-acts">${ib('hist', 'list', t('work_history'), p.id)}${ib('edit', 'edit', t('edit'), p.id)}</div>` }];
  $('#view').innerHTML = pageHead(t('nav_employees'), btn('add', 'plus', t('add_staff'), '', 'primary'), esc(t('staff_help'))) + `<div class="card">${tableHTML(cols, people)}</div>`;
  const rel = () => VIEWS.employees();
  bindActs($('#view'), {
    edit: id => {
      const p = people.find(x => x.id === id), self = id === S.user.id, locked = (p.role === 'owner' && !canOwner);
      const m = modal(t('edit') + ' — ' + p.full_name, `<form class="form grid2"><label class="fld"><span>${esc(t('full_name'))}</span><input name="full_name" value="${esc(p.full_name)}" required></label>
        <label class="fld"><span>${esc(t('phone'))}</span><input name="phone" value="${esc(p.phone || '')}"></label>
        <label class="fld"><span>${esc(t('role'))}</span><select name="role" ${self || locked ? 'disabled' : ''}>${roleOpts.map(o => `<option value="${o[0]}" ${o[0] === p.role ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}${roleOpts.some(o => o[0] === p.role) ? '' : `<option value="${p.role}" selected>${esc(t('role_' + p.role))}</option>`}</select></label>
        <label class="fld chk"><input type="checkbox" name="is_active" ${p.is_active ? 'checked' : ''} ${self || locked ? 'disabled' : ''}><span>${esc(t('active'))}</span></label>
        ${self ? `<p class="muted sm wide">${esc(t('self_lock'))}</p>` : ''}<div class="form-actions wide"><button class="btn primary">${esc(t('save'))}</button></div></form>`, { size: 'md' });
      $('form', m.el).onsubmit = async e => {
        e.preventDefault(); const f = e.target.elements; const upd = { full_name: f.full_name.value.trim(), phone: f.phone.value.trim() || null };
        if (!self && !locked) { upd.role = f.role.value; upd.is_active = f.is_active.checked; }
        if (await act(async () => { await Q(sb.from('profiles').update(upd).eq('id', id)); }, 'saved')) { m.close(); dropLookups('profiles'); rel(); }
      };
    },
    hist: id => {
      const p = people.find(x => x.id === id);
      const rows = [...tasks.filter(x => x.assigned_to === id).map(x => ({ title: x.title, st: t('ts_' + x.status), d: x.deadline })), ...ptasks.filter(x => x.assigned_to === id).map(x => ({ title: x.title, st: t('ps_' + x.status), d: x.actual_date || x.expected_date }))];
      modal(t('work_history') + ' — ' + p.full_name, tableHTML([{ h: t('title'), f: r => esc(r.title) }, { h: t('status'), f: r => esc(r.st) }, { h: t('date'), f: r => fmtDate(r.d) }], rows, 'no_tasks'), { size: 'md' });
    },
    add: () => {
      const m = modal(t('add_staff'), `<form class="form grid2"><label class="fld"><span>${esc(t('full_name'))} *</span><input name="full_name" required></label>
        <label class="fld"><span>${esc(t('email'))} *</span><input type="email" name="email" required autocomplete="off"></label>
        <label class="fld"><span>${esc(t('temp_password'))} *</span><input type="text" name="password" minlength="8" required autocomplete="off"></label>
        <label class="fld"><span>${esc(t('role'))}</span><select name="role">${roleOpts.filter(o => o[0] !== 'owner').map(o => `<option value="${o[0]}">${esc(o[1])}</option>`).join('')}</select></label>
        <p class="muted sm wide">${esc(t('add_staff_note'))}</p><div class="form-actions wide"><button class="btn primary">${esc(t('create_account'))}</button></div></form>`, { size: 'md' });
      $('form', m.el).onsubmit = async e => {
        e.preventDefault(); const f = e.target.elements;
        const ok = await act(async () => {
          // separate, non-persistent client so the admin session is untouched
          const tmp = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'fs-staff-create' } });
          const { data, error } = await tmp.auth.signUp({ email: f.email.value.trim(), password: f.password.value, options: { data: { full_name: f.full_name.value.trim() } } });
          if (error) throw error;
          if (!data.user || (data.user.identities && !data.user.identities.length)) throw new Error(t('err_email_exists'));
          await Q(sb.from('profiles').update({ role: f.role.value, is_active: true, full_name: f.full_name.value.trim() }).eq('id', data.user.id));
        }, 'staff_created');
        if (ok) { m.close(); dropLookups('profiles'); rel(); }
      };
    }
  });
};

/* =====================================================================
   AUDIT LOG
   ===================================================================== */
VIEWS.audit = async () => {
  const [rows] = await Promise.all([Q(sb.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(500)), lookup('profiles')]);
  let q = '', tb = '';
  const tables = [...new Set(rows.map(r => r.table_name))].sort();
  $('#view').innerHTML = pageHead(t('nav_audit'), btn('export', 'download', t('export_csv')), esc(t('audit_help'))) +
    `<div class="card"><div class="toolbar"><div class="search">${ic('search')}<input type="search" id="q" placeholder="${esc(t('search'))}…"></div><select id="tb"><option value="">${esc(t('all'))}</option>${tables.map(x => `<option>${esc(x)}</option>`).join('')}</select></div><div id="box"></div></div>`;
  const short = r => { let s = JSON.stringify(r.details || {}); if (r.details && r.details.public_token) s = s.replace(r.details.public_token, '[token]'); return s.length > 140 ? s.slice(0, 140) + '…' : s; };
  const cols = [{ h: t('date'), f: r => fmtDateTime(r.created_at) }, { h: t('user'), f: r => esc(profName(r.user_id)) }, { h: t('table'), f: r => esc(r.table_name) }, { h: t('action'), f: r => `<span class="badge">${esc(r.action)}</span>` }, { h: t('details'), f: r => `<code class="sm">${esc(short(r))}</code>` }];
  let list = rows;
  const paint = () => { const ql = q.toLowerCase(); list = rows.filter(r => (!tb || r.table_name === tb) && (!ql || (short(r) + profName(r.user_id) + r.table_name).toLowerCase().includes(ql))); $('#box').innerHTML = tableHTML(cols, list); };
  $('#q').oninput = debounce(e => { q = e.target.value; paint(); }, 150); $('#tb').onchange = e => { tb = e.target.value; paint(); };
  bindActs($('#view'), { export: () => exportCSV('audit-log', cols.map(c => c.h), list.map(r => cols.map(c => c.f(r)))) });
  paint();
};

/* =====================================================================
   DASHBOARD
   ===================================================================== */
function barChart(labels, a, b, nameA, nameB) {
  const W = 560, H = 220, pl = 8, pb = 26, pt = 12, max = Math.max(1, ...a, ...b), n = labels.length, gw = (W - pl * 2) / n, bw = Math.min(26, gw / 2.6);
  let g = '';
  for (let i = 0; i <= 3; i++) { const y = pt + (H - pt - pb) * (i / 3); g += `<line x1="${pl}" x2="${W - pl}" y1="${y}" y2="${y}" class="grid"/>`; }
  labels.forEach((l, i) => {
    const cx = pl + gw * i + gw / 2, h1 = (H - pt - pb) * a[i] / max, h2 = (H - pt - pb) * b[i] / max;
    g += `<rect x="${cx - bw - 1}" y="${H - pb - h1}" width="${bw}" height="${h1}" rx="3" class="s1"><title>${esc(nameA)}: ${esc(fmtMoney(a[i]))}</title></rect>
          <rect x="${cx + 1}" y="${H - pb - h2}" width="${bw}" height="${h2}" rx="3" class="s2"><title>${esc(nameB)}: ${esc(fmtMoney(b[i]))}</title></rect>
          <text x="${cx}" y="${H - 8}" text-anchor="middle" class="lbl">${esc(l)}</text>`;
  });
  return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="${esc(nameA)} / ${esc(nameB)}">${g}</svg>
    <div class="legend"><span><i class="sw s1"></i>${esc(nameA)}</span><span><i class="sw s2"></i>${esc(nameB)}</span></div>`;
}
const monthKey = iso => String(iso).slice(0, 7);
function last6Months() { const out = [], d = new Date(); d.setDate(1); for (let i = 5; i >= 0; i--) { const x = new Date(d.getFullYear(), d.getMonth() - i, 1); out.push(localISO(x).slice(0, 7)); } return out; }
const kpi = (label, val, cls = '', icn = '') => `<div class="kpi ${cls}">${icn ? `<span class="kpi-ic">${ic(icn)}</span>` : ''}<span>${esc(label)}</span><b>${val}</b></div>`;

VIEWS.dashboard = async () => {
  const v = $('#view');
  const hello = `<p class="muted">${esc(t('welcome'))}, <b>${esc(S.profile.full_name)}</b> · ${esc(t('role_' + role()))}</p>`;
  if (!hasRole(['owner', 'admin', 'accountant', 'sales'])) {   // production / delivery: operational dashboard only (no money)
    const [orders, tasks, dels] = await Promise.all([ordersList(), Q(sb.from('production_tasks').select('*')).catch(() => []), Q(sb.from('deliveries').select('*')).catch(() => [])]);
    const c = s => orders.filter(o => o.status === s).length;
    const up = orders.filter(o => o.expected_delivery && !['delivered', 'completed', 'cancelled'].includes(o.status)).sort((a, b) => a.expected_delivery.localeCompare(b.expected_delivery)).slice(0, 8);
    v.innerHTML = pageHead(t('nav_dashboard'), '', hello) + `<div class="kpis">${kpi(t('st_approved'), c('approved'), '', 'file')}${kpi(t('st_in_production'), c('in_production'), '', 'tool')}${kpi(t('st_ready'), c('ready'), '', 'box')}${kpi(t('st_delivered'), c('delivered'), '', 'truck')}
      ${kpi(t('delayed'), tasks.filter(x => x.expected_date && x.expected_date < today() && !['completed', 'ready'].includes(x.status)).length, 'warn', 'alert')}${kpi(t('ds_scheduled'), dels.filter(d => d.status === 'scheduled').length, '', 'truck')}</div>
      <div class="card"><h3>${esc(t('upcoming_deliveries'))}</h3>${tableHTML([{ h: t('agreement_no'), f: o => `<b>${esc(o.agreement_no)}</b>` }, { h: t('customer'), f: o => esc(o.customer_name) }, { h: t('expected_delivery'), f: o => fmtDate(o.expected_delivery) }, { h: t('status'), f: o => badge('st', o.status) }], up)}</div>`;
    return;
  }
  const finRole = hasRole(FIN);
  const [fin, recentCust, exps] = await Promise.all([loadFin(true), Q(sb.from('customers').select('id,full_name,phone,created_at').eq('is_archived', false).order('created_at', { ascending: false }).limit(5)), finRole ? Q(sb.from('expenses').select('amount,spent_on').limit(20000)) : Promise.resolve([])]);
  const { count } = await sb.from('customers').select('id', { count: 'exact', head: true }).eq('is_archived', false);
  const A = fin.agr, live = A.filter(a => a.status !== 'cancelled'), cnt = s => A.filter(a => a.status === s).length;
  const sales = live.reduce((s, a) => s + Number(a.total), 0), received = fin.pay.reduce((s, p) => s + Number(p.amount), 0), outstanding = live.reduce((s, a) => s + a._bal, 0), expenses = exps.reduce((s, e) => s + Number(e.amount), 0);
  const active = A.filter(a => !['completed', 'cancelled'].includes(a.status)).length;
  const months = last6Months(), mA = months.map(m => live.filter(a => monthKey(a.agreement_date) === m).reduce((s, a) => s + Number(a.total), 0)), mB = months.map(m => fin.pay.filter(p => monthKey(p.paid_on) === m).reduce((s, p) => s + Number(p.amount), 0));
  const td = today(), in14 = addDays(td, 14);
  const upcoming = A.filter(a => a.expected_delivery && a.expected_delivery >= td && a.expected_delivery <= in14 && !['delivered', 'completed', 'cancelled'].includes(a.status)).sort((x, y) => x.expected_delivery.localeCompare(y.expected_delivery)).slice(0, 6);
  const alerts = hasRole(MGR) ? await computeAlerts() : []; if (hasRole(MGR)) { S.alerts = alerts; updateBell(); }
  const dist = STATUSES.map(s => [s, cnt(s)]).filter(x => x[1] > 0), totalN = A.length || 1;
  v.innerHTML = pageHead(t('nav_dashboard'), hasRole(['owner', 'admin', 'sales']) ? `<a class="btn primary" href="#/agreement-new">${ic('plus')}<span>${esc(t('new_agreement'))}</span></a>` : '', hello) +
    `<div class="kpis">${kpi(t('total_customers'), count || 0, '', 'users')}${kpi(t('total_agreements'), A.length, '', 'file')}${kpi(t('active_agreements'), active, '', 'refresh')}${kpi(t('completed_agreements'), cnt('completed'), '', 'check')}${kpi(t('cancelled_agreements'), cnt('cancelled'), '', 'x')}
      ${kpi(t('total_sales'), fmtMoney(sales), '', 'chart')}${kpi(t('total_received'), fmtMoney(received), 'good', 'card')}${kpi(t('outstanding'), fmtMoney(outstanding), outstanding > 0.005 ? 'warn' : '', 'alert')}
      ${finRole ? kpi(t('total_expenses'), fmtMoney(expenses), '', 'wallet') + kpi(t('est_profit'), fmtMoney(received - expenses), received - expenses >= 0 ? 'good' : 'warn', 'wallet') : ''}
      ${kpi(t('pending_orders'), cnt('pending') + cnt('approved'), '', 'list')}${kpi(t('orders_in_production'), cnt('in_production'), '', 'tool')}${kpi(t('ready_orders'), cnt('ready'), '', 'box')}${kpi(t('delivered_orders'), cnt('delivered'), '', 'truck')}</div>
     ${finRole ? `<p class="muted sm note-profit">${esc(t('profit_note'))}</p>` : ''}
     <div class="grid2"><div class="card"><h3>${esc(t('sales_chart'))}</h3>${barChart(months.map(m => m.slice(2).replace('-', '/')), mA, mB, t('total_sales'), t('total_received'))}</div>
      <div class="card"><h3>${esc(t('agreements_by_status'))}</h3>${dist.length ? `<div class="stack">${dist.map(([s, n]) => `<span class="b-${s}" style="width:${n / totalN * 100}%" title="${esc(t('st_' + s))}: ${n}"></span>`).join('')}</div>
        <ul class="dist">${dist.map(([s, n]) => `<li>${badge('st', s)}<b>${n}</b></li>`).join('')}</ul>` : emptyState('file', 'no_agreements')}</div></div>
     <div class="grid2"><div class="card"><div class="card-h"><h3>${esc(t('recent_agreements'))}</h3><a href="#/agreements">${esc(t('view_all'))}</a></div>${tableHTML([{ h: t('agreement_no'), f: a => `<a href="#/agreement/${esc(a.id)}">${esc(a.agreement_no)}</a>` }, { h: t('customer'), f: a => esc(a.customers ? a.customers.full_name : '') }, { h: t('total'), cls: 'num', f: a => fmtMoney(a.total) }, { h: t('status'), f: a => badge('st', a.status) }], A.slice(0, 5), 'no_agreements')}</div>
      <div class="card"><div class="card-h"><h3>${esc(t('recent_payments'))}</h3><a href="#/payments">${esc(t('view_all'))}</a></div>${tableHTML([{ h: t('receipt_no'), f: p => `<a href="#" data-act="rcpt" data-id="${esc(p.id)}">${esc(p.receipt_no)}</a>` }, { h: t('customer'), f: p => esc(p.customers ? p.customers.full_name : '') }, { h: t('date'), f: p => fmtDate(p.paid_on) }, { h: t('amount'), cls: 'num', f: p => fmtMoney(p.amount) }], fin.pay.slice(0, 5), 'no_payments')}</div></div>
     <div class="grid2"><div class="card"><div class="card-h"><h3>${esc(t('recent_customers'))}</h3><a href="#/customers">${esc(t('view_all'))}</a></div>${tableHTML([{ h: t('full_name'), f: c => `<a href="#/customer/${esc(c.id)}">${esc(c.full_name)}</a>` }, { h: t('phone'), f: c => esc(c.phone) }, { h: t('registered'), f: c => fmtDate(c.created_at) }], recentCust)}</div>
      <div class="card"><h3>${esc(t('upcoming_deliveries'))}</h3>${tableHTML([{ h: t('agreement_no'), f: a => `<a href="#/agreement/${esc(a.id)}">${esc(a.agreement_no)}</a>` }, { h: t('customer'), f: a => esc(a.customers ? a.customers.full_name : '') }, { h: t('expected_delivery'), f: a => fmtDate(a.expected_delivery) }, { h: t('status'), f: a => badge('st', a.status) }], upcoming, 'no_upcoming')}</div></div>
     ${alerts.length ? `<div class="card"><div class="card-h"><h3>${esc(t('important_alerts'))}</h3><a href="#/notifications">${esc(t('view_all'))}</a></div><ul class="alert-list">${alerts.slice(0, 6).map(a => `<li class="${a.lvl}"><a href="#/${esc(a.link)}"><b>${esc(a.title)}</b><span>${esc(a.body)}</span></a></li>`).join('')}</ul></div>` : ''}`;
  bindActs(v, { rcpt: id => openReceipt(id) });
};

/* =====================================================================
   REPORTS
   ===================================================================== */
const REPORT_TYPES = ['sales', 'payments', 'debts', 'customers', 'agreements', 'production', 'delivery', 'expenses', 'profit', 'inventory'];
function gkey(iso, g) {
  if (g === 'day') return iso; if (g === 'year') return iso.slice(0, 4); if (g === 'month') return iso.slice(0, 7);
  const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return localISO(d);
}
const glabel = (k, g) => g === 'week' ? t('week_of') + ' ' + fmtDate(k) : g === 'day' ? fmtDate(k) : k;
async function buildReport(type, { from, to, group }) {
  const inR = d => d && (!from || d >= from) && (!to || d <= to);
  const sum = (arr, f) => arr.reduce((s, x) => s + Number(f(x) || 0), 0);
  const F = fmtMoney;
  const fin = await loadFin(true);
  const agr = fin.agr.filter(a => inR(a.agreement_date)), live = agr.filter(a => a.status !== 'cancelled'), pays = fin.pay.filter(p => inR(p.paid_on));
  let head = [], rows = [], foot = null, summary = [];
  if (type === 'sales') {
    const keys = [...new Set([...live.map(a => gkey(a.agreement_date, group)), ...pays.map(p => gkey(p.paid_on, group))])].sort();
    head = [t('period'), t('total_agreements'), t('subtotal'), t('discount'), t('net_sales'), t('total_received')];
    rows = keys.map(k => { const A = live.filter(a => gkey(a.agreement_date, group) === k), P = pays.filter(p => gkey(p.paid_on, group) === k); return [glabel(k, group), A.length, F(sum(A, a => a.subtotal)), F(sum(A, a => a.discount)), F(sum(A, a => a.total)), F(sum(P, p => p.amount))]; });
    foot = [t('total'), live.length, F(sum(live, a => a.subtotal)), F(sum(live, a => a.discount)), F(sum(live, a => a.total)), F(sum(pays, p => p.amount))];
  } else if (type === 'payments') {
    head = [t('date'), t('receipt_no'), t('customer'), t('agreement_no'), t('payment_method'), t('amount')];
    rows = pays.map(p => [fmtDate(p.paid_on), p.receipt_no, p.customers ? p.customers.full_name : '', p.agreements ? p.agreements.agreement_no : '', methodLabel(p.method), F(p.amount)]);
    foot = ['', '', '', '', t('total'), F(sum(pays, p => p.amount))];
    METHODS.forEach(m => { const s = sum(pays.filter(p => p.method === m), p => p.amount); if (s) summary.push(`${methodLabel(m)}: ${F(s)}`); });
  } else if (type === 'debts') {
    const d = live.filter(a => a._bal > 0.005).sort((x, y) => y._bal - x._bal);
    head = [t('agreement_no'), t('customer'), t('phone'), t('total'), t('paid'), t('balance')];
    rows = d.map(a => [a.agreement_no, a.customers ? a.customers.full_name : '', a.customers ? a.customers.phone : '', F(a.total), F(a._paid), F(a._bal)]);
    foot = ['', '', t('total'), F(sum(d, a => a.total)), F(sum(d, a => a._paid)), F(sum(d, a => a._bal))];
  } else if (type === 'customers') {
    const cs = await Q(sb.from('customers').select('*').eq('is_archived', false).order('created_at', { ascending: false }).limit(5000));
    head = [t('full_name'), t('phone'), t('registered'), t('total_agreements'), t('total'), t('paid'), t('balance')];
    rows = cs.filter(c => inR(String(c.created_at).slice(0, 10))).map(c => { const A = fin.agr.filter(a => a.customer_id === c.id && a.status !== 'cancelled'); return [c.full_name, c.phone, fmtDate(c.created_at), A.length, F(sum(A, a => a.total)), F(sum(A, a => a._paid)), F(sum(A, a => a._bal))]; });
  } else if (type === 'agreements') {
    head = [t('agreement_no'), t('date'), t('customer'), t('status'), t('total'), t('paid'), t('balance')];
    rows = agr.map(a => [a.agreement_no, fmtDate(a.agreement_date), a.customers ? a.customers.full_name : '', t('st_' + a.status), F(a.total), F(a._paid), F(a._bal)]);
    STATUSES.forEach(s => { const n = agr.filter(a => a.status === s).length; if (n) summary.push(`${t('st_' + s)}: ${n}`); });
  } else if (type === 'production') {
    const tk = (await Q(sb.from('production_tasks').select('*, agreements(agreement_no)').order('created_at', { ascending: false }).limit(5000))).filter(x => inR(String(x.created_at).slice(0, 10)));
    await lookup('profiles');
    head = [t('agreement_no'), t('task_title'), t('assigned_to'), t('status'), t('start_date'), t('expected_completion'), t('actual_completion'), t('delayed')];
    rows = tk.map(x => [x.agreements ? x.agreements.agreement_no : '', x.title, profName(x.assigned_to), t('ps_' + x.status), fmtDate(x.start_date), fmtDate(x.expected_date), fmtDate(x.actual_date), (x.expected_date && x.expected_date < today() && !['completed', 'ready'].includes(x.status)) || (x.actual_date && x.expected_date && x.actual_date > x.expected_date) ? t('yes') : t('no')]);
  } else if (type === 'delivery') {
    const dl = (await Q(sb.from('deliveries').select('*, agreements(agreement_no, customers(full_name))').order('created_at', { ascending: false }).limit(5000))).filter(x => inR(x.scheduled_date || String(x.created_at).slice(0, 10)));
    head = [t('agreement_no'), t('customer'), t('delivery_date'), t('delivery_address'), t('status')];
    rows = dl.map(x => [x.agreements ? x.agreements.agreement_no : '', x.agreements && x.agreements.customers ? x.agreements.customers.full_name : '', fmtDate(x.scheduled_date), x.address || '', t('ds_' + x.status)]);
  } else if (type === 'expenses') {
    const ex = (await Q(sb.from('expenses').select('*').order('spent_on', { ascending: false }).limit(20000))).filter(e => inR(e.spent_on));
    head = [t('date'), t('category'), t('description'), t('payment_method'), t('amount')];
    rows = ex.map(e => [fmtDate(e.spent_on), t('ex_' + e.category), e.description || '', methodLabel(e.method), F(e.amount)]);
    foot = ['', '', '', t('total'), F(sum(ex, e => e.amount))];
    ['materials', 'transport', 'salaries', 'rent', 'electricity', 'maintenance', 'other'].forEach(c => { const s = sum(ex.filter(e => e.category === c), e => e.amount); if (s) summary.push(`${t('ex_' + c)}: ${F(s)}`); });
  } else if (type === 'profit') {
    const ex = (await Q(sb.from('expenses').select('amount,spent_on').limit(20000))).filter(e => inR(e.spent_on));
    const g = group === 'day' || group === 'week' || group === 'month' || group === 'year' ? group : 'month';
    const keys = [...new Set([...live.map(a => gkey(a.agreement_date, g)), ...pays.map(p => gkey(p.paid_on, g)), ...ex.map(e => gkey(e.spent_on, g))])].sort();
    head = [t('period'), t('total_sales'), t('total_received'), t('total_expenses'), t('est_profit')];
    rows = keys.map(k => { const s = sum(live.filter(a => gkey(a.agreement_date, g) === k), a => a.total), r = sum(pays.filter(p => gkey(p.paid_on, g) === k), p => p.amount), e = sum(ex.filter(x => gkey(x.spent_on, g) === k), x => x.amount); return [glabel(k, g), F(s), F(r), F(e), F(r - e)]; });
    const S_ = sum(live, a => a.total), R_ = sum(pays, p => p.amount), E_ = sum(ex, e => e.amount);
    foot = [t('total'), F(S_), F(R_), F(E_), F(R_ - E_)];
    summary.push(`${t('outstanding')}: ${F(sum(live, a => a._bal))}`, t('profit_note'));
  } else if (type === 'inventory') {
    const ms = await Q(sb.from('materials').select('*').order('name'));
    head = [t('material_name'), t('category'), t('quantity'), t('min_quantity'), t('unit_cost'), t('stock_value'), t('status')];
    rows = ms.map(m => [m.name, m.category || '', `${Number(m.quantity)} ${m.unit}`, `${Number(m.min_quantity)} ${m.unit}`, F(m.unit_cost), F(m.quantity * m.unit_cost), Number(m.quantity) <= Number(m.min_quantity) ? t('low_stock') : 'OK']);
    foot = ['', '', '', '', t('total'), F(sum(ms, m => m.quantity * m.unit_cost)), ''];
  }
  return { head, rows, foot, summary };
}
const arrTable = (head, rows, foot, cls = 'tbl') => `<div class="table-wrap"><table class="${cls}"><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td data-label="${esc(head[i])}">${esc(plain(c))}</td>`).join('')}</tr>`).join('')}</tbody>${foot ? `<tfoot><tr>${foot.map(c => `<th>${esc(plain(c))}</th>`).join('')}</tr></tfoot>` : ''}</table></div>`;

VIEWS.reports = async () => {
  const y = new Date().getFullYear();
  const st = { type: 'sales', from: y + '-01-01', to: today(), group: 'month' };
  let cur_ = null;
  $('#view').innerHTML = pageHead(t('nav_reports')) + `<div class="card"><form class="toolbar wrapx" id="repF">
    <label class="inline-date"><span>${esc(t('report'))}</span><select id="rt">${REPORT_TYPES.map(r => `<option value="${r}">${esc(t('rp_' + r))}</option>`).join('')}</select></label>
    <label class="inline-date"><span>${esc(t('from'))}</span><input type="date" id="rf" value="${st.from}"></label><label class="inline-date"><span>${esc(t('to'))}</span><input type="date" id="rto" value="${st.to}"></label>
    <label class="inline-date" id="grpW"><span>${esc(t('group_by'))}</span><select id="rg">${['day', 'week', 'month', 'year'].map(g => `<option value="${g}" ${g === 'month' ? 'selected' : ''}>${esc(t('g_' + g))}</option>`).join('')}</select></label>
    <button class="btn primary" type="submit">${esc(t('run_report'))}</button></form>
    <div class="doc-actions" id="repAct" hidden>${btn('csv', 'download', 'CSV')}${btn('xls', 'download', 'Excel')}${btn('pdf', 'download', 'PDF')}${btn('print', 'printer', t('print'))}</div><div id="repOut"></div></div>`;
  const fx = () => { $('#grpW').hidden = !['sales', 'profit'].includes($('#rt').value); };
  $('#rt').onchange = fx; fx();
  const run = async e => {
    e && e.preventDefault();
    st.type = $('#rt').value; st.from = $('#rf').value; st.to = $('#rto').value; st.group = $('#rg').value;
    if (st.from && st.to && st.from > st.to) return toast(t('err_range'), 'err');
    const r = await act(() => buildReport(st.type, st)); if (!r || r === true) return;
    cur_ = r; $('#repAct').hidden = false;
    $('#repOut').innerHTML = (r.summary.length ? `<ul class="summary">${r.summary.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : '') + (r.rows.length ? arrTable(r.head, r.rows, r.foot) : emptyState('chart', 'no_data_range'));
  };
  $('#repF').onsubmit = run;
  const docHTML = () => docWrap(bizHead('rp_' + st.type, [['period', `${fmtDate(st.from)} → ${fmtDate(st.to)}`], ['date', fmtDate(today())]]) + (cur_.summary.length ? `<p class="doc-sm">${cur_.summary.map(esc).join(' · ')}</p>` : '') + arrTable(cur_.head, cur_.rows, cur_.foot, 'doc-tbl'));
  const fname = () => `${st.type}-${st.from}_${st.to}`;
  bindActs($('#view'), {
    csv: () => cur_ && exportCSV(fname(), cur_.head, cur_.foot ? [...cur_.rows, cur_.foot] : cur_.rows), xls: () => cur_ && exportXLS(fname(), cur_.head, cur_.foot ? [...cur_.rows, cur_.foot] : cur_.rows),
    print: () => cur_ && printHTML(docHTML()),
    pdf: () => { if (!cur_) return; const h = document.createElement('div'); h.innerHTML = docHTML(); savePDF(h.firstElementChild, fname() + '.pdf'); }
  });
  run();
};

/* =====================================================================
   SETTINGS (+ backup export)
   ===================================================================== */
VIEWS.settings = async () => {
  const s = S.settings;
  const fields = [{ k: 'business_name', l: 'business_name', req: 1 }, { k: 'logo_url', l: 'business_logo', type: 'image', bucket: 'branding', wide: 1 }, { k: 'address', l: 'address', wide: 1 },
    { k: 'phone', l: 'phone', type: 'tel' }, { k: 'whatsapp', l: 'whatsapp', type: 'tel' }, { k: 'email', l: 'email', type: 'email' },
    { k: 'currency', l: 'currency', req: 1, max: 10 }, { k: 'date_format', l: 'date_format', type: 'select', opts: [['DD/MM/YYYY', 'DD/MM/YYYY'], ['MM/DD/YYYY', 'MM/DD/YYYY'], ['YYYY-MM-DD', 'YYYY-MM-DD']] },
    { k: 'language', l: 'language', type: 'select', opts: [['en', 'English'], ['so', 'Soomaali']] }, { k: 'invoice_color', l: 'document_color', type: 'color' },
    { k: 'signature_name', l: 'signature_name' }, { k: 'signature_title', l: 'signature_title' },
    { k: 'invoice_footer', l: 'invoice_footer', type: 'textarea', wide: 1, rows: 2 }, { k: 'receipt_footer', l: 'receipt_footer', type: 'textarea', wide: 1, rows: 2 },
    { k: 'terms', l: 'terms', type: 'textarea', wide: 1, rows: 7 }, { k: 'portal_url', l: 'portal_url', type: 'url', wide: 1 }];
  $('#view').innerHTML = pageHead(t('nav_settings')) + `<div class="card"><form id="setF" class="form grid2">${fields.map(f => fieldHTML(f, s[f.k])).join('')}
    <p class="muted sm wide">${esc(t('portal_url_help'))}</p><div class="form-actions wide"><button class="btn primary">${esc(t('save'))}</button></div></form></div>
    ${role() === 'owner' ? `<div class="card"><h3>${esc(t('backup'))}</h3><p class="muted">${esc(t('backup_help'))}</p>${btn('backup', 'download', t('export_backup'))}</div>` : ''}`;
  bindUploads($('#view'));
  $('#setF').onsubmit = async e => {
    e.preventDefault(); const p = collect(e.target, fields);
    if (!p.business_name || !p.currency) return toast(t('err_required'), 'err');
    p.updated_at = new Date().toISOString();
    const ok = await act(async () => { S.settings = await Q(sb.from('settings').update(p).eq('id', 1).select().single()); }, 'saved');
    if (ok) { setLang(localStorage.getItem('fs_lang') || S.settings.language); renderShell(); route(); }
  };
  bindActs($('#view'), { backup: async () => {
    const tables = ['settings', 'profiles', 'customers', 'products', 'agreements', 'agreement_items', 'payments', 'production_tasks', 'deliveries', 'suppliers', 'materials', 'stock_movements', 'expenses', 'tasks', 'notifications', 'audit_logs'];
    const out = { exported_at: new Date().toISOString(), tables: {} };
    const ok = await act(async () => { for (const tb of tables) { const { data, error } = await sb.from(tb).select('*').limit(100000); out.tables[tb] = error ? { error: error.message } : data; } });
    if (ok) download(`backup-${today()}.json`, JSON.stringify(out, null, 1), 'application/json');
  } });
};

/* =====================================================================
   TRANSLATIONS  (English / Soomaali)  -  add a row [key, English, Somali] to add text
   ===================================================================== */
const I = { en: {}, so: {} };
[
 // navigation & roles
 ['nav_dashboard','Dashboard','Guddiga Maamulka'],['nav_customers','Customers','Macaamiisha'],['nav_products','Products','Alaabta'],['nav_agreements','Agreements','Heshiisyada'],
 ['nav_payments','Payments & Receipts','Lacagaha & Rasiidhada'],['nav_debts','Outstanding Debts','Daymaha Harsan'],['nav_production','Production','Soo-saarka'],['nav_delivery','Delivery','Gaarsiinta'],
 ['nav_inventory','Inventory','Bakhaarka'],['nav_suppliers','Suppliers','Alaab-qeybiyeyaasha'],['nav_expenses','Expenses','Kharashyada'],['nav_employees','Staff & Users','Shaqaalaha & Isticmaalayaasha'],
 ['nav_tasks','Tasks','Hawlaha'],['nav_reports','Reports','Warbixinada'],['nav_notifications','Notifications','Ogeysiisyada'],['nav_audit','Audit Log','Diiwaanka Hawlaha'],['nav_settings','Settings','Dejinta'],
 ['role_owner','Owner / Super Admin','Mulkiilaha / Maamule Sare'],['role_admin','Administrator','Maamule'],['role_accountant','Accountant','Xisaabiye'],['role_sales','Sales Staff','Shaqaalaha Iibka'],
 ['role_production','Production Staff','Shaqaalaha Soo-saarka'],['role_delivery','Delivery Staff','Shaqaalaha Gaarsiinta'],
 // auth
 ['login','Sign in','Gal'],['logout','Sign out','Ka bax'],['login_title','Welcome back','Soo dhawaw'],['login_sub','Sign in to manage your business.','Gal si aad u maamusho ganacsigaaga.'],
 ['login_tagline','Agreements, payments, production and delivery — in one place.','Heshiisyada, lacagaha, soo-saarka iyo gaarsiinta — hal meel.'],
 ['email','Email','Iimayl'],['password','Password','Erayga sirta ah'],['forgot_password','Forgot password?','Ma illowday erayga sirta ah?'],['forgot_help','Enter your email and we will send you a reset link.','Geli iimaylkaaga, waxaan kuu soo diri doonaa isku-xiraha cusboonaysiinta.'],
 ['send_reset','Send reset link','Dir isku-xiraha'],['reset_sent','Reset link sent. Check your email.','Isku-xiraha waa la diray. Hubi iimaylkaaga.'],['set_new_password','Set a new password','Dhig eray sir ah oo cusub'],
 ['new_password','New password','Eray sir ah oo cusub'],['confirm_password','Confirm password','Xaqiiji erayga sirta ah'],['pw_mismatch','Passwords do not match.','Erayada sirta ah isma laha.'],['pw_rule','At least 8 characters.','Ugu yaraan 8 xaraf.'],
 ['change_password','Change password','Beddel erayga sirta ah'],['my_profile','My profile','Xogtayda'],['pending_title','Account not active','Akoonka lama hawlgelin'],
 ['pending_body','Your account is waiting for approval. Ask the owner or an administrator to activate it.','Akoonkaaga waa la sugayaa oggolaansho. Weydii mulkiilaha ama maamulaha inuu hawlgeliyo.'],
 ['no_profile','No staff profile was found for this login. Contact the administrator.','Wax profile shaqaale ah looma helin galkan. La xiriir maamulaha.'],
 ['setup_title','Setup required','Dejin ayaa loo baahan yahay'],['setup_body','Open app.js and enter your Supabase project URL and public anon key at the top of the file:','Fur app.js oo geli URL-ka mashruuca Supabase iyo furaha anon ee dadweynaha xagga sare ee faylka:'],
 ['setup_hint','Never use the service_role key here. Then run the SQL migration in Supabase.','Marnaba ha isticmaalin furaha service_role halkan. Kadibna ku ordi SQL-ka migration-ka Supabase.'],
 ['cdn_failed','A required library could not be loaded. Check your internet connection and reload.','Maktabad looga baahan yahay lama soo dejin karin. Hubi internetka oo dib u soo rar.'],
 // common
 ['add','Add','Ku dar'],['edit','Edit','Wax ka beddel'],['delete','Delete','Tirtir'],['view','View','Fiiri'],['save','Save','Keydi'],['cancel','Cancel','Jooji'],['close','Close','Xidh'],['back','Back','Dib u noqo'],
 ['search','Search','Raadi'],['all','All','Dhammaan'],['actions','Actions','Ficillo'],['status','Status','Xaaladda'],['date','Date','Taariikhda'],['total','Total','Wadarta'],['paid','Paid','La bixiyay'],
 ['balance','Balance','Haraaga'],['amount','Amount','Qadarka'],['notes','Notes','Qoraallo'],['description','Description','Faahfaahin'],['category','Category','Qaybta'],['type','Type','Nooca'],['new','New','Cusub'],
 ['yes','Yes','Haa'],['no','No','Maya'],['from','From','Laga bilaabo'],['to','To','Ilaa'],['period','Period','Muddada'],['title','Title','Cinwaan'],['details','Details','Faahfaahin'],['user','User','Isticmaale'],
 ['table','Table','Shaxda'],['action','Action','Ficil'],['loading','Loading','Waa la rarayaa'],['retry','Retry','Isku day mar kale'],['refresh','Refresh','Cusboonaysii'],['share','Share','La wadaag'],
 ['print','Print','Daabac'],['download_pdf','Download PDF','Soo deji PDF'],['export_csv','Export CSV','Dhoofi CSV'],['copy_link','Copy link','Koobi isku-xiraha'],['copied','Copied','La koobiyeeyay'],
 ['confirm','Please confirm','Fadlan xaqiiji'],['yes_continue','Yes, continue','Haa, sii wad'],['save_anyway','Save anyway','Waa keydi'],['cancelled','Cancelled','Waa la joojiyay'],['saved','Saved successfully','Si guul leh ayaa loo keydiyay'],
 ['archived','Archived','La kaydiyay (archive)'],['deleted','Deleted','La tirtiray'],['archive','Archive','Archive samee'],['remove','Remove','Ka saar'],['empty','Nothing here yet.','Weli wax halkan kuma jiraan.'],
 ['n_records','{0} records','{0} diiwaan'],['language','Language','Luqadda'],['theme','Theme','Muuqaalka'],['not_found','Record not found.','Diiwaanka lama helin.'],
 ['confirm_delete','Delete this record permanently? This cannot be undone.','Ma tirtirtaa diiwaankan weligiis? Dib looma soo celin karo.'],['confirm_archive','Archive this record? It will be hidden from lists but kept in the database.','Ma archive-gareynaa diiwaankan? Liisaska ayaa laga qarin doonaa laakiin xogta waa la haynayaa.'],
 ['welcome','Welcome','Soo dhawaw'],['view_all','View all','Arag dhammaan'],['you','You','Adiga'],['active','Active','Firfircoon'],['inactive','Inactive','Aan firfircoonayn'],['role','Role','Doorka'],
 // errors
 ['err_duplicate','This record already exists (duplicate).','Diiwaankan horey ayuu u jiray (nuqul).'],['err_inuse','This record is in use by other records. Archive it instead.','Diiwaankan waxaa isticmaalaya diiwaano kale. Beddelkeeda archive samee.'],
 ['err_perm','You do not have permission to do this.','Ma haysatid oggolaansho aad ku samayso arrintan.'],['err_login','Wrong email or password.','Iimaylka ama erayga sirta ah waa khalad.'],
 ['err_network','Network problem. Check your connection.','Cilad shabakad. Hubi xiriirka internetka.'],['err_phone','Enter a valid phone number.','Geli lambar taleefan sax ah.'],['err_amount','Enter an amount greater than zero.','Geli qadar ka weyn eber.'],
 ['err_customer','Select a customer.','Dooro macmiil.'],['err_one_item','Add at least one furniture item.','Ku dar ugu yaraan hal shay oo alaab ah.'],['err_item_desc','Every item needs a description.','Shay kasta wuxuu u baahan yahay faahfaahin.'],
 ['err_item_num','Quantity must be above zero and price cannot be negative.','Tirada waa inay ka weyn tahay eber, qiimuhuna ma noqon karo mid taban.'],['err_discount','Discount cannot be more than the subtotal.','Dhimistu ma dhaafi karto wadarta hoose.'],
 ['err_advance','Advance payment cannot be more than the total.','Lacagta hore ma dhaafi karto wadarta.'],['err_date','Enter the agreement date.','Geli taariikhda heshiiska.'],['err_delivery_date','Delivery date cannot be before the agreement date.','Taariikhda gaarsiintu ma ahaan kartaa mid ka hor taariikhda heshiiska.'],
 ['err_delivery_date_req','Choose a delivery date for scheduled deliveries.','Dooro taariikh gaarsiin oo loo qorsheeyay.'],['err_overpay','Payment is more than the remaining balance.','Lacagtu way ka badan tahay haraaga.'],
 ['err_locked','This agreement can no longer be edited by your role.','Heshiiskan doorkaaga ma beddeli karo.'],['err_image','Please choose an image file.','Fadlan dooro sawir.'],['err_image_size','Image is too large (max 4.5 MB).','Sawirku aad buu u weyn yahay (ugu badnaan 4.5 MB).'],
 ['err_email_exists','This email is already registered.','Iimaylkan horey ayaa loo diiwaan geliyay.'],['err_range','"From" date must be before "To" date.','Taariikhda "Laga bilaabo" waa inay ka hor timaado "Ilaa".'],['err_required','Please fill all required fields.','Fadlan buuxi dhammaan meelaha loo baahan yahay.'],
 ['pdf_unavailable','PDF library not loaded. Opening the print dialog instead — choose "Save as PDF".','Maktabadda PDF lama rarin. Waxaa furmaya daabacaadda — dooro "Save as PDF".'],
 // customers
 ['customer','Customer','Macmiil'],['full_name','Full name','Magaca oo buuxa'],['phone','Phone number','Lambarka taleefanka'],['phone2','Alternative phone','Taleefan kale'],['address','Address','Cinwaanka'],
 ['registered','Registration date','Taariikhda diiwaangelinta'],['dup_name_warn','A customer with this name already exists. Save anyway?','Macmiil magacan leh horey ayuu u jiray. Ma keydisaa si kastaba?'],
 ['total_agreements','Agreements','Heshiisyada'],['total_sales','Total sales','Wadarta iibka'],['total_received','Money received','Lacagta la helay'],['outstanding','Outstanding balance','Haraaga lagu leeyahay'],
 ['agreement_history','Agreement history','Taariikhda heshiisyada'],['payment_history','Payment history','Taariikhda lacag-bixinta'],['new_agreement','New agreement','Heshiis cusub'],
 // products
 ['product','Product','Alaab'],['product_name','Product name','Magaca alaabta'],['dimensions','Dimensions','Cabbirka'],['material','Material','Walxaha'],['standard_price','Standard price','Qiimaha caadiga ah'],['custom_price','Custom price','Qiimaha gaarka ah'],
 ['availability','Availability','Helitaanka'],['available','Available','Waa jirtaa'],['unavailable','Unavailable','Ma jirto'],['image','Image','Sawir'],
 ['cat_beds','Beds','Sariiraha'],['cat_doors','Doors','Albaabada'],['cat_wardrobes','Wardrobes','Armaajooyinka'],['cat_tables','Tables','Miisaska'],['cat_chairs','Chairs','Kuraasta'],['cat_sofas','Sofas','Sofooyinka'],
 ['cat_cabinets','Kitchen cabinets','Kabadhada jikada'],['cat_custom','Custom furniture','Alaab loo sameeyay (custom)'],['cat_other','Other products','Alaab kale'],
 // agreements
 ['agreement','Agreement','Heshiis'],['agreement_no','Agreement no.','Lambarka heshiiska'],['agreement_date','Agreement date','Taariikhda heshiiska'],['expected_delivery','Expected delivery','Gaarsiinta la filayo'],
 ['search_agreements','Search by number, customer or phone','Ku raadi lambar, macmiil ama taleefan'],['no_agreements','No agreements yet.','Weli heshiis ma jiro.'],['edit_agreement','Edit agreement','Wax ka beddel heshiiska'],
 ['customer_info','Customer information','Xogta macmiilka'],['agreement_info','Agreement information','Xogta heshiiska'],['auto_generated','Generated automatically','Si toos ah ayaa loo sameeyaa'],['select_customer','Select customer','Dooro macmiil'],
 ['furniture_items','Furniture items','Alaabta guriga'],['add_item','Add item','Ku dar shay'],['custom_item','Custom item (type below)','Shay gaar ah (hoos ku qor)'],['product_description','Product description','Faahfaahinta alaabta'],
 ['quantity','Quantity','Tirada'],['unit_price','Unit price','Qiimaha hal-qayb'],['measurements','Measurements','Cabbirrada'],['color','Color','Midabka'],['item_total','Item total','Wadarta shayga'],
 ['additional_notes','Additional notes','Qoraallo dheeraad ah'],['visible_customer','shown to customer','macmiilka ayaa arki'],['staff_notes','Staff notes','Qoraallada shaqaalaha'],['staff_only','staff only','shaqaalaha oo keliya'],
 ['terms','Terms and conditions','Shuruudaha iyo xaaladaha'],['summary','Summary','Kooban'],['subtotal','Subtotal','Wadarta hoose'],['discount','Discount','Dhimis'],['advance_payment','Advance payment','Lacagta hore'],
 ['payment_method','Payment method','Habka lacag-bixinta'],['remaining_balance','Remaining balance','Haraaga'],['currency','Currency','Lacagta'],['save_agreement','Save agreement','Keydi heshiiska'],
 ['adv_failed','Agreement saved, but the advance payment failed:','Heshiiska waa la keydiyay, laakiin lacagta hore way fashilantay:'],
 ['st_pending','Pending','Sugaya'],['st_approved','Approved','La ansixiyay'],['st_in_production','In production','Waa la sameeyaa'],['st_ready','Ready','Diyaar'],['st_delivered','Delivered','La gaarsiiyay'],['st_completed','Completed','La dhammeeyay'],['st_cancelled','Cancelled','La joojiyay'],
 ['print_agreement','Print agreement','Daabac heshiiska'],['invoice','Invoice','Biilka (Invoice)'],['cancel_agreement','Cancel agreement','Jooji heshiiska'],['update_status','Update status','Cusboonaysii xaaladda'],
 ['confirm_cancel_agreement','Cancel this agreement? Payments already recorded stay on record.','Ma joojisaa heshiiskan? Lacagaha horey loo diiwaan geliyay way hadhayaan.'],['payment_progress','Payment progress','Horumarka lacag-bixinta'],
 ['production_delivery','Production & delivery','Soo-saarka & gaarsiinta'],['record_payment','Record payment','Diiwaan geli lacag'],
 ['qr_portal','QR code & customer portal','QR code & bogga macmiilka'],['qr_help','Customers scan this code to follow their order. The page shows only their own agreement and cannot be edited.','Macmiilku wuxuu iskaanayn karaa koodkan si uu u daawado dalabkiisa. Bogga wuxuu muujiyaa heshiiskiisa oo keliya, lamana beddeli karo.'],
 ['link_revoked','Link revoked','Isku-xirihii waa la jiray'],['open_portal','Open portal','Fur bogga'],['print_qr','Print QR','Daabac QR'],['regen_link','Regenerate link','Samee isku-xire cusub'],['restore_link','Create new link','Samee isku-xire cusub'],
 ['revoke_link','Revoke link','Ka noqo isku-xiraha'],['confirm_regen','Create a new link? The old link and QR code will stop working.','Ma sameyn isku-xire cusub? Kii hore iyo QR-kiisii way joogsan doonaan.'],['confirm_revoke','Revoke the public link? Customers will no longer be able to open it.','Ma joojisaa isku-xiraha dadweynaha? Macmiilku mar dambe ma fur karo.'],
 ['scan_to_track','Scan to track your order','Iskaan garee si aad u daawato dalabkaaga'],['h_created','Agreement created','Heshiiska waa la sameeyay'],['h_edited','Edited','La beddelay'],['h_token_changed','Public link regenerated','Isku-xiraha dadweynaha waa la cusboonaysiiyay'],
 ['h_token_revoked','Public link revoked/restored','Isku-xiraha dadweynaha waa la joojiyay/soo celiyay'],['h_payment','Payment','Lacag-bixin'],['h_payment_deleted','Payment deleted','Lacag-bixin la tirtiray'],
 // documents
 ['agreement_doc','Furniture Agreement','Heshiiska Alaabta'],['delivery_info','Delivery','Gaarsiinta'],['customer_signature','Customer signature','Saxiixa macmiilka'],['authorized_signature','Authorized signature','Saxiixa la oggolaaday'],
 ['invoice_no','Invoice no.','Lambarka biilka'],['bill_to','Bill to','Biilka loo diray'],['amount_due','Amount due','Lacagta la bixinayo'],['receipt','Receipt','Rasiid'],['receipt_no','Receipt no.','Lambarka rasiidka'],
 ['payment_date','Payment date','Taariikhda bixinta'],['received_from','Received from','Laga helay'],['previous_balance','Previous balance','Haraagii hore'],['amount_paid','Amount paid','Lacagta la bixiyay'],['reference','Reference','Tixraac'],
 ['wa_receipt','Hello {0}, receipt {1}: paid {2}. Remaining balance: {3}.','Salaan {0}, rasiidka {1}: waa la bixiyay {2}. Haraaga: {3}.'],['wa_reminder','Hello {0}, a reminder: agreement {1} has an outstanding balance of {2}. Thank you.','Salaan {0}, xasuusin: heshiiska {1} wuxuu leeyahay haraag {2}. Mahadsanid.'],
 // payments
 ['agreements_with_balance','Agreements with balance','Heshiisyada haraaga leh'],['no_debts','No outstanding debts.','Dayn harsan ma jirto.'],['search_receipts','Search receipt, customer, agreement','Raadi rasiid, macmiil, heshiis'],
 ['no_payments','No payments recorded.','Lacag-bixin lama diiwaan gelin.'],['no_open_agreements','There are no agreements with an unpaid balance.','Heshiis haraag leh ma jiro.'],['after_payment','after payment','kadib bixinta'],['save_payment','Save payment','Keydi lacagta'],
 ['pm_cash','Cash','Lacag cadaan'],['pm_bank','Bank transfer','Wareejin bangi'],['pm_mobile','Mobile money','Lacagta moobilka'],['pm_other','Other','Kale'],
 // production / delivery
 ['awaiting_production','Awaiting production','Sugaya soo-saar'],['orders_awaiting','Orders awaiting production tasks','Dalabyada sugaya hawlaha soo-saarka'],['add_task','Add task','Ku dar hawl'],['task_title','Task','Hawsha'],
 ['assigned_to','Assigned to','Loo xilsaaray'],['start_date','Start date','Taariikhda bilowga'],['expected_completion','Expected completion','Dhammaad la filayo'],['actual_completion','Actual completion','Dhammaadkii runta ahaa'],
 ['production_notes','Production notes','Qoraallada soo-saarka'],['delayed','Delayed','Daahay'],['view_items','View items','Arag alaabta'],['no_tasks','No tasks yet.','Weli hawlo ma jiraan.'],['production_task','Production task','Hawsha soo-saarka'],
 ['ps_waiting','Waiting','Sugaya'],['ps_started','Started','Bilaabay'],['ps_in_progress','In progress','Socda'],['ps_completed','Completed','La dhammeeyay'],['ps_ready','Ready for delivery','Diyaar u ah gaarsiin'],
 ['status_sync_failed','Saved, but the order status could not be updated:','Waa la keydiyay, laakiin xaaladda dalabka lama cusboonaysiin karin:'],
 ['schedule_delivery','Schedule delivery','Qorshee gaarsiin'],['ready_orders','Ready orders','Dalabyada diyaarka ah'],['ready_unscheduled','Ready orders without a delivery','Dalabyo diyaar ah oo gaarsiin aan loo qorshayn'],
 ['delivery','Delivery','Gaarsiin'],['delivery_date','Delivery date','Taariikhda gaarsiinta'],['delivery_address','Delivery address','Cinwaanka gaarsiinta'],['delivery_staff','Delivery staff','Shaqaalaha gaarsiinta'],
 ['delivery_notes','Delivery notes','Qoraallada gaarsiinta'],['confirm_delivery','Confirm delivery','Xaqiiji gaarsiinta'],['confirm_delivered','Mark this order as successfully delivered?','Ma calaamadaysaa dalabkan inuu si guul leh u gaaray?'],
 ['no_deliveries','No deliveries yet.','Weli gaarsiin ma jirto.'],['delivery_status','Delivery status','Xaaladda gaarsiinta'],
 ['ds_not_scheduled','Not scheduled','Lama qorsheynin'],['ds_scheduled','Scheduled','La qorsheeyay'],['ds_out','Out for delivery','Waa la geynayaa'],['ds_delivered','Delivered','La gaarsiiyay'],['ds_delayed','Delayed','Daahay'],
 // inventory / suppliers / expenses / tasks
 ['material_name','Material name','Magaca walxaha'],['unit','Unit','Cutubka'],['min_quantity','Minimum stock','Kaydka ugu yar'],['unit_cost','Unit cost','Qiimaha cutubka'],['stock_value','Stock value','Qiimaha kaydka'],
 ['low_stock','Low stock','Kayd yar'],['mv_purchase','Record purchase','Diiwaan geli iib (soo iibsasho)'],['mv_usage','Record usage','Diiwaan geli isticmaal'],['mv_adjustment','Stock count / adjust','Tirinta kaydka / hagaajin'],
 ['mv_supplier_payment','Supplier payment','Lacag-bixin alaab-qeybiye'],['stock_history','Stock history','Taariikhda kaydka'],['counted_quantity','Counted quantity','Tirada la tiriyay'],['supplier','Supplier','Alaab-qeybiye'],
 ['material','Material','Walxaha'],['supplier_name','Supplier name','Magaca alaab-qeybiyaha'],['purchased_materials','Purchased materials','Alaabta la iibsaday'],['total_purchases','Total purchases','Wadarta iibsashada'],
 ['supplier_balance','Balance owed to supplier','Haraaga alaab-qeybiyaha'],['purchase_history','Purchase history','Taariikhda iibsashada'],['pay_supplier','Pay supplier','Bixi lacag alaab-qeybiye'],
 ['expense','Expense','Kharash'],['ex_materials','Materials','Alaab/Walxo'],['ex_transport','Transport','Gaadiid'],['ex_salaries','Salaries','Mushaharka'],['ex_rent','Rent','Kirada'],['ex_electricity','Electricity','Korontada'],
 ['ex_maintenance','Maintenance','Dayactirka'],['ex_other','Other expenses','Kharashyo kale'],['task','Task','Hawl'],['deadline','Deadline','Waqtiga kama dambaysta'],
 ['ts_todo','To do','La sameeyo'],['ts_doing','In progress','Socda'],['ts_done','Done','La dhammeeyay'],['supplier_payment','Supplier payment','Lacag-bixin alaab-qeybiye'],
 // employees / audit / notifications
 ['add_staff','Add staff account','Ku dar akoon shaqaale'],['staff_help','Create accounts, set roles and deactivate staff. Permissions are enforced by the database.','Samee akoonno, dhig doorar oo xidh shaqaalaha. Oggolaanshaha waxaa dhaqan geliya database-ka.'],
 ['temp_password','Temporary password','Erayga sirta ah ee ku meel gaarka ah'],['create_account','Create account','Samee akoon'],['add_staff_note','The staff member signs in with this email and password and should change it. If email confirmation is enabled in Supabase they must confirm their email first.','Shaqaaluhu wuxuu ku gali doonaa iimaylkan iyo erayga sirta ah, waana inuu beddelaa. Haddii Supabase uu codsado xaqiijin iimayl, marka hore ha xaqiijiyo.'],
 ['staff_created','Staff account created','Akoonka shaqaalaha waa la sameeyay'],['self_lock','You cannot change your own role or status.','Ma beddeli kartid doorkaaga ama xaaladdaada.'],['open_tasks','Open tasks','Hawlo furan'],['work_history','Work history','Taariikhda shaqada'],
 ['audit_help','Important actions recorded by the database (latest 500).','Ficillada muhiimka ah ee database-ku diiwaan geliyay (500 ugu dambeeyay).'],
 ['important_alerts','Important alerts','Digniino muhiim ah'],['system_events','System events','Dhacdooyinka nidaamka'],['no_alerts','No alerts right now.','Digniin hadda ma jirto.'],['no_notifications','No notifications.','Ogeysiis ma jiro.'],
 ['mark_read','Mark as read','Calaamadee la akhriyay'],['mark_all_read','Mark all as read','Dhammaan calaamadee la akhriyay'],['n_new_agreement','New agreement {0}','Heshiis cusub {0}'],['n_new_payment','New payment {0}','Lacag-bixin cusub {0}'],
 ['al_delayed_order','Delayed order {0}','Dalab daahay {0}'],['al_delivery_soon','Delivery due soon: {0}','Gaarsiin dhow: {0}'],['al_task_delayed','Production task delayed: {0}','Hawl soo-saar oo daahay: {0}'],
 ['al_unpaid_delivered','{0} delivered orders still have a balance','{0} dalab oo la gaarsiiyay ayaa weli haraag leh'],['al_low_stock','Low stock: {0}','Kayd yar: {0}'],
 // dashboard
 ['total_customers','Customers','Macaamiisha'],['active_agreements','Active agreements','Heshiisyada socda'],['completed_agreements','Completed','La dhammeeyay'],['cancelled_agreements','Cancelled','La joojiyay'],
 ['total_expenses','Total expenses','Wadarta kharashyada'],['est_profit','Estimated profit','Faa\'iidada la qiyaasay'],['pending_orders','Pending orders','Dalabyada sugaya'],['orders_in_production','In production','Soo-saar ku jira'],['delivered_orders','Delivered','La gaarsiiyay'],
 ['profit_note','Profit = money actually received − expenses (cash basis). Sales = agreed totals; outstanding = sales not yet collected.','Faa\'iido = lacagta runta ah ee la helay − kharashyada. Iib = wadarta heshiisyada; haraag = iibka aan weli la ururin.'],
 ['sales_chart','Sales vs money received (last 6 months)','Iibka iyo lacagta la helay (6 bilood ee ugu dambeeyay)'],['agreements_by_status','Agreements by status','Heshiisyada marka loo eego xaaladda'],
 ['recent_agreements','Recent agreements','Heshiisyadii dhawaa'],['recent_payments','Recent payments','Lacag-bixintii dhawaa'],['recent_customers','Recent customers','Macaamiishii dhawaa'],['upcoming_deliveries','Upcoming deliveries','Gaarsiimaha soo socda'],['no_upcoming','No deliveries due soon.','Gaarsiin dhow ma jirto.'],
 // reports
 ['report','Report','Warbixin'],['run_report','Run report','Tus warbixinta'],['group_by','Group by','Ku kooxee'],['g_day','Day','Maalin'],['g_week','Week','Toddobaad'],['g_month','Month','Bil'],['g_year','Year','Sannad'],['week_of','Week of','Toddobaadka'],
 ['rp_sales','Sales (daily / weekly / monthly / annual)','Iibka (maalinle / toddobaadle / bille / sannadle)'],['rp_payments','Payments received','Lacagaha la helay'],['rp_debts','Outstanding debts','Daymaha harsan'],['rp_customers','Customers','Macaamiisha'],
 ['rp_agreements','Agreements','Heshiisyada'],['rp_production','Production','Soo-saarka'],['rp_delivery','Delivery','Gaarsiinta'],['rp_expenses','Expenses','Kharashyada'],['rp_profit','Profit','Faa\'iidada'],['rp_inventory','Inventory','Bakhaarka'],
 ['net_sales','Net sales','Iibka saafiga ah'],['no_data_range','No data for this period.','Xog muddadan ah ma jirto.'],
 // settings
 ['business_name','Business name','Magaca ganacsiga'],['business_logo','Business logo','Astaanta ganacsiga'],['whatsapp','WhatsApp number','Lambarka WhatsApp'],['date_format','Date format','Qaabka taariikhda'],
 ['document_color','Invoice / receipt accent color','Midabka dukumentiyada'],['signature_name','Signature name','Magaca saxiixa'],['signature_title','Signature title','Jagada saxiixa'],['invoice_footer','Invoice footer text','Qoraalka hoose ee biilka'],
 ['receipt_footer','Receipt footer text','Qoraalka hoose ee rasiidka'],['portal_url','Public portal address (optional)','Cinwaanka bogga dadweynaha (ikhtiyaari)'],['portal_url_help','Leave the portal address empty to use this website\'s own address. QR codes always link to the address used when they are created or printed.','Ka tag cinwaanka bogga madhan si loo isticmaalo cinwaanka degelkan. QR-yadu waxay u xiran yihiin cinwaanka marka la sameeyo ama la daabaco.'],
 ['backup','Backup','Kaydinta (Backup)'],['backup_help','Download a full copy of your data as a JSON file. Also enable automatic backups in your Supabase project (see the setup guide).','Soo deji koobi buuxa oo xogtaada ah (JSON). Sidoo kale ka daar kaydinta toos ah Supabase.'],['export_backup','Export full backup','Dhoofi backup buuxa'],

 // customer information (agreement form)
 ['customer_type','Customer type','Nooca macmiilka'],['ct_individual','Individual','Shakhsi'],['ct_company','Company','Shirkad'],['ct_government','Government institution','Hay\'ad dawladeed'],
 ['optional','optional','ikhtiyaari'],['required_hint','required field','waa loo baahan yahay'],['search_customer_hint','Search by name, company, institution, phone, registration no. or TIN','Ku raadi magac, shirkad, hay\'ad, taleefan, lambar diiwaangelin ama TIN'],
 ['new_customer','New customer','Macmiil cusub'],['edit_customer','Edit customer','Wax ka beddel macmiilka'],['view_details','View all details','Arag faahfaahinta oo dhan'],['no_customer_selected','Select an existing customer or add a new one.','Dooro macmiil jira ama ku dar mid cusub.'],
 ['sec_basic','Basic information','Macluumaadka aasaasiga ah'],['sec_contact','Contact information','Macluumaadka xiriirka'],['sec_address','Address','Cinwaanka'],['sec_contact_person','Contact person','Qofka xiriirka'],
 ['sec_rep','Authorized representative','Wakiilka la oggolaaday'],['sec_procurement','Procurement & contract','Iibsiga & qandaraaska'],['sec_auth','Authorization','Oggolaansho'],['sec_notes','Notes','Qoraallo'],
 ['customer_code','Customer ID','Aqoonsiga macmiilka'],['gender','Gender','Jinsiga'],['g_male','Male','Lab'],['g_female','Female','Dheddig'],['national_id','National ID / Passport number','Aqoonsiga qaranka / lambarka baasaboorka'],
 ['country','Country','Dalka'],['region','Region / City','Gobolka / Magaalada'],['subcity','Sub-city / District','Degmada / Xaafadda'],['street_address','Street address','Cinwaanka waddada'],['address_details','Additional address details','Faahfaahin cinwaan oo dheeraad ah'],['customer_notes','Customer notes','Qoraallada macmiilka'],
 ['company_name','Company name','Magaca shirkadda'],['reg_no','Company registration number','Lambarka diiwaangelinta shirkadda'],['tin','Tax identification number (TIN)','Lambarka cashuurta (TIN)'],['license_no','Business license number','Lambarka rukhsadda ganacsiga'],
 ['industry','Industry / business type','Nooca ganacsiga'],['company_logo','Company logo','Astaanta shirkadda'],['company_phone','Company phone number','Taleefanka shirkadda'],['company_email','Company email','Iimaylka shirkadda'],['website','Website','Websaydh'],
 ['office_address','Office address','Cinwaanka xafiiska'],['postal_address','Postal address','Cinwaanka boostada'],['cp_name','Contact person name','Magaca qofka xiriirka'],['cp_position','Contact person position','Jagada qofka xiriirka'],
 ['cp_phone','Contact person phone','Taleefanka qofka xiriirka'],['cp_email','Contact person email','Iimaylka qofka xiriirka'],['auth_rep','Authorized representative','Wakiilka la oggolaaday'],['rep_id','Representative ID number','Lambarka aqoonsiga wakiilka'],
 ['institution_name','Institution name','Magaca hay\'adda'],['inst_type','Institution type','Nooca hay\'adda'],['ministry','Ministry / department','Wasaaradda / waaxda'],['gov_reg_no','Government registration number','Lambarka diiwaangelinta dawladda'],
 ['procurement_ref','Procurement reference number','Lambarka tixraaca iibsiga'],['po_number','Purchase order (PO) number','Lambarka Purchase Order (PO)'],['contract_ref','Contract reference number','Lambarka tixraaca qandaraaska'],
 ['official_phone','Official phone number','Taleefanka rasmiga ah'],['official_email','Official email','Iimaylka rasmiga ah'],['department_name','Department name','Magaca waaxda'],['auth_officer','Authorized officer','Sarkaalka la oggolaaday'],['approval_ref','Approval / authorization reference','Tixraaca oggolaanshaha'],
 ['err_name_req','This field is required.','Meeshan waa loo baahan yahay.'],['err_phone_req','Phone number is required.','Lambarka taleefanka waa loo baahan yahay.'],['err_phone_bad','Enter a valid phone number.','Geli lambar taleefan sax ah.'],
 ['err_email_bad','Enter a valid email address.','Geli iimayl sax ah.'],['err_url_bad','Enter a valid website address.','Geli cinwaan websaydh sax ah.'],['err_cust_fix','Please fix the highlighted fields.','Fadlan sax meelaha la calaamadeeyay.'],
 ['dup_tin_warn','Another customer already has this TIN. Save anyway?','Macmiil kale ayaa horey u lahaa TIN-kan. Ma keydisaa si kastaba?'],['cust_saved','Customer saved','Macmiilka waa la keydiyay'],
 ['cust_migration_needed','The customer-type database update has not been run yet. Run supabase-part5-customer-types.sql in Supabase first.','Cusboonaysiinta database-ka ee noocyada macaamiisha weli lama ordin. Marka hore ku orod supabase-part5-customer-types.sql Supabase.'],
 // portal
 ['dear','Dear','Macmiil sharafta leh'],['receipts','Receipts','Rasiidhada'],['contact_us','Contact us','Nala soo xiriir'],['portal_readonly','This page is read-only.','Bogga waa akhris oo keliya.'],
 ['portal_invalid','This link is not valid','Isku-xirahan ma shaqeeyo'],['portal_invalid_help','The link may have expired or been revoked. Please contact the business.','Isku-xiraha waa laga yaaban yahay inuu dhacay ama la joojiyay. Fadlan la xiriir ganacsiga.'],
 ['customer_','','' ],
 // professional document template
 ['thank_you_choose','Thank you for choosing {0}!','Waad ku mahadsan tahay doorashada {0}!'],['company_signature','Company Signature','Saxiixa Shirkadda'],['scan_to_verify','Scan to Verify','Iskaan garee si aad u hubiso'],
 ['payment_completed','Payment Completed','Lacagta waa la dhammeeyay'],['partial_payment','Partial Payment','Lacag qayb ah'],['agreement_details','Agreement Details','Faahfaahinta Heshiiska'],
 ['invoice_details','Invoice Details','Faahfaahinta Invoice-ka'],['receipt_details','Receipt Details','Faahfaahinta Rasiidka'],['doc_color','Document colour','Midabka waraaqda'],
 ['custom_color','Custom colour','Midab kale'],['set_default','Set as default','Ka dhig midabka caadiga ah'],['name','Name','Magac'],
 ['seller','Seller (Company)','Iibiyaha (Shirkadda)'],['buyer','Buyer (Customer)','Iibsadaha (Macmiilka)'],['agreement_title','Furniture Sales Agreement','Heshiiska Iibka Alaabta'],['agreement_tag','Furniture Manufacturing & Sales','Soo-saarka & Iibka Alaabta'],
 ['payments_received','Payments received','Lacagaha la helay'],['no_payments_yet','No payments recorded yet.','Weli lacag lama diiwaan gelin.'],['pay_unpaid','Unpaid','Lama bixin'],
 ['acceptance_text','By signing below, both parties confirm that they have read, understood and agreed to the details and terms of this agreement.','Saxiixa hoose waxay xaqiijinayaan labada dhinac inay akhriyeen, fahmeen oo aqbaleen faahfaahinta iyo shuruudaha heshiiskan.'],
 ['work_progress','Work progress','Horumarka shaqada'],['digital_copy','Digital copy of the official agreement','Nuqulka dijitaalka ah ee heshiiska rasmiga ah'],['tasks_done_of','{0} of {1} production tasks done','{0} ka mid ah {1} hawlood waa dhammaystiran'],
 ['payment_status','Payment status','Xaaladda lacagta'],['payment_transactions','Payment transactions','Dhaqdhaqaaqa lacagaha'],['balance_after','Balance after','Haraaga kadib'],
].forEach(r => { if (r[0] && r[1] !== undefined && (r[1] !== '' || r[2] !== '')) { I.en[r[0]] = r[1]; I.so[r[0]] = r[2]; } });

/* =====================================================================
   PUBLIC CUSTOMER PORTAL  (opened from the QR code:  index.html?t=TOKEN)
   Uses ONLY the secure database function get_public_agreement(token).
   ===================================================================== */
async function renderPortal(token) {
  const app = $('#app');
  if (!S.lang) setLang((navigator.language || '').toLowerCase().startsWith('so') ? 'so' : 'en'); else setLang(S.lang);
  app.innerHTML = `<div class="portal"><div class="portal-card center"><p class="muted">${esc(t('loading'))}…</p></div></div>`;
  let d = null, failed = false;
  try { d = await Q(sb.rpc('get_public_agreement', { p_token: token })); } catch (e) { failed = true; console.error(e); }
  if (!d) {
    app.innerHTML = `<div class="portal"><div class="portal-card center">${ic('lock', 'xl')}<h1>${esc(t(failed ? 'err_network' : 'portal_invalid'))}</h1><p class="muted">${esc(t('portal_invalid_help'))}</p></div></div>`;
    return;
  }
  const b = d.business || {};
  S.branding = { name: b.name, logo: b.logo, date_format: b.date_format, currency: b.currency }; S.settings = null;
  document.title = (b.name || '') + ' — ' + d.agreement_no;
  const steps = ['pending', 'approved', 'in_production', 'ready', 'delivered', 'completed'], idx = steps.indexOf(d.status), cancelled = d.status === 'cancelled';
  const total = Number(d.total) || 0, paid = Number(d.paid) || 0, bal = Number(d.balance) || 0;
  const pct = total > 0 ? Math.min(100, Math.round(paid / total * 100)) : 0, wpct = cancelled ? 0 : Math.round(Math.max(idx, 0) / (steps.length - 1) * 100);
  const stKey = payStatusKey(total, paid), cu = d.customer || { name: d.customer_name }, pr = d.progress || {};
  const nv = /^#[0-9a-f]{6}$/i.test(b.color || '') && (b.color || '').toLowerCase() !== '#8a5a2b' ? b.color : '#0B2D5B';
  const phones = b.phone ? String(b.phone).split(/[\/,;]+/).map(x => x.trim()).filter(Boolean) : [];
  const terms = termLines(d.terms);
  const draw = () => {
    app.innerHTML = `<div class="pt" style="--nv:${esc(nv)};--nv2:${esc(mixHex(nv, '#000000', .4))}">
     <div class="pt-bar"><span class="muted sm">${esc(t('digital_copy'))}</span>${langThemeSwitch()}</div>
     <article class="pt-paper">
      <header class="pt-top"><div class="pt-plate">${b.logo ? `<img src="${esc(b.logo)}" alt="">` : `<img src="${DOC_LOGO}" alt="">`}</div>
        <div class="pt-biz"><div class="pt-bname">${esc(b.name || '')}</div><div class="pt-ct">${phones.map(p => `<a href="tel:${esc(digits(p))}">${esc(p)}</a>`).join('')}${b.email ? `<a href="mailto:${esc(b.email)}">${esc(b.email)}</a>` : ''}${b.address ? `<span>${esc(b.address)}</span>` : ''}</div></div></header>
      <div class="pa-gold"></div><div class="pa-wood"></div>
      <div class="pt-body">
       <div class="pt-title"><div class="pa-orn"><i></i><b>◆</b><i></i></div><h1>${esc(t('agreement_title'))}</h1>
        <div class="pt-meta"><div><span>${esc(t('agreement_no'))}</span><b>${esc(d.agreement_no)}</b></div><div><span>${esc(t('agreement_date'))}</span><b>${fmtDate(d.date)}</b></div>
         <div><span>${esc(t('status'))}</span><b>${esc(t('st_' + d.status))}</b></div><div><span>${esc(t('expected_delivery'))}</span><b>${fmtDate(d.expected_delivery)}</b></div></div></div>
       <section class="pt-card"><h3>${esc(t('buyer'))}</h3><dl class="pt-dl"><div><dt>${esc(t('name'))}</dt><dd><b>${esc(cu.name || d.customer_name)}</b></dd></div>
         ${cu.phone ? `<div><dt>${esc(t('phone'))}</dt><dd>${esc(cu.phone)}</dd></div>` : ''}${cu.address ? `<div><dt>${esc(t('address'))}</dt><dd>${esc(cu.address)}</dd></div>` : ''}</dl></section>
       <section class="pt-card"><h3>${esc(t('work_progress'))}</h3>
        ${cancelled ? `<div class="alert err">${esc(t('st_cancelled'))}</div>` : `<ol class="stepper">${steps.map((s, i) => `<li class="${i < idx ? 'done' : i === idx ? 'now' : ''}"><i>${i < idx ? '✓' : i + 1}</i><span>${esc(t('st_' + s))}</span></li>`).join('')}</ol>
        <div class="progress"><div style="width:${wpct}%"></div></div><p class="muted sm">${wpct}%${pr.tasks_total ? ' · ' + esc(t('tasks_done_of', pr.tasks_done || 0, pr.tasks_total)) : ''}</p>`}
        <div class="portal-grid"><div class="pk"><span>${esc(t('expected_delivery'))}</span><b>${fmtDate(d.expected_delivery)}</b></div>
        <div class="pk"><span>${esc(t('delivery_status'))}</span><b>${d.delivery ? esc(t('ds_' + d.delivery.status)) + (d.delivery.date ? ' · ' + fmtDate(d.delivery.date) : '') : esc(t('ds_not_scheduled'))}</b></div></div></section>
       <section class="pt-card"><h3>${esc(t('furniture_items'))}</h3><div class="pt-items"><div class="pt-ih"><span>${esc(t('product_description'))}</span><span>${esc(t('quantity'))}</span><span>${esc(t('unit_price'))}</span><span>${esc(t('item_total'))}</span></div>${
         (d.items || []).map((i, n) => `<div class="pt-it"><div class="pt-d"><b>${n + 1}. ${esc(i.description)}</b><div class="muted sm">${[i.measurements, i.material, i.color].filter(Boolean).map(esc).join(' · ')}</div></div>
          <div data-l="${esc(t('quantity'))}">${Number(i.quantity)}</div><div data-l="${esc(t('unit_price'))}">${fmtMoney(i.unit_price)}</div><div data-l="${esc(t('item_total'))}"><b>${fmtMoney(i.line_total)}</b></div></div>`).join('')}</div></section>
       <section class="pt-card"><h3>${esc(t('summary'))}</h3>
        <div class="sum-row"><span>${esc(t('subtotal'))}</span><b>${fmtMoney(d.subtotal)}</b></div>${Number(d.discount) > 0 ? `<div class="sum-row"><span>${esc(t('discount'))}</span><b>− ${fmtMoney(d.discount)}</b></div>` : ''}
        <div class="sum-row pt-grand"><span>${esc(t('total'))}</span><b>${fmtMoney(total)}</b></div><div class="sum-row"><span>${esc(t('paid'))}</span><b class="pos">${fmtMoney(paid)}</b></div>
        <div class="sum-row big"><span>${esc(t('remaining_balance'))}</span><b class="${bal > 0.005 ? 'neg' : 'pos'}">${fmtMoney(bal)}</b></div>
        <div class="progress"><div style="width:${pct}%"></div></div><p class="muted sm">${pct}%</p><div class="pa-pay ${stKey}">${esc(t(stKey))}</div></section>
       <section class="pt-card"><h3>${esc(t('payment_transactions'))}</h3>${(d.payments || []).length ? (d.payments || []).map(p => `<div class="p-item"><div><b>${esc(p.receipt_no)}</b><div class="muted sm">${fmtDate(p.date)} · ${esc(methodLabel(p.method))}${p.remaining != null ? ' · ' + esc(t('balance_after')) + ' ' + fmtMoney(p.remaining) : ''}</div></div><div class="r"><b>${fmtMoney(p.amount)}</b></div></div>`).join('') : `<p class="muted">${esc(t('no_payments_yet'))}</p>`}
        ${(d.payments || []).length ? `<div class="sum-row"><span>${esc(t('paid'))}</span><b class="pos">${fmtMoney(paid)}</b></div>` : ''}</section>
       ${terms.length ? `<section class="pt-card"><details open><summary><h3>${esc(t('terms'))}</h3></summary><ol class="pa-terms">${terms.map(x => `<li>${esc(x)}</li>`).join('')}</ol></details></section>` : ''}
       ${d.notes ? `<section class="pt-card"><h3>${esc(t('additional_notes'))}</h3><p class="pre">${esc(d.notes)}</p></section>` : ''}
       <section class="pt-card pt-contact"><h3>${esc(t('contact_us'))}</h3><p>${esc(b.address || '')}</p><div class="row-acts wrap">${phones.map(p => `<a class="btn" href="tel:${esc(digits(p))}">${ic('phone')}<span>${esc(p)}</span></a>`).join('')}${b.whatsapp ? `<a class="btn" target="_blank" rel="noopener" href="https://wa.me/${esc(digits(b.whatsapp))}">${ic('phone')}<span>WhatsApp</span></a>` : ''}</div></section>
       <p class="center muted sm">${esc(t('portal_readonly'))} <button class="link-btn" id="pRefresh">${esc(t('refresh'))}</button></p>
      </div><div class="pa-gold"></div><div class="pt-foot"><b>${esc(b.name || '')}</b></div></article></div>`;
    bindLangTheme(app, draw);
    $('#pRefresh').onclick = () => renderPortal(token);
  };
  draw();
}

/* =====================================================================
   BOOT
   ===================================================================== */
async function boot() {
  applyTheme();
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { const m = $$('#modalRoot .backdrop').pop(); if (m) { const c = $('[data-close]', m); if (c) c.click(); else m.remove(); } } });
  if (!S.lang) setLang(navigator.language && navigator.language.toLowerCase().startsWith('so') ? 'so' : 'en'); else setLang(S.lang);
  if (!CONFIGURED) return viewSetup();
  if (!window.supabase) { $('#app').innerHTML = `<div class="login-wrap single"><div class="login-card"><h1>${esc(t('err_network'))}</h1><p>${esc(t('cdn_failed'))}</p><button class="btn" onclick="location.reload()">${esc(t('retry'))}</button></div></div>`; return; }
  sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  const token = new URLSearchParams(location.search).get('t');
  if (token) return renderPortal(token);
  S.recovering = /type=recovery/.test(location.hash);
  await loadBranding();
  let running = false;
  const start = async () => { if (running) return; running = true; try { await afterAuthSafe(); } finally { running = false; } };
  sb.auth.onAuthStateChange((ev, session) => {
    setTimeout(() => {   // never await Supabase calls directly inside this callback
      if (ev === 'PASSWORD_RECOVERY') { S.recovering = true; viewRecovery(); }
      else if (ev === 'SIGNED_OUT') { S.user = S.profile = S.settings = null; S.fin = null; S.lookups = {}; viewLogin(); }
      else if (ev === 'SIGNED_IN' && session && (!S.user || S.user.id !== session.user.id) && !S.recovering) start();
    }, 0);
  });
  start();
}
async function afterAuthSafe() {
  const { data: { session } } = await sb.auth.getSession();
  if (session && S.recovering) return viewRecovery();
  return afterAuth();
}
window.addEventListener('unhandledrejection', e => { console.error(e.reason); });

// ---------- visual polish: count-up numbers on KPI cards (appearance only) ----------
(function () {
  try {
    if (!window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const run = el => {
      if (el.dataset.cu) return; el.dataset.cu = '1';
      const orig = el.textContent, m = /^(\D*?)(\d[\d,]*(?:\.\d+)?)(\D*)$/.exec(orig.trim());
      if (!m) return;
      const dec = (m[2].split('.')[1] || '').length, target = parseFloat(m[2].replace(/,/g, ''));
      if (!isFinite(target) || target === 0) return;
      const grouped = m[2].indexOf(',') > -1, t0 = performance.now(), dur = 900;
      const fmt = n => n.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: grouped });
      const step = now => {
        const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        if (!el.isConnected) return;
        el.textContent = p < 1 ? m[1] + fmt(target * e) + m[3] : orig;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    const scan = root => root.querySelectorAll && root.querySelectorAll('.kpi b').forEach(run);
    new MutationObserver(ms => ms.forEach(r => r.addedNodes.forEach(n => n.nodeType === 1 && (n.matches && n.matches('.kpi b') ? run(n) : scan(n)))))
      .observe(document.body, { childList: true, subtree: true });
  } catch (e) { /* cosmetic only */ }
})();

boot();
})();
