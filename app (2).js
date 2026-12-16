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
    await window.html2pdf().set({ margin: [6, 6, 6, 6], filename, image: { type: 'jpeg', quality: .96 },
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
function docAgreement(a, items, paid, qr) {
  const c = a.customers, bal = r2(a.total - paid);
  return docWrap(bizHead('agreement_doc', [['agreement_no', esc(a.agreement_no)], ['agreement_date', fmtDate(a.agreement_date)], ['status', esc(t('st_' + a.status))]]) +
    `<div class="doc-cols">${docCustBox('customer', c)}
     <div class="doc-box"><h4>${esc(t('delivery_info'))}</h4><p>${esc(t('expected_delivery'))}: <b>${fmtDate(a.expected_delivery)}</b></p></div></div>` + itemsTable(items) +
    `<div class="doc-totals"><div><span>${esc(t('subtotal'))}</span><b>${fmtMoney(a.subtotal)}</b></div><div><span>${esc(t('discount'))}</span><b>− ${fmtMoney(a.discount)}</b></div>
     <div class="tot"><span>${esc(t('total'))}</span><b>${fmtMoney(a.total)}</b></div><div><span>${esc(t('paid'))}</span><b>${fmtMoney(paid)}</b></div><div class="tot"><span>${esc(t('remaining_balance'))}</span><b>${fmtMoney(bal)}</b></div></div>` +
    (a.notes ? `<div class="doc-note"><h4>${esc(t('additional_notes'))}</h4><p>${esc(a.notes)}</p></div>` : '') +
    `<div class="doc-note"><h4>${esc(t('terms'))}</h4><p class="pre">${esc(a.terms || (S.settings && S.settings.terms) || '')}</p></div>` +
    `<div class="doc-foot-row">${sigBlock(t('customer_signature'))}${qr ? `<div class="doc-qr"><img src="${qr}" width="96" height="96" alt="QR"><small>${esc(t('scan_to_track'))}</small></div>` : ''}</div>`);
}
function docInvoice(a, items, pays) {
  const paid = pays.reduce((s, p) => s + Number(p.amount), 0), c = a.customers, no = 'INV-' + a.agreement_no.replace(/^AGR-/, '');
  return docWrap(bizHead('invoice', [['invoice_no', esc(no)], ['agreement_no', esc(a.agreement_no)], ['date', fmtDate(today())]]) +
    `<div class="doc-cols">${docCustBox('bill_to', c)}
     <div class="doc-box"><h4>${esc(t('details'))}</h4><p>${esc(t('agreement_date'))}: <b>${fmtDate(a.agreement_date)}</b></p><p>${esc(t('expected_delivery'))}: <b>${fmtDate(a.expected_delivery)}</b></p></div></div>` + itemsTable(items) +
    `<div class="doc-totals"><div><span>${esc(t('subtotal'))}</span><b>${fmtMoney(a.subtotal)}</b></div><div><span>${esc(t('discount'))}</span><b>− ${fmtMoney(a.discount)}</b></div>
     <div class="tot"><span>${esc(t('total'))}</span><b>${fmtMoney(a.total)}</b></div><div><span>${esc(t('paid'))}</span><b>${fmtMoney(paid)}</b></div><div class="tot"><span>${esc(t('amount_due'))}</span><b>${fmtMoney(r2(a.total - paid))}</b></div></div>` +
    (pays.length ? `<h4 class="doc-h4">${esc(t('payment_history'))}</h4><table class="doc-tbl"><thead><tr><th>${esc(t('receipt_no'))}</th><th>${esc(t('date'))}</th><th>${esc(t('payment_method'))}</th><th class="r">${esc(t('amount'))}</th></tr></thead><tbody>${
      pays.map(p => `<tr><td>${esc(p.receipt_no)}</td><td>${fmtDate(p.paid_on)}</td><td>${esc(methodLabel(p.method))}</td><td class="r">${fmtMoney(p.amount)}</td></tr>`).join('')}</tbody></table>` : '') +
    (S.settings.invoice_footer ? `<p class="doc-footer-note">${esc(S.settings.invoice_footer)}</p>` : '') + sigBlock(t('customer_signature')));
}
function docReceipt(p, a, qr) {
  const c = a.customers || p.customers || {};
  return docWrap(bizHead('receipt', [['receipt_no', esc(p.receipt_no)], ['payment_date', fmtDate(p.paid_on)]]) +
    `<div class="doc-cols"><div class="doc-box"><h4>${esc(t('received_from'))}</h4><p><b>${esc(c.full_name || '')}</b></p><p>${esc(c.phone || '')}</p></div>
     <div class="doc-box"><h4>${esc(t('details'))}</h4><p>${esc(t('agreement_no'))}: <b>${esc(a.agreement_no)}</b></p><p>${esc(t('payment_method'))}: <b>${esc(methodLabel(p.method))}</b></p>${p.reference ? `<p>${esc(t('reference'))}: <b>${esc(p.reference)}</b></p>` : ''}</div></div>
     <div class="doc-totals big"><div><span>${esc(t('previous_balance'))}</span><b>${fmtMoney(p.previous_balance)}</b></div><div class="tot"><span>${esc(t('amount_paid'))}</span><b>${fmtMoney(p.amount)}</b></div><div><span>${esc(t('remaining_balance'))}</span><b>${fmtMoney(p.remaining_balance)}</b></div></div>` +
    (p.notes ? `<div class="doc-note"><h4>${esc(t('notes'))}</h4><p>${esc(p.notes)}</p></div>` : '') +
    (S.settings.receipt_footer ? `<p class="doc-footer-note">${esc(S.settings.receipt_footer)}</p>` : '') +
    `<div class="doc-foot-row">${sigBlock(t('customer_signature'))}${qr ? `<div class="doc-qr"><img src="${qr}" width="80" height="80" alt="QR"><small>${esc(t('scan_to_track'))}</small></div>` : ''}</div>`);
}
function showDoc(title, html, filename, extra = '') {
  const m = modal(title, `<div class="doc-actions">${btn('print', 'printer', t('print'), '', 'primary')}${btn('pdf', 'download', t('download_pdf'))}${extra}</div><div class="doc-scroll" id="docNode">${html}</div>`, { size: 'xl' });
  bindActs(m.el, { print: () => printHTML(html), pdf: () => savePDF($('.doc', m.el), filename) });
  return m;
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
  if (type === 'invoice') showDoc(t('invoice') + ' — ' + r.a.agreement_no, docInvoice(r.a, r.items, r.pays), 'Invoice-' + r.a.agreement_no + '.pdf');
  else showDoc(t('agreement_doc') + ' — ' + r.a.agreement_no, docAgreement(r.a, r.items, paid, r.qr), 'Agreement-' + r.a.agreement_no + '.pdf');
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
  const m = showDoc(t('receipt') + ' — ' + p.receipt_no, docReceipt(p, a, qr), 'Receipt-' + p.receipt_no + '.pdf', extra);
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
 ['customer_','','' ]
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
  const pct = d.total > 0 ? Math.min(100, Math.round(d.paid / d.total * 100)) : 0;
  const draw = () => {
    app.innerHTML = `<div class="portal" style="--accent:${esc(/^#[0-9a-f]{6}$/i.test(b.color || '') ? b.color : '#8a5a2b')}">
     <header class="portal-top"><div class="portal-brand">${b.logo ? `<img src="${esc(b.logo)}" alt="">` : ''}<b>${esc(b.name || '')}</b></div>${langThemeSwitch()}</header>
     <div class="portal-card"><div class="portal-h"><div><span class="muted sm">${esc(t('agreement_no'))}</span><h1>${esc(d.agreement_no)}</h1><p class="muted">${esc(t('agreement_date'))}: ${fmtDate(d.date)}</p></div>${badge('st', d.status)}</div>
      <p>${esc(t('dear'))} <b>${esc(d.customer_name)}</b></p>
      ${cancelled ? `<div class="alert err">${esc(t('st_cancelled'))}</div>` : `<ol class="stepper">${steps.map((s, i) => `<li class="${i < idx ? 'done' : i === idx ? 'now' : ''}"><i>${i < idx ? '✓' : i + 1}</i><span>${esc(t('st_' + s))}</span></li>`).join('')}</ol>`}
      <div class="portal-grid"><div class="pk"><span>${esc(t('expected_delivery'))}</span><b>${fmtDate(d.expected_delivery)}</b></div>
        <div class="pk"><span>${esc(t('delivery_status'))}</span><b>${d.delivery ? esc(t('ds_' + d.delivery.status)) + (d.delivery.date ? ' · ' + fmtDate(d.delivery.date) : '') : esc(t('ds_not_scheduled'))}</b></div></div></div>
     <div class="portal-card"><h3>${esc(t('furniture_items'))}</h3>${(d.items || []).map(i => `<div class="p-item"><div><b>${esc(i.description)}</b><div class="muted sm">${[i.measurements, i.material, i.color].filter(Boolean).map(esc).join(' · ')}</div></div><div class="r">${Number(i.quantity)} × ${fmtMoney(i.unit_price)}<br><b>${fmtMoney(i.line_total)}</b></div></div>`).join('')}</div>
     <div class="portal-card"><h3>${esc(t('payment_progress'))}</h3><div class="progress"><div style="width:${pct}%"></div></div><p class="muted sm">${pct}%</p>
      <div class="sum-row"><span>${esc(t('total'))}</span><b>${fmtMoney(d.total)}</b></div><div class="sum-row"><span>${esc(t('paid'))}</span><b class="pos">${fmtMoney(d.paid)}</b></div>
      <div class="sum-row big"><span>${esc(t('remaining_balance'))}</span><b class="${d.balance > 0.005 ? 'neg' : 'pos'}">${fmtMoney(d.balance)}</b></div>
      ${(d.payments || []).length ? `<h4>${esc(t('receipts'))}</h4>${(d.payments || []).map(p => `<div class="p-item"><div><b>${esc(p.receipt_no)}</b><div class="muted sm">${fmtDate(p.date)} · ${esc(methodLabel(p.method))}</div></div><div class="r"><b>${fmtMoney(p.amount)}</b></div></div>`).join('')}` : ''}</div>
     ${d.notes ? `<div class="portal-card"><h3>${esc(t('additional_notes'))}</h3><p class="pre">${esc(d.notes)}</p></div>` : ''}
     <div class="portal-card"><h3>${esc(t('contact_us'))}</h3><p>${esc(b.address || '')}</p><div class="row-acts wrap">${b.phone ? `<a class="btn" href="tel:${esc(digits(b.phone))}">${ic('phone')}<span>${esc(b.phone)}</span></a>` : ''}${b.whatsapp ? `<a class="btn" target="_blank" rel="noopener" href="https://wa.me/${esc(digits(b.whatsapp))}">WhatsApp</a>` : ''}${b.email ? `<a class="btn" href="mailto:${esc(b.email)}">${esc(b.email)}</a>` : ''}</div></div>
     <p class="center muted sm">${esc(t('portal_readonly'))} <button class="link-btn" id="pRefresh">${esc(t('refresh'))}</button></p></div>`;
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
