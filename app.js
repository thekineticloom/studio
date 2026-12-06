// The Kinetic Loom — studio app. Plain JavaScript, no build step.
import * as CFG from './config.js';

const LIVE = !!(CFG.firebaseConfig && CFG.firebaseConfig.apiKey);
const CAL_ACCOUNT = CFG.calendarAccount || 'kineticloom@gmail.com';
const TZ = CFG.timeZone || 'Asia/Kolkata';

/* ---------- small helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const pd = s => { if (!s) return null; const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const todayS = () => ymd(new Date());
const addDays = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };
const monday = d => addDays(d, -((d.getDay() + 6) % 7));
const ymOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
const addMonths = (ym, n) => { const [y, m] = ym.split('-').map(Number); return ymOf(new Date(y, m - 1 + n, 1)); };
const monthEnd = ym => { const [y, m] = ym.split('-').map(Number); return ymd(new Date(y, m, 0)); };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const fd = s => { const d = pd(s); return d ? `${d.getDate()} ${MON[d.getMonth()]}` : '—'; };
const fdy = s => { const d = pd(s); return d ? `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}` : '—'; };
const fdw = s => { const d = pd(s); return d ? `${DAYS[(d.getDay() + 6) % 7]}, ${d.getDate()} ${MON[d.getMonth()]}` : '—'; };
const fm = ym => { const [y, m] = ym.split('-').map(Number); return `${MONL[m - 1]} ${y}`; };
const num = v => { const n = Number(String(v ?? '').replace(/[^0-9.\-]/g, '')); return isFinite(n) ? n : 0; };
const inr = n => '₹' + Math.round(n || 0).toLocaleString('en-IN');
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const clean = o => JSON.parse(JSON.stringify(o));
const inRange = (s, a, b) => !!s && s >= a && s <= b;
const timeF = t => { if (!t) return ''; const [h, m] = t.split(':').map(Number); const ap = h >= 12 ? 'pm' : 'am'; return `${(h % 12) || 12}${m ? ':' + pad(m) : ''}${ap}`; };
const safeUrl = u => /^https:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '';
const lsGet = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };

/* ---------- icons ---------- */
const P = {
  home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  cam: '<rect x="3" y="6.5" width="13" height="11" rx="2.5"/><path d="M16 11l5-3v8l-5-3"/>',
  bill: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  left: '<path d="M15 6l-6 6 6 6"/>', right: '<path d="M9 6l6 6-6 6"/>',
  video: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/>',
  post: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.6"/><path d="M20 15l-5-5-8 9"/>',
  script: '<path d="M7 3h8l4 4v14H7z"/><path d="M15 3v4h4M10 12h6M10 16h6"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  wa: '<path d="M4 20l1.3-4A8 8 0 1 1 8 19z"/><path d="M9 9.5c.5 2 2.5 4 4.5 4.6l1.2-1.2 1.8.8-.5 1.6c-3.6.2-7.6-3.8-7.4-7.4l1.6-.5.8 1.8z"/>',
  out: '<path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10"/>',
  down: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  print: '<path d="M7 9V4h10v5M7 17H5v-6h14v6h-2M7 14h10v6H7z"/>',
  link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
  money: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  auto: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>',
  clip: '<path d="M8 4h8M9 4v3h6V4M6 6h12v15H6z"/><path d="M9 12l2 2 4-4"/>'
};
const ico = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;

/* ---------- constants ---------- */
const DSTAT = [['planned', 'Planned'], ['shooting', 'To shoot'], ['editing', 'Editing'], ['review', 'Client review'], ['delivered', 'Delivered']];
const DSTATL = Object.fromEntries(DSTAT);
const DTYPE = [['video', 'Video / reel'], ['post', 'Post / carousel']];
const COLORS = [['#001C55', 'Navy'], ['#2F5BD3', 'Blue'], ['#0B0B0C', 'Black'], ['#8A6A3A', 'Bronze'], ['#5B7FA3', 'Steel'], ['#B4472B', 'Rust'], ['#3E7B5B', 'Green'], ['#7B4BA8', 'Plum']];
const KINDL = { retainer: 'Retainer', project: 'Project', onetime: 'One-time' };
const SVC = [['social', 'Social media'], ['video', 'Video production'], ['photo', 'Photography'], ['managed', 'Managed services'], ['other', 'Other']];
const SVCL = Object.fromEntries(SVC);
const OTHER_SVC = ['photo', 'managed', 'other'];
const svcDefault = kind => kind === 'retainer' ? 'social' : kind === 'project' ? 'video' : 'other';
const itemSvc = (inv, x) => SVCL[x.service] ? x.service : svcDefault(inv.kind);
const BASE_COLS = ['clients', 'deliverables', 'scripts', 'shoots', 'users'];
const FIN_COLS = ['fin_invoices', 'fin_terms', 'fin_settings'];

/* ---------- state ---------- */
const S = { clients: {}, deliverables: {}, scripts: {}, shoots: {}, users: {}, fin_invoices: {}, fin_terms: {}, fin_settings: {} };
let ME = null; let B = null; const unsubs = [];
const isAdmin = () => ME && ME.role === 'admin';
const list = n => Object.values(S[n] || {});
const clientsActive = () => list('clients').filter(c => c.active !== false).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
const cName = id => (S.clients[id] && S.clients[id].name) || 'Unknown client';
const cColor = id => (S.clients[id] && S.clients[id].color) || '#001C55';
const biz = () => S.fin_settings.business || {};
const ui = { wOff: 0, day: null, mMoney: ymOf(new Date()), mClient: ymOf(new Date()), mCal: ymOf(new Date()), billFilter: 'open' };

/* ---------- write helpers (never wait on the network: works offline) ---------- */
const fail = e => { console.error(e); toast(e && e.code === 'permission-denied' ? 'Not allowed for your login' : 'Could not save — check connection'); };
function local(col, id, v) { const o = { ...S[col] }; if (v === null) delete o[id]; else o[id] = { ...clean(v), id }; S[col] = o; schedule(); }
function add(col, data) { const id = newId(), d = { ...data, createdAt: Date.now() }; local(col, id, d); Promise.resolve(B.set(col, id, d)).catch(fail); return id; }
function put(col, id, data) { local(col, id, data); Promise.resolve(B.set(col, id, data)).catch(fail); }
function patch(col, id, data) { local(col, id, deepMerge(S[col][id], clean(data))); Promise.resolve(B.update(col, id, data)).catch(fail); }
function del(col, id) { local(col, id, null); Promise.resolve(B.remove(col, id)).catch(fail); }
function monthOpts(sel) { const cur = ymOf(new Date()), out = []; for (let k = 6; k >= -24; k--) out.push(addMonths(cur, k)); if (sel && /^\d{4}-\d{2}$/.test(sel) && !out.includes(sel)) out.push(sel); return out.sort().reverse().map(m => [m, fm(m)]); }

/* ---------- backends ---------- */
async function liveBackend() {
  const v = '10.12.2', base = `https://www.gstatic.com/firebasejs/${v}/`;
  const [appM, A, F] = await Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-firestore.js')]);
  const app = appM.initializeApp(CFG.firebaseConfig);
  const auth = A.getAuth(app);
  let db;
  try { db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) }); }
  catch (e) { db = F.getFirestore(app); }
  return {
    onAuth: cb => A.onAuthStateChanged(auth, cb),
    signIn: (e, p) => A.signInWithEmailAndPassword(auth, e, p),
    signOut: () => A.signOut(auth),
    reset: e => A.sendPasswordResetEmail(auth, e),
    async getMe(u) {
      const key = 'tkl-me-' + u.uid;
      try { const s = await F.getDoc(F.doc(db, 'users', u.uid)); const d = s.exists() ? s.data() : null; lsSet(key, d); return d; }
      catch (e) { return lsGet(key); }
    },
    listen(col, cb) {
      return F.onSnapshot(F.collection(db, col), snap => { const o = {}; snap.forEach(d => { o[d.id] = { ...d.data(), id: d.id }; }); cb(o); },
        err => { console.warn(col, err); if (err.code === 'permission-denied') cb({}); });
    },
    set: (col, id, data) => F.setDoc(F.doc(db, col, id), clean(data)),
    update: (col, id, data) => F.setDoc(F.doc(db, col, id), clean(data), { merge: true }),
    remove: (col, id) => F.deleteDoc(F.doc(db, col, id))
  };
}

function deepMerge(a, b) { const o = { ...(a || {}) }; for (const [k, v] of Object.entries(b)) o[k] = (v && typeof v === 'object' && !Array.isArray(v) && o[k] && typeof o[k] === 'object' && !Array.isArray(o[k])) ? deepMerge(o[k], v) : v; return o; }
function demoBackend() {
  const KEY = 'tkl-demo-v3';
  let D = lsGet(KEY); if (!D || !D.clients) { D = seed(); lsSet(KEY, D); }
  const L = {}; let authCb = null; let user = lsGet('tkl-demo-user');
  const emit = c => { const o = {}; for (const [k, v] of Object.entries(D[c] || {})) o[k] = { ...v, id: k }; (L[c] || []).forEach(f => f(o)); };
  const save = c => { lsSet(KEY, D); emit(c); };
  return {
    onAuth: cb => { authCb = cb; setTimeout(() => cb(user)); },
    signIn: role => { user = { uid: role === 'admin' ? 'demo-admin' : 'demo-team', email: role === 'admin' ? 'partner@kineticloom.demo' : 'team@kineticloom.demo' }; lsSet('tkl-demo-user', user); authCb(user); return Promise.resolve(); },
    signOut: () => { user = null; try { localStorage.removeItem('tkl-demo-user'); } catch { } authCb(null); return Promise.resolve(); },
    getMe: async u => (D.users || {})[u.uid] || null,
    listen(c, cb) { (L[c] = L[c] || []).push(cb); setTimeout(() => emit(c)); return () => { L[c] = (L[c] || []).filter(f => f !== cb); }; },
    set: async (c, id, data) => { (D[c] = D[c] || {})[id] = clean(data); save(c); },
    update: async (c, id, data) => { (D[c] = D[c] || {})[id] = deepMerge(D[c][id], clean(data)); save(c); },
    remove: async (c, id) => { if (D[c]) delete D[c][id]; save(c); },
    resetDemo: () => { D = seed(); lsSet(KEY, D); Object.keys(L).forEach(emit); }
  };
}

function seed() {
  const now = new Date(), m0 = monday(now), t = d => ymd(addDays(m0, d)), cur = ymOf(now), prev = addMonths(cur, -1);
  const D = { clients: {}, deliverables: {}, scripts: {}, shoots: {}, fin_invoices: {}, fin_terms: {}, fin_settings: {},
    users: { 'demo-admin': { name: 'Partner', role: 'admin', email: 'partner@kineticloom.demo' }, 'demo-team': { name: 'Team member', role: 'team', email: 'team@kineticloom.demo' } } };
  const C = (id, name, contact, phone, ig, color, v, p) => D.clients[id] = { name, contact, phone, instagram: ig, color, targets: { videos: v, posts: p }, active: true, createdAt: 1 };
  C('c1', 'Brew & Bloom Café', 'Ritika', '9800000001', 'brewandbloom', '#8A6A3A', 8, 12);
  C('c2', 'Aurum Jewels', 'Mr. Kapoor', '9800000002', 'aurumjewels', '#001C55', 6, 10);
  C('c3', 'FitNest Studio', 'Arjun', '9800000003', 'fitnest.studio', '#2F5BD3', 4, 6);
  D.fin_terms.c1 = { model: 'retainer', amount: 35000, billingDay: 1, payDays: 7, description: 'Monthly retainer: social media content and management' };
  D.fin_terms.c2 = { model: 'retainer', amount: 50000, billingDay: 5, payDays: 10, description: 'Monthly retainer: video production and Instagram management' };
  D.fin_terms.c3 = { model: 'project', amount: 0, billingDay: 1, payDays: 7, description: '' };
  D.scripts.s1 = { clientId: 'c1', title: 'Winter menu launch reel', body: 'Hook: steam rising off the new hazelnut latte. Voice-over: "Winter just got a flavour."', shots: [{ id: 'a', text: 'Wide: café exterior, morning light', done: true }, { id: 'b', text: 'Close-up: latte art pour', done: true }, { id: 'c', text: 'Slow-mo: steam over cup', done: false }, { id: 'd', text: 'Barista smile to camera', done: false }], createdAt: 2 };
  D.scripts.s2 = { clientId: 'c2', title: 'Bridal collection teaser', body: 'Soft gold palette. Hands, mirrors, silk.', shots: [{ id: 'a', text: 'Macro: necklace on silk', done: false }, { id: 'b', text: 'Model turns to mirror', done: false }, { id: 'c', text: 'Ring on hand, window light', done: false }], createdAt: 3 };
  D.shoots.h1 = { clientId: 'c1', date: t(2), start: '08:00', end: '12:00', location: 'Brew & Bloom, Indiranagar', crew: 'Camera + 1 assistant', notes: 'Bring macro lens', scriptIds: ['s1'], status: 'planned', createdAt: 4 };
  D.shoots.h2 = { clientId: 'c2', date: t(4), start: '11:00', end: '16:00', location: 'Studio', crew: 'Full crew', notes: '', scriptIds: ['s2'], status: 'planned', createdAt: 5 };
  const Dl = (id, c, type, title, due, post, status, script) => D.deliverables[id] = { clientId: c, type, title, dueDate: due, postDate: post, status, scriptId: script || '', notes: '', link: '', deliveredAt: status === 'delivered' ? due : '', createdAt: 6 };
  Dl('d1', 'c1', 'video', 'Winter menu reel', t(3), t(5), 'shooting', 's1');
  Dl('d2', 'c1', 'post', 'Hazelnut latte carousel', t(1), t(2), 'delivered');
  Dl('d3', 'c1', 'post', 'Weekend offer post', t(4), t(5), 'editing');
  Dl('d4', 'c2', 'video', 'Bridal teaser reel', t(6), t(8), 'planned', 's2');
  Dl('d5', 'c2', 'post', 'New arrivals carousel', t(0), t(1), 'delivered');
  Dl('d6', 'c3', 'video', 'Trainer intro reel', t(2), t(3), 'review');
  Dl('d7', 'c3', 'post', 'Class schedule post', t(-2), t(-1), 'editing');
  D.fin_settings.business = { name: 'The Kinetic Loom', address: '', phone: '', upi: '', prefix: 'TKL', note: 'Thank you for working with us.' };
  const yr = cur.slice(0, 4);
  D.fin_invoices.i1 = { number: `TKL-${yr}-001`, kind: 'retainer', clientId: 'c1', period: prev, issueDate: prev + '-01', dueDate: prev + '-08', items: [{ desc: 'Monthly retainer: social media content and management (' + fm(prev) + ')', qty: 1, rate: 35000 }], total: 35000, payments: [{ id: 'p1', date: prev + '-10', amount: 20000, method: 'UPI', note: '' }], createdAt: 7 };
  D.fin_invoices.i2 = { number: `TKL-${yr}-002`, kind: 'retainer', clientId: 'c1', period: cur, issueDate: cur + '-01', dueDate: cur + '-08', items: [{ desc: 'Monthly retainer: social media content and management (' + fm(cur) + ')', qty: 1, rate: 35000 }], total: 35000, payments: [], createdAt: 8 };
  D.fin_invoices.i3 = { number: `TKL-${yr}-003`, kind: 'project', clientId: 'c3', period: '', issueDate: cur + '-02', dueDate: cur + '-09', items: [{ desc: 'Studio launch film', qty: 1, rate: 40000 }, { desc: 'Photo set (20 edited images)', qty: 1, rate: 12000 }], total: 52000, payments: [{ id: 'p2', date: cur + '-03', amount: 26000, method: 'UPI', note: '50% advance' }], createdAt: 9 };
  return D;
}

/* ---------- light / dark ---------- */
const THEME_L = { auto: 'Auto (follows this device)', light: 'Light', dark: 'Dark' };
function applyTheme(t) {
  if (!THEME_L[t]) t = 'auto';
  const r = document.documentElement;
  if (t === 'auto') r.removeAttribute('data-theme'); else r.setAttribute('data-theme', t);
  lsSet('tkl-theme', t);
  const b = $('#themeBtn'); if (b) { b.innerHTML = ico(t === 'dark' ? 'moon' : t === 'light' ? 'sun' : 'auto'); b.setAttribute('aria-label', 'Theme: ' + THEME_L[t] + '. Tap to change.'); b.title = 'Theme: ' + THEME_L[t]; }
  return t;
}
applyTheme(lsGet('tkl-theme') || 'auto');

/* ---------- UI plumbing ---------- */
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
function openModal(html) { $('#sheet').innerHTML = html; $('#modal').classList.add('on'); document.body.style.overflow = 'hidden'; const f = $('#sheet').querySelector('input,select,textarea'); if (f && window.innerWidth > 700) f.focus(); }
function closeModal() { $('#modal').classList.remove('on'); $('#sheet').innerHTML = ''; document.body.style.overflow = ''; }
function confirmBox(text, yesLabel, onYes) {
  openModal(`<h3>${esc(text)}</h3><p class="mute small">This can't be undone.</p><div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn ghost" data-a="modal-close">Cancel</button><button class="btn danger" id="cfYes">${esc(yesLabel)}</button></div>`);
  $('#cfYes').onclick = () => { closeModal(); onYes(); };
}

/* Generic form. fields: {k,label,type,options,value,hint,req,full} */
function form({ title, fields, save, saveLabel = 'Save', onDelete, extra = '' }) {
  const f = x => {
    const id = 'f_' + x.k, val = x.value ?? '';
    let input;
    if (x.type === 'select') input = `<select id="${id}">${x.options.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(val) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
    else if (x.type === 'textarea') input = `<textarea id="${id}" placeholder="${esc(x.ph || '')}">${esc(val)}</textarea>`;
    else if (x.type === 'checks') input = `<div class="checks" id="${id}">${x.options.length ? x.options.map(([v, l]) => `<label><input type="checkbox" value="${esc(v)}"${(val || []).includes(v) ? ' checked' : ''}>${esc(l)}</label>`).join('') : '<span class="mute small">Nothing to pick yet.</span>'}</div>`;
    else input = `<input id="${id}" type="${x.type || 'text'}" value="${esc(val)}" placeholder="${esc(x.ph || '')}"${x.type === 'number' ? ' inputmode="decimal" step="any"' : ''}${x.type === 'tel' ? ' inputmode="tel"' : ''}>`;
    return `<div class="fld"><label for="${id}">${esc(x.label)}${x.req ? ' *' : ''}</label>${input}${x.hint ? `<span class="hint">${esc(x.hint)}</span>` : ''}</div>`;
  };
  const rows = []; for (let i = 0; i < fields.length; i++) { const x = fields[i]; if (x.half && fields[i + 1] && fields[i + 1].half) { rows.push(`<div class="two">${f(x)}${f(fields[i + 1])}</div>`); i++; } else rows.push(f(x)); }
  openModal(`<div class="sec"><h2>${esc(title)}</h2><button class="iconbtn" data-a="modal-close" aria-label="Close">✕</button></div>${rows.join('')}${extra}<p class="err" id="fErr"></p><div class="row between"><span>${onDelete ? '<button class="btn danger sm" id="fDel">Delete</button>' : ''}</span><span class="row"><button class="btn ghost" data-a="modal-close">Cancel</button><button class="btn navy" id="fSave">${esc(saveLabel)}</button></span></div>`);
  $('#fSave').onclick = () => {
    const v = {};
    for (const x of fields) {
      const el = $('#f_' + x.k);
      if (x.type === 'checks') v[x.k] = [...el.querySelectorAll('input:checked')].map(i => i.value);
      else if (x.type === 'number') v[x.k] = el.value === '' ? '' : num(el.value);
      else v[x.k] = el.value.trim();
      if (x.req && (v[x.k] === '' || v[x.k] == null)) { $('#fErr').textContent = `Please fill in “${x.label}”.`; el.focus(); return; }
    }
    if (save(v) !== false) closeModal();
  };
  if (onDelete) $('#fDel').onclick = () => { closeModal(); onDelete(); };
}

/* ---------- business logic ---------- */
function invPaid(i) { return (i.payments || []).reduce((s, p) => s + num(p.amount), 0); }
function invBal(i) { return Math.max(0, num(i.total) - invPaid(i)); }
function invStatus(i) { const bal = invBal(i); if (bal <= 0) return 'paid'; if (i.dueDate && i.dueDate < todayS()) return 'overdue'; return invPaid(i) > 0 ? 'partial' : 'unpaid'; }
const STL = { paid: 'Paid', partial: 'Part paid', unpaid: 'Unpaid', overdue: 'Overdue' };
function invWho(i) { return i.kind === 'onetime' ? (i.customer && i.customer.name) || 'Customer' : cName(i.clientId); }
function invPhone(i) { return i.kind === 'onetime' ? (i.customer && i.customer.phone) || '' : (S.clients[i.clientId] && S.clients[i.clientId].phone) || ''; }
function nextBillNo(dateS) {
  const pre = (biz().prefix || 'TKL').replace(/[^A-Za-z0-9]/g, '') || 'TKL', yr = (dateS || todayS()).slice(0, 4), head = `${pre}-${yr}-`;
  let max = 0; list('fin_invoices').forEach(i => { if ((i.number || '').startsWith(head)) max = Math.max(max, parseInt(i.number.slice(head.length), 10) || 0); });
  return head + String(max + 1).padStart(3, '0');
}
// Retainer bills that should exist (billing day reached) but don't yet: this month and last month.
function dueRetainers() {
  const out = [], t = todayS(), cur = ymOf(new Date());
  for (const c of clientsActive()) {
    const tm = S.fin_terms[c.id]; if (!tm || tm.model !== 'retainer' || !num(tm.amount)) continue;
    for (const per of [addMonths(cur, -1), cur]) {
      const day = Math.min(Math.max(1, num(tm.billingDay) || 1), 28), billDate = `${per}-${pad(day)}`;
      if (billDate > t) continue;
      if (tm.startMonth && per < tm.startMonth) continue;
      const exists = list('fin_invoices').some(i => i.kind === 'retainer' && i.clientId === c.id && i.period === per);
      if (!exists) out.push({ client: c, terms: tm, period: per, billDate });
    }
  }
  return out;
}
function makeRetainerBill(d) {
  const due = ymd(addDays(pd(d.billDate), num(d.terms.payDays) || 7));
  const desc = `${d.terms.description || 'Monthly retainer'} (${fm(d.period)})`;
  return add('fin_invoices', { number: nextBillNo(d.billDate), kind: 'retainer', clientId: d.client.id, period: d.period, issueDate: d.billDate, dueDate: due, items: [{ desc, service: d.terms.retainerService || 'social', qty: 1, rate: num(d.terms.amount) }], total: num(d.terms.amount), payments: [], notes: '' });
}
function money(ym) {
  const a = ym + '-01', b = monthEnd(ym), invs = list('fin_invoices');
  let carried = 0, billed = 0, received = 0;
  for (const i of invs) {
    const paidBefore = (i.payments || []).filter(p => p.date < a).reduce((s, p) => s + num(p.amount), 0);
    if (i.issueDate < a) carried += Math.max(0, num(i.total) - paidBefore);
    if (inRange(i.issueDate, a, b)) billed += num(i.total);
    received += (i.payments || []).filter(p => inRange(p.date, a, b)).reduce((s, p) => s + num(p.amount), 0);
  }
  // retainers expected this month that have no bill yet
  let unbilled = 0;
  if (ym >= ymOf(new Date())) for (const c of clientsActive()) { const tm = S.fin_terms[c.id]; if (tm && tm.model === 'retainer' && !(tm.startMonth && ym < tm.startMonth) && !invs.some(i => i.kind === 'retainer' && i.clientId === c.id && i.period === ym)) unbilled += num(tm.amount); }
  if (ym >= ymOf(new Date())) for (const c of clientsActive()) { const tm = S.fin_terms[c.id]; if (tm && tm.model === 'project' && num(tm.unitRate) > 0 && !invs.some(i => i.kind === 'project' && i.clientId === c.id && i.period === ym)) unbilled += num(tm.unitRate) * num(c.targets && c.targets.videos); }
  const expected = carried + billed + unbilled;
  return { carried, billed, unbilled, received, expected, balance: Math.max(0, expected - received) };
}
function bySvc(ym) {
  const a0 = ym + '-01', b0 = monthEnd(ym), o = Object.fromEntries(SVC.map(([k]) => [k, 0]));
  for (const i of list('fin_invoices')) if (inRange(i.issueDate, a0, b0)) for (const x of i.items || []) o[itemSvc(i, x)] += num(x.qty) * num(x.rate);
  return o;
}
function scriptProg(s) { const sh = s.shots || []; return { done: sh.filter(x => x.done).length, total: sh.length }; }
function shootProg(h) { let done = 0, total = 0; (h.scriptIds || []).forEach(id => { const s = S.scripts[id]; if (s) { const p = scriptProg(s); done += p.done; total += p.total; } }); return { done, total }; }
// After a tick: if every shot of a shoot is done, finish it and move its deliverables to Editing.
function afterTick(scriptId) {
  let moved = 0, finished = 0;
  for (const h of list('shoots')) {
    if (!(h.scriptIds || []).includes(scriptId) || h.status === 'done') continue;
    const p = shootProg(h); if (!p.total || p.done < p.total) continue;
    patch('shoots', h.id, { status: 'done', completedAt: todayS() }); finished++;
    for (const d of list('deliverables')) if (h.scriptIds.includes(d.scriptId) && (d.status === 'planned' || d.status === 'shooting')) { patch('deliverables', d.id, { status: 'editing' }); moved++; }
  }
  if (finished) toast(`Shoot complete${moved ? ` — ${moved} deliverable${moved > 1 ? 's' : ''} moved to Editing` : ''}`);
}
function gcalUrl(title, dateS, start, end, details, location) {
  const d = dateS.replace(/-/g, '');
  let dates;
  if (start) {
    const s = start.replace(':', '') + '00';
    let e = end && end > start ? end : `${pad(Math.min(23, Number(start.slice(0, 2)) + 2))}:${start.slice(3, 5)}`;
    dates = `${d}T${s}/${d}T${e.replace(':', '')}00`;
  } else dates = `${d}/${ymd(addDays(pd(dateS), 1)).replace(/-/g, '')}`;
  const p = new URLSearchParams({ action: 'TEMPLATE', text: title, dates, ctz: TZ, details: details || '', location: location || '' });
  return `https://calendar.google.com/calendar/render?${p.toString()}&authuser=${encodeURIComponent(CAL_ACCOUNT)}`;
}
function shootCal(h) {
  const scripts = (h.scriptIds || []).map(id => S.scripts[id] && S.scripts[id].title).filter(Boolean);
  return gcalUrl(`Shoot · ${cName(h.clientId)}`, h.date, h.start, h.end, [h.crew && 'Crew: ' + h.crew, scripts.length && 'Scripts: ' + scripts.join(', '), h.notes].filter(Boolean).join('\n'), h.location);
}
function waNumber(p) { let d = String(p || '').replace(/\D/g, ''); if (d.length === 10) d = '91' + d; if (d.length === 11 && d.startsWith('0')) d = '91' + d.slice(1); return d; }

/* ---------- routing ---------- */
function route() { const h = decodeURIComponent(location.hash.slice(1)) || 'dashboard'; const [v, id, tab] = h.split('-'); return { v, id, tab }; }
let pending = false, raf = 0;
function holding() { const a = document.activeElement; return a && $('#main').contains(a) && a.matches('input:not([type=checkbox]),textarea'); }
function schedule() { cancelAnimationFrame(raf); raf = requestAnimationFrame(render); }
function render() {
  if (!ME) return;
  if (holding()) { pending = true; return; }
  pending = false;
  const r = route(), main = $('#main');
  const adminOnly = ['billing', 'bill', 'admin'];
  let html;
  if (adminOnly.includes(r.v) && !isAdmin()) html = `<div class="card empty">This section is for partners only.</div>`;
  else html = (VIEWS[r.v] || VIEWS.dashboard)(r);
  const y = window.scrollY, same = main.dataset.view === location.hash;
  main.innerHTML = html; main.dataset.view = location.hash;
  if (same) window.scrollTo(0, y);
  renderNav(r);
}

function renderNav(r) {
  const navItem = (href, icon, label, cur) => `<a href="#${href}" class="${cur ? 'cur' : ''}">${icon}<span>${esc(label)}</span></a>`;
  const cl = clientsActive();
  $('#drawer').innerHTML = `<div class="row between" style="padding:0 6px"><span class="brand"><span class="chip"><img src="logo.png" alt="" style="height:34px"></span></span><button class="iconbtn" data-a="close-drawer" aria-label="Close menu">✕</button></div>
  <div class="nav">
    <div class="lbl">Studio</div>
    ${navItem('dashboard', ico('home'), 'Dashboard', r.v === 'dashboard')}
    ${navItem('calendar', ico('cal'), 'Calendar', r.v === 'calendar')}
    ${navItem('shoots', ico('cam'), 'All shoots', r.v === 'shoots')}
    ${isAdmin() ? navItem('billing', ico('bill'), 'Billing', r.v === 'billing' || r.v === 'bill') : ''}
    <div class="lbl">Clients</div>
    ${cl.length ? cl.map(c => `<a href="#c-${c.id}" class="${r.v === 'c' && r.id === c.id ? 'cur' : ''}"><span class="sw" style="background:${esc(c.color || '#001C55')}"></span><span>${esc(c.name)}</span></a>`).join('') : `<span class="mute small" style="padding:8px 12px">No clients yet${isAdmin() ? ' — add one in Admin' : ''}.</span>`}
    ${isAdmin() ? `<div class="lbl">Manage</div>${navItem('admin', ico('gear'), 'Admin', r.v === 'admin')}` : ''}
    <div class="lbl">Account</div>
    <a href="#" data-a="signout">${ico('out')}<span>Sign out (${esc(ME.name || 'me')})</span></a>
  </div>`;
  const bi = (href, icon, label, cur) => `<a href="#${href}" class="${cur ? 'cur' : ''}">${ico(icon)}<span>${label}</span></a>`;
  $('#bnav').innerHTML = bi('dashboard', 'home', 'Home', r.v === 'dashboard') + bi('calendar', 'cal', 'Calendar', r.v === 'calendar') + bi('shoots', 'cam', 'Shoots', r.v === 'shoots' || r.v === 'shoot') + (isAdmin() ? bi('billing', 'bill', 'Billing', r.v === 'billing' || r.v === 'bill') : '');
}

/* ---------- shared pieces ---------- */
const monthNav = (key, ym) => `<div class="row" style="gap:6px"><button class="iconbtn" data-a="mnav" data-k="${key}" data-d="-1" aria-label="Previous month">${ico('left')}</button><span class="b" style="min-width:128px;text-align:center">${fm(ym)}</span><button class="iconbtn" data-a="mnav" data-k="${key}" data-d="1" aria-label="Next month">${ico('right')}</button></div>`;
const chip = (cls, label) => `<span class="chipS ${esc(cls)}">${esc(label)}</span>`;
const bar = (a, b) => `<div class="bar"><i style="width:${b ? Math.min(100, Math.round(a / b * 100)) : 0}%"></i></div>`;
function delRow(d, showClient = true) {
  const cal = d.postDate ? `<a class="iconbtn" style="width:36px;height:36px" href="${esc(gcalUrl(`Post goes live · ${cName(d.clientId)}: ${d.title}`, d.postDate, '', '', 'Instagram post / reel', ''))}" target="_blank" rel="noopener" title="Add posting date to Google Calendar" aria-label="Add posting date to Google Calendar">${ico('cal')}</a>` : '';
  return `<div class="li"><span class="ic ${d.type === 'video' ? 'dark' : ''}">${ico(d.type === 'video' ? 'video' : 'post')}</span>
  <div class="grow"><a href="#" class="clink t" data-a="edit-del" data-id="${d.id}">${esc(d.title || 'Untitled')}</a><div class="small mute">${showClient ? esc(cName(d.clientId)) + ' · ' : ''}Due ${fd(d.dueDate)}${d.postDate ? ' · Live ' + fd(d.postDate) : ''}</div></div>
  <span class="acts"><select class="inl" data-c="dstatus" data-id="${d.id}" aria-label="Status">${DSTAT.map(([v, l]) => `<option value="${v}"${d.status === v ? ' selected' : ''}>${l}</option>`).join('')}</select>${cal}</span></div>`;
}
function shootRow(h, showClient = true) {
  const p = shootProg(h);
  return `<a class="li clink" href="#shoot-${h.id}"><span class="ic navy">${ico('cam')}</span><div class="grow"><div class="t">${showClient ? esc(cName(h.clientId)) : esc(h.location || 'Shoot')}</div><div class="small mute">${fdw(h.date)}${h.start ? ' · ' + timeF(h.start) + (h.end ? '–' + timeF(h.end) : '') : ''}${showClient && h.location ? ' · ' + esc(h.location) : ''}</div></div>${h.status === 'done' ? chip('done', 'Done') : p.total ? `<span class="small b num">${p.done}/${p.total} shots</span>` : ''}</a>`;
}

/* ---------- views ---------- */
const VIEWS = {};

VIEWS.dashboard = () => {
  const ws = addDays(monday(new Date()), 7 * ui.wOff), a = ymd(ws), b = ymd(addDays(ws, 6)), t = todayS();
  const dels = list('deliverables'), due = dels.filter(d => inRange(d.dueDate, a, b)), done = due.filter(d => d.status === 'delivered');
  const shootsW = list('shoots').filter(h => inRange(h.date, a, b)).sort((x, y) => (x.date + x.start).localeCompare(y.date + y.start));
  const postsW = dels.filter(d => inRange(d.postDate, a, b));
  const overdue = dels.filter(d => d.dueDate && d.dueDate < t && d.status !== 'delivered' && d.status !== 'review').sort((x, y) => x.dueDate.localeCompare(y.dueDate));
  const pct = due.length ? Math.round(done.length / due.length * 100) : 0;
  const R = 52, C = 2 * Math.PI * R, arc = C * 0.75, fill = arc * (due.length ? done.length / due.length : 0);
  const strip = [...Array(7)].map((_, i) => {
    const d = ymd(addDays(ws, i)), n = dels.filter(x => x.dueDate === d && x.status !== 'delivered').length + list('shoots').filter(h => h.date === d).length;
    return `<button class="day${d === t ? ' today' : ''}${ui.day === d ? ' sel' : ''}" data-a="pickday" data-d="${d}"><span class="small">${DAYS[i]}</span><b>${pd(d).getDate()}</b><span class="dots">${'<i></i>'.repeat(Math.min(n, 4))}</span></button>`;
  }).join('');
  const days = ui.day && inRange(ui.day, a, b) ? [ui.day] : [...Array(7)].map((_, i) => ymd(addDays(ws, i)));
  const agenda = days.map(d => {
    const items = [
      ...list('shoots').filter(h => h.date === d).map(h => shootRow(h)),
      ...dels.filter(x => x.dueDate === d).map(x => delRow(x)),
      ...dels.filter(x => x.postDate === d && x.dueDate !== d).map(x => `<div class="li"><span class="ic">${ico('post')}</span><div class="grow"><a href="#" class="clink t" data-a="edit-del" data-id="${x.id}">${esc(x.title)}</a><div class="small mute">${esc(cName(x.clientId))} · goes live on Instagram</div></div>${chip(x.status, DSTATL[x.status] || '')}</div>`)
    ];
    return items.length ? `<div class="dayhead">${fdw(d)}${d === t ? ' · Today' : ''}</div><div class="list">${items.join('')}</div>` : (days.length === 1 ? `<div class="empty">Nothing on ${fdw(d)}.</div>` : '');
  }).join('') || `<div class="empty">Nothing scheduled this week yet.</div>`;
  const perClient = clientsActive().map(c => {
    const mine = due.filter(d => d.clientId === c.id); if (!mine.length) return '';
    const dn = mine.filter(d => d.status === 'delivered').length;
    return `<a class="li clink" href="#c-${c.id}"><span class="sw" style="background:${esc(c.color || '#001C55')}"></span><div class="grow"><div class="row between"><span class="t">${esc(c.name)}</span><span class="small b num">${dn}/${mine.length}</span></div>${bar(dn, mine.length)}</div></a>`;
  }).join('') || `<div class="empty">No deliveries due this week.</div>`;

  let moneyCard = '';
  if (isAdmin()) {
    const m = money(ui.mMoney), dueN = dueRetainers().length;
    moneyCard = `<section class="card"><div class="sec"><h2>Money</h2>${monthNav('mMoney', ui.mMoney)}</div>
    <div class="stats s4"><div class="stat"><span class="small mute">Carried over</span><span class="v num" style="text-align:left">${inr(m.carried)}</span><span class="small mute">unpaid from before</span></div>
    <div class="stat"><span class="small mute">New this month</span><span class="v" >${inr(m.billed + m.unbilled)}</span><span class="small mute">${m.unbilled ? inr(m.unbilled) + ' not billed yet' : 'all billed'}</span></div>
    <div class="stat"><span class="small mute">Received</span><span class="v" style="color:var(--ok)">${inr(m.received)}</span><span class="small mute">payments this month</span></div>
    <div class="stat"><span class="small mute">Balance to collect</span><span class="v" style="color:var(--navy)">${inr(m.balance)}</span><span class="small mute">of ${inr(m.expected)} expected</span></div></div>
    <div style="margin:14px 0 10px">${bar(m.received, m.expected)}</div>
    ${(() => { const s = bySvc(ui.mMoney), other = OTHER_SVC.reduce((t, k) => t + s[k], 0); return other ? `<p class="small mute" style="margin:0 0 8px">Includes ${inr(other)} from other services (photography, managed, other).</p>` : ''; })()}
    <div class="row between"><span class="small mute">${dueN ? `${dueN} retainer bill${dueN > 1 ? 's are' : ' is'} due to be created and sent.` : 'No retainer bills waiting.'}</span><a class="btn sm ${dueN ? 'navy' : 'ghost'}" href="#billing">Open billing</a></div></section>`;
  }

  return `<div class="sec"><div><h1>${ui.wOff === 0 ? 'This week' : ui.wOff === -1 ? 'Last week' : ui.wOff === 1 ? 'Next week' : 'Week of ' + fd(a)}</h1><div class="mute">${fd(a)} – ${fdy(b)} · Hi ${esc(ME.name || '')}</div></div>
  <div class="row" style="gap:6px"><button class="iconbtn" data-a="wnav" data-d="-1" aria-label="Previous week">${ico('left')}</button>${ui.wOff ? `<button class="btn ghost sm" data-a="wnav" data-d="0">Today</button>` : ''}<button class="iconbtn" data-a="wnav" data-d="1" aria-label="Next week">${ico('right')}</button></div></div>
  <div class="week">${strip}</div>
  <div class="grid g2" style="margin-top:16px">
    <section class="slate"><div class="row between"><span class="b">Deliveries</span><span class="small mute">Mon–Sun</span></div>
      <div class="ringwrap"><svg viewBox="0 0 140 120" class="ring" role="img" aria-label="${done.length} of ${due.length} delivered">
        <circle cx="70" cy="66" r="${R}" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${arc} ${C}" transform="rotate(135 70 66)"/>
        ${fill > 0 ? `<circle cx="70" cy="66" r="${R}" fill="none" stroke="#FFFFFF" stroke-width="12" stroke-linecap="round" stroke-dasharray="${fill} ${C}" transform="rotate(135 70 66)"/>` : ''}</svg>
        <div class="ringtxt"><span class="big">${done.length}<span style="opacity:.5;font-size:.6em">/${due.length}</span></span><span class="small mute">delivered · ${pct}%</span></div></div>
      <div class="stats" style="grid-template-columns:repeat(3,minmax(0,1fr))"><div class="stat"><span class="v">${shootsW.length}</span><span class="small mute">shoots</span></div><div class="stat"><span class="v">${postsW.length}</span><span class="small mute">going live</span></div><div class="stat"><span class="v" style="color:${overdue.length ? '#FF9C8F' : 'inherit'}">${overdue.length}</span><span class="small mute">overdue</span></div></div>
      <div class="row" style="margin-top:16px"><button class="btn light sm" data-a="new-del">${ico('plus')}Deliverable</button><button class="btn sm out" data-a="new-shoot">${ico('cam')}Shoot</button></div>
    </section>
    <section class="card"><div class="sec"><h2>${ui.day && inRange(ui.day, a, b) ? fdw(ui.day) : 'Week plan'}</h2>${ui.day ? `<button class="btn ghost sm" data-a="pickday" data-d="">Whole week</button>` : ''}</div>${agenda}</section>
  </div>
  <div class="grid g2" style="margin-top:16px">
    ${moneyCard}
    ${(() => { const ym = ymOf(new Date()), a0 = ym + '-01', b0 = monthEnd(ym); const rows = clientsActive().map(c => {
        const ds = list('deliverables').filter(d => d.clientId === c.id && inRange(d.status === 'delivered' ? (d.deliveredAt || d.dueDate) : d.dueDate, a0, b0));
        const vd = ds.filter(d => d.type === 'video' && d.status === 'delivered').length, va = ds.filter(d => d.type === 'video').length, pdn = ds.filter(d => d.type === 'post' && d.status === 'delivered').length, pa = ds.filter(d => d.type === 'post').length;
        let money = '';
        if (isAdmin()) { const invs = list('fin_invoices').filter(i => i.clientId === c.id); const billed = invs.filter(i => inRange(i.issueDate, a0, b0)).reduce((s, i) => s + num(i.total), 0); const recv = invs.reduce((s, i) => s + (i.payments || []).filter(p => inRange(p.date, a0, b0)).reduce((t, p) => t + num(p.amount), 0), 0); const owed = invs.reduce((s, i) => s + invBal(i), 0); money = `<div class="small mute">Billed ${inr(billed)} · received ${inr(recv)}${owed ? ` · <span style="color:var(--bad)">owes ${inr(owed)}</span>` : ''}</div>`; }
        return `<a class="li clink" href="#c-${c.id}"><span class="sw" style="background:${esc(c.color || '#001C55')}"></span><div class="grow"><div class="t">${esc(c.name)}</div><div class="small mute">${(() => { const tm = S.fin_terms[c.id] || {}; if (tm.startMonth && tm.startMonth > ym && !ds.length) return 'Starts ' + fm(tm.startMonth); const tv = va || num(c.targets && c.targets.videos), tp = pa || num(c.targets && c.targets.posts); return (tv ? `Videos ${vd}/${tv}` : `${vd} video${vd === 1 ? '' : 's'} delivered`) + (tp ? ` · posts ${pdn}/${tp}` : ''); })()}</div>${money}</div></a>`; }).join('');
      return `<section class="card"><div class="sec"><h2>Clients this month</h2><span class="small mute">${fm(ym)}</span></div><div class="list">${rows || '<div class="empty">No clients yet.</div>'}</div></section>`; })()}
    <section class="card"><div class="sec"><h2>By client</h2><span class="small mute">delivered this week</span></div><div class="list">${perClient}</div></section>
    ${overdue.length ? `<section class="card"><div class="sec"><h2>Overdue</h2><span class="small mute">${overdue.length}</span></div><div class="list">${overdue.slice(0, 8).map(d => delRow(d)).join('')}</div></section>` : ''}
  </div>`;
};

VIEWS.calendar = () => {
  const ym = ui.mCal;
  return `<div class="sec"><div><h1>Content calendar</h1><div class="mute">All clients · posts going live and shoots</div></div>${monthNav('mCal', ym)}</div>
  ${calGrid(ym, null)}`;
};

function calGrid(ym, clientId) {
  const first = pd(ym + '-01'), start = monday(first), t = todayS();
  const dels = list('deliverables').filter(d => !clientId || d.clientId === clientId), shoots = list('shoots').filter(h => !clientId || h.clientId === clientId);
  let cells = '';
  const rows = Math.ceil((((first.getDay() + 6) % 7) + pd(monthEnd(ym)).getDate()) / 7);
  for (let i = 0; i < rows * 7; i++) {
    const d = ymd(addDays(start, i));
    const ev = [...shoots.filter(h => h.date === d).map(h => `<span class="ev sh" style="--c:${esc(cColor(h.clientId))}">● Shoot${clientId ? '' : ' · ' + esc(cName(h.clientId))}</span>`),
    ...dels.filter(x => x.postDate === d).map(x => `<span class="ev" style="--c:${esc(cColor(x.clientId))}">${x.type === 'video' ? '▶' : '▢'} ${esc(x.title)}</span>`)];
    cells += `<button class="cell${d.slice(0, 7) !== ym ? ' out' : ''}${d === t ? ' today' : ''}" data-a="calday" data-d="${d}" data-cl="${esc(clientId || '')}"><span class="dn">${pd(d).getDate()}</span>${ev.slice(0, 3).join('')}${ev.length > 3 ? `<span class="ev more">+${ev.length - 3} more</span>` : ''}</button>`;
  }
  return `<div class="cal card"><div class="calhead">${DAYS.map(d => `<span>${d}</span>`).join('')}</div><div class="calbody">${cells}</div></div>
  <p class="small mute">Tap a day to see it or add a post. ▶ video / reel · ▢ post · ● shoot</p>`;
}

VIEWS.shoots = () => {
  const t = todayS(), all = list('shoots').sort((x, y) => (x.date + (x.start || '')).localeCompare(y.date + (y.start || '')));
  const up = all.filter(h => h.date >= t), past = all.filter(h => h.date < t).reverse();
  return `<div class="sec"><div><h1>Shoots</h1><div class="mute">Every client, in date order</div></div><button class="btn navy" data-a="new-shoot">${ico('plus')}Schedule shoot</button></div>
  <section class="card"><h3>Coming up</h3><div class="list">${up.map(h => shootRow(h)).join('') || '<div class="empty">No shoots scheduled.</div>'}</div></section>
  <section class="card" style="margin-top:16px"><h3>Past</h3><div class="list">${past.slice(0, 30).map(h => shootRow(h)).join('') || '<div class="empty">No past shoots yet.</div>'}</div></section>`;
};

VIEWS.c = r => {
  const c = S.clients[r.id]; if (!c) return `<div class="card empty">This client was not found. <a href="#dashboard">Back to dashboard</a></div>`;
  const tab = r.tab || 'overview';
  const tabs = [['overview', 'Overview'], ['deliverables', 'Deliverables'], ['calendar', 'Content calendar'], ['scripts', 'Scripts'], ['shoots', 'Shoots'], ...(isAdmin() ? [['billing', 'Billing']] : [])];
  const wa = waNumber(c.phone);
  const head = `<div class="sec"><div class="row"><span class="sw" style="width:18px;height:18px;border-radius:6px;background:${esc(c.color || '#001C55')}"></span><div><h1>${esc(c.name)}</h1><div class="mute small">${[c.contact, c.instagram && '@' + String(c.instagram).replace(/^@/, '')].filter(Boolean).map(esc).join(' · ')}</div></div></div>
  <div class="row">${wa ? `<a class="btn ghost sm" href="https://wa.me/${wa}" target="_blank" rel="noopener">${ico('wa')}WhatsApp</a>` : ''}${isAdmin() ? `<button class="btn ghost sm" data-a="edit-client" data-id="${c.id}">Edit client</button>` : ''}</div></div>
  <nav class="tabs">${tabs.map(([k, l]) => `<a href="#c-${c.id}-${k}" class="${tab === k ? 'cur' : ''}">${l}</a>`).join('')}</nav>`;
  return head + (CT[tab] || CT.overview)(c);
};

const CT = {};
CT.overview = c => {
  const ym = ui.mClient, a = ym + '-01', b = monthEnd(ym), t = todayS();
  const mine = list('deliverables').filter(d => d.clientId === c.id && inRange(d.dueDate, a, b));
  const cnt = (type) => { const x = mine.filter(d => d.type === type); return { all: x.length, done: x.filter(d => d.status === 'delivered').length }; };
  const v = cnt('video'), p = cnt('post'), tv = num(c.targets && c.targets.videos), tp = num(c.targets && c.targets.posts);
  const pipe = DSTAT.map(([k, l]) => `<div class="stat"><span class="v">${mine.filter(d => d.status === k).length}</span><span class="small mute">${l}</span></div>`).join('');
  const shoots = list('shoots').filter(h => h.clientId === c.id && h.date >= t).sort((x, y) => x.date.localeCompare(y.date)).slice(0, 4);
  const next = list('deliverables').filter(d => d.clientId === c.id && d.status !== 'delivered').sort((x, y) => (x.dueDate || '9').localeCompare(y.dueDate || '9')).slice(0, 6);
  let fin = '';
  if (isAdmin()) {
    const tm = S.fin_terms[c.id] || {}, invs = list('fin_invoices').filter(i => i.clientId === c.id), owed = invs.reduce((s, i) => s + invBal(i), 0);
    fin = `<section class="card"><div class="sec"><h3>Money</h3><a class="btn ghost sm" href="#c-${c.id}-billing">Bills</a></div><div class="stats"><div class="stat"><span class="small mute">${tm.model === 'retainer' ? 'Monthly retainer' : 'Billing'}</span><span class="v">${tm.model === 'retainer' ? inr(tm.amount) : tm.model === 'flex' ? 'Free flow' : num(tm.unitRate) > 0 ? inr(tm.unitRate) + ' / video' : 'Per project'}</span>${tm.model === 'retainer' ? `<span class="small mute">billed on day ${num(tm.billingDay) || 1}</span>` : ''}</div><div class="stat"><span class="small mute">Owed to us</span><span class="v" style="color:var(--navy)">${inr(owed)}</span></div></div></section>`;
  }
  return `<div class="sec"><h2>Month targets</h2>${monthNav('mClient', ym)}</div>
  <div class="grid g2"><section class="slate"><div class="stats">
    <div class="stat"><span class="small mute">Videos delivered</span><span class="big">${v.done}<span style="opacity:.5;font-size:.6em"> / ${tv || v.all}</span></span>${bar(v.done, tv || v.all)}<span class="small mute">${v.all} planned${tv ? ` · target ${tv}` : ''}</span></div>
    <div class="stat"><span class="small mute">Posts delivered</span><span class="big">${p.done}<span style="opacity:.5;font-size:.6em"> / ${tp || p.all}</span></span>${bar(p.done, tp || p.all)}<span class="small mute">${p.all} planned${tp ? ` · target ${tp}` : ''}</span></div></div>
    <div class="stats pipe" style="margin-top:18px;gap:8px">${pipe}</div></section>
    <section class="card"><div class="sec"><h3>Next up</h3><button class="btn sm navy" data-a="new-del" data-cl="${c.id}">${ico('plus')}Add</button></div><div class="list">${next.map(d => delRow(d, false)).join('') || '<div class="empty">Nothing pending.</div>'}</div></section></div>
  <div class="grid g2" style="margin-top:16px"><section class="card"><div class="sec"><h3>Upcoming shoots</h3><button class="btn sm ghost" data-a="new-shoot" data-cl="${c.id}">${ico('plus')}Shoot</button></div><div class="list">${shoots.map(h => shootRow(h, false)).join('') || '<div class="empty">No shoots scheduled.</div>'}</div></section>${fin}</div>`;
};
CT.deliverables = c => {
  const ym = ui.mClient, a = ym + '-01', b = monthEnd(ym);
  const mine = list('deliverables').filter(d => d.clientId === c.id && (inRange(d.dueDate, a, b) || (!d.dueDate && ym === ymOf(new Date())))).sort((x, y) => (x.dueDate || '').localeCompare(y.dueDate || ''));
  const grp = type => mine.filter(d => d.type === type);
  return `<div class="sec">${monthNav('mClient', ym)}<button class="btn navy" data-a="new-del" data-cl="${c.id}">${ico('plus')}Add deliverable</button></div>
  <div class="grid g2"><section class="card"><div class="sec"><h3>Videos / reels</h3><span class="small mute">${grp('video').filter(d => d.status === 'delivered').length}/${grp('video').length} delivered</span></div><div class="list">${grp('video').map(d => delRow(d, false)).join('') || '<div class="empty">No videos this month.</div>'}</div></section>
  <section class="card"><div class="sec"><h3>Posts</h3><span class="small mute">${grp('post').filter(d => d.status === 'delivered').length}/${grp('post').length} delivered</span></div><div class="list">${grp('post').map(d => delRow(d, false)).join('') || '<div class="empty">No posts this month.</div>'}</div></section></div>
  <p class="small mute">Deliverables are listed by the month they're due to the client. Tap one to edit it; change the status from the menu on the right.</p>`;
};
CT.calendar = c => `<div class="sec"><h2>Content calendar</h2>${monthNav('mClient', ui.mClient)}</div>${calGrid(ui.mClient, c.id)}`;
CT.scripts = c => {
  const mine = list('scripts').filter(s => s.clientId === c.id).sort((x, y) => (y.createdAt || 0) - (x.createdAt || 0));
  return `<div class="sec"><span class="mute">Scripts are for our own shoots. Clients don't see them.</span><button class="btn navy" data-a="new-script" data-cl="${c.id}">${ico('plus')}New script</button></div>
  <div class="grid g3">${mine.map(s => { const p = scriptProg(s); return `<a class="card clink" href="#script-${s.id}" style="display:grid;gap:10px"><div class="row between"><span class="ic">${ico('script')}</span>${p.total && p.done === p.total ? chip('done', 'All shot') : `<span class="small b">${p.done}/${p.total} shots</span>`}</div><h3>${esc(s.title || 'Untitled script')}</h3><span class="small mute" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(s.body || 'No notes yet')}</span>${bar(p.done, p.total)}</a>`; }).join('') || '<div class="card empty">No scripts yet. Create one and add its shot list.</div>'}</div>`;
};
CT.shoots = c => {
  const all = list('shoots').filter(h => h.clientId === c.id).sort((x, y) => y.date.localeCompare(x.date));
  return `<div class="sec"><span></span><button class="btn navy" data-a="new-shoot" data-cl="${c.id}">${ico('plus')}Schedule shoot</button></div><section class="card"><div class="list">${all.map(h => shootRow(h, false)).join('') || '<div class="empty">No shoots yet.</div>'}</div></section>`;
};
CT.billing = c => {
  if (!isAdmin()) return '';
  const tm = S.fin_terms[c.id] || {}, invs = list('fin_invoices').filter(i => i.clientId === c.id).sort((x, y) => (y.issueDate || '').localeCompare(x.issueDate || ''));
  return `<div class="grid g2"><section class="card"><div class="sec"><h3>Contract terms</h3><button class="btn ghost sm" data-a="edit-client" data-id="${c.id}">Edit</button></div>
  ${tm.model === 'retainer' ? `<p><span class="big">${inr(tm.amount)}</span> <span class="mute">a month</span></p><p class="small mute">Bill created on day ${num(tm.billingDay) || 1} of each month, payment due ${num(tm.payDays) || 7} days later.${tm.startMonth ? ' Retainer started ' + fm(tm.startMonth) + '.' : ''}${tm.reviewMonth ? ' Rate review due ' + fm(tm.reviewMonth) + '.' : ''}${num(tm.unitRate) > 0 ? ' Extra videos: ' + inr(tm.unitRate) + ' each (use Extra work bill).' : ''}${num(tm.photoRate) > 0 ? ' Photography: ' + inr(tm.photoRate) + ' per shoot.' : ''}</p><p class="small">${esc(tm.description || '')}</p>` : tm.model === 'flex' ? '<p class="b">Free flow</p><p class="small mute">No fixed rate or count. Tap New bill whenever there is an amount to record, and Record payment when money comes in. Videos are tracked under Deliverables.</p>' : (num(tm.unitRate) > 0 ? `<p><span class="big">${inr(tm.unitRate)}</span> <span class="mute">per video</span></p><p class="small mute">Billed per video. Tap New bill, pick the month, and the videos delivered that month are filled in.</p>` : '<p class="mute">Billed per project. Create a bill for each project below.</p>')}</section>
  <section class="card"><div class="sec"><h3>Bills</h3><span class="row">${tm.model === 'retainer' ? `<button class="btn navy sm" data-a="new-bill" data-kind="retainer" data-cl="${c.id}">${ico('plus')}Retainer bill</button><button class="btn ghost sm" data-a="new-bill" data-kind="project" data-cl="${c.id}">${ico('plus')}Extra work bill</button>` : `<button class="btn navy sm" data-a="new-bill" data-kind="project" data-cl="${c.id}">${ico('plus')}New bill</button>`}</span></div><div class="list">${invs.map(billRow).join('') || '<div class="empty">No bills yet.</div>'}</div></section></div>`;
};

VIEWS.script = r => {
  const s = S.scripts[r.id]; if (!s) return `<div class="card empty">Script not found. <a href="#dashboard">Back</a></div>`;
  const p = scriptProg(s), shoots = list('shoots').filter(h => (h.scriptIds || []).includes(s.id));
  return `<div class="sec"><a href="#c-${s.clientId}-scripts" class="btn ghost sm">${ico('left')}${esc(cName(s.clientId))}</a><button class="btn danger sm" data-a="del-script" data-id="${s.id}">Delete script</button></div>
  <div class="grid g2"><section class="card">
    <div class="fld"><label for="sTitle">Script title</label><input id="sTitle" class="inp" data-c="sfield" data-f="title" data-id="${s.id}" value="${esc(s.title)}"></div>
    <div class="fld"><label for="sBody">Script / concept / voice-over</label><textarea id="sBody" style="min-height:260px" data-c="sfield" data-f="body" data-id="${s.id}" placeholder="Write the idea, the hook, the voice-over, music notes…">${esc(s.body)}</textarea><span class="hint">Saves when you tap outside the box.</span></div>
    <div class="small mute">${shoots.length ? 'Used in: ' + shoots.map(h => `<a href="#shoot-${h.id}">${fdw(h.date)} shoot</a>`).join(', ') : 'Not linked to a shoot yet. Link it when you schedule a shoot.'}</div>
  </section>
  <section class="slate"><div class="row between"><h2>Shot list</h2><span class="b">${p.done}/${p.total}</span></div><div style="margin:10px 0 6px">${bar(p.done, p.total)}</div>
    <div class="shots">${(s.shots || []).map((x, i) => `<div class="shot${x.done ? ' done' : ''}"><label class="tick"><input type="checkbox" data-c="tick" data-id="${s.id}" data-i="${i}"${x.done ? ' checked' : ''} aria-label="Shot ${i + 1} done"><span>${ico('check')}</span></label><input class="shotin" data-c="shottext" data-id="${s.id}" data-i="${i}" value="${esc(x.text)}" aria-label="Shot ${i + 1}"><button class="x" data-a="del-shot" data-id="${s.id}" data-i="${i}" aria-label="Remove shot">✕</button></div>`).join('') || '<p class="mute">No shots yet. Add the first one below.</p>'}</div>
    <form class="addshot" data-id="${s.id}" id="addShot"><input id="newShot" placeholder="Add a shot, e.g. Close-up: product on table" aria-label="New shot"><button class="btn light sm" type="submit">${ico('plus')}Add</button></form>
  </section></div>`;
};

VIEWS.shoot = r => {
  const h = S.shoots[r.id]; if (!h) return `<div class="card empty">Shoot not found. <a href="#shoots">All shoots</a></div>`;
  const p = shootProg(h), scripts = (h.scriptIds || []).map(id => S.scripts[id]).filter(Boolean);
  const linked = list('deliverables').filter(d => d.scriptId && (h.scriptIds || []).includes(d.scriptId));
  return `<div class="sec"><a href="#c-${h.clientId}-shoots" class="btn ghost sm">${ico('left')}${esc(cName(h.clientId))}</a><span class="row"><button class="btn ghost sm" data-a="edit-shoot" data-id="${h.id}">Edit</button></span></div>
  <div class="grid g2"><section class="slate"><span class="small mute">Shoot · ${esc(cName(h.clientId))}</span><h1 style="margin:6px 0">${fdw(h.date)}</h1>
    <p class="b">${h.start ? timeF(h.start) + (h.end ? ' – ' + timeF(h.end) : '') : 'Time not set'}${h.location ? ' · ' + esc(h.location) : ''}</p>
    ${h.crew ? `<p class="small mute">Crew: ${esc(h.crew)}</p>` : ''}${h.notes ? `<p class="small">${esc(h.notes)}</p>` : ''}
    <div class="row" style="margin-top:14px"><a class="btn light sm" href="${esc(shootCal(h))}" target="_blank" rel="noopener">${ico('cal')}Add to Google Calendar</a>${h.status === 'done' ? chip('done', 'Shoot done') : `<button class="btn sm out" data-a="finish-shoot" data-id="${h.id}">Mark shoot done</button>`}</div>
    <p class="small mute" style="margin-top:10px">The calendar button opens Google Calendar on ${esc(CAL_ACCOUNT)} with everything filled in. Press Save there.</p></section>
  <section class="card"><div class="sec"><h2>On set</h2><span class="b">${p.done}/${p.total} shots</span></div>${bar(p.done, p.total)}
    ${scripts.map(s => `<div style="margin-top:16px"><div class="row between"><a class="b" href="#script-${s.id}">${esc(s.title)}</a><span class="small mute">${scriptProg(s).done}/${scriptProg(s).total}</span></div>
      <div class="shots light">${(s.shots || []).map((x, i) => `<div class="shot${x.done ? ' done' : ''}"><label class="tick"><input type="checkbox" data-c="tick" data-id="${s.id}" data-i="${i}"${x.done ? ' checked' : ''} aria-label="${esc(x.text)}"><span>${ico('check')}</span></label><span class="shottxt">${esc(x.text)}</span></div>`).join('') || '<p class="small mute">This script has no shots yet.</p>'}</div></div>`).join('') || '<div class="empty">No scripts linked. Tap Edit to link the scripts you\'re shooting.</div>'}
    ${linked.length ? `<p class="small mute" style="margin-top:14px">When every shot is ticked, the shoot is marked done and these move to Editing: ${linked.map(d => esc(d.title)).join(', ')}.</p>` : ''}</section></div>`;
};

function billRow(i) {
  const st = invStatus(i);
  return `<a class="li clink" href="#bill-${i.id}"><span class="ic ${i.kind === 'retainer' ? 'navy' : i.kind === 'onetime' ? '' : 'dark'}">${ico('bill')}</span><div class="grow"><div class="t">${esc(invWho(i))}</div><div class="small mute">${esc(i.number)} · ${KINDL[i.kind] || ''} · ${fd(i.issueDate)}</div></div><div style="text-align:right"><div class="b num">${inr(i.total)}</div>${chip(st, st === 'partial' ? inr(invBal(i)) + ' left' : STL[st])}</div></a>`;
}

VIEWS.billing = () => {
  const m = money(ui.mMoney), dueR = dueRetainers(), curM = ymOf(new Date());
  const reviews = clientsActive().filter(c => { const tm = S.fin_terms[c.id]; return tm && tm.model === 'retainer' && tm.reviewMonth && tm.reviewMonth <= curM; });
  let invs = list('fin_invoices').sort((x, y) => (y.issueDate || '').localeCompare(x.issueDate || '') || (y.number || '').localeCompare(x.number || ''));
  if (ui.billFilter === 'open') invs = invs.filter(i => invBal(i) > 0); else if (ui.billFilter === 'paid') invs = invs.filter(i => invBal(i) <= 0);
  const f = (k, l) => `<a href="#" data-a="bfilter" data-k="${k}" class="${ui.billFilter === k ? 'cur' : ''}">${l}</a>`;
  return `<div class="sec"><div><h1>Billing</h1><div class="mute">Retainers, projects and one-time customers</div></div><div class="row"><button class="btn navy" data-a="new-bill" data-kind="project">${ico('plus')}Project bill</button><button class="btn ghost" data-a="new-bill" data-kind="onetime">${ico('plus')}One-time bill</button></div></div>
  <section class="card"><div class="sec"><h2>${fm(ui.mMoney)}</h2>${monthNav('mMoney', ui.mMoney)}</div><div class="stats s4">
   <div class="stat"><span class="small mute">Carried over</span><span class="v">${inr(m.carried)}</span></div><div class="stat"><span class="small mute">New this month</span><span class="v">${inr(m.billed + m.unbilled)}</span></div>
   <div class="stat"><span class="small mute">Received</span><span class="v" style="color:var(--ok)">${inr(m.received)}</span></div><div class="stat"><span class="small mute">Balance</span><span class="v" style="color:var(--navy)">${inr(m.balance)}</span></div></div></section>
  ${(() => { const s = bySvc(ui.mMoney), other = OTHER_SVC.reduce((t, k) => t + s[k], 0), tot = SVC.reduce((t, [k]) => t + s[k], 0); return `<section class="card" style="margin-top:16px"><div class="sec"><h2>Billed by service</h2><span class="small mute">${fm(ui.mMoney)}</span></div><table class="itab"><thead><tr><th>Service</th><th class="num">Billed</th></tr></thead><tbody>${SVC.map(([k, l]) => `<tr><td>${l}${OTHER_SVC.includes(k) ? ' <span class="small mute">· other services</span>' : ''}</td><td class="num">${inr(s[k])}</td></tr>`).join('')}<tr><td class="b">Other services (photography, managed, other)</td><td class="num b">${inr(other)}</td></tr><tr><td class="b">Total billed</td><td class="num b">${inr(tot)}</td></tr></tbody></table><p class="small mute">Pick the service on each bill line. Photography, managed services and anything else count as other services, separate from social media and video work.</p></section>`; })()}
  ${reviews.length ? `<section class="card" style="margin-top:16px"><div class="sec"><h2>Rate review due</h2></div><div class="list">${reviews.map(c => `<div class="li"><div class="grow"><div class="t">${esc(c.name)}</div><div class="small mute">Review was due ${fm(S.fin_terms[c.id].reviewMonth)} · now ${inr(S.fin_terms[c.id].amount)} a month</div></div><button class="btn ghost sm" data-a="edit-client" data-id="${c.id}">Update rate</button></div>`).join('')}</div><p class="small mute">After you agree the new rate, update the amount and either clear the review date or set the next one.</p></section>` : ''}
  ${dueR.length ? `<section class="slate" style="margin-top:16px"><div class="row between"><h2>Retainer bills due</h2><button class="btn light sm" data-a="make-all-due">Create all ${dueR.length}</button></div><div class="list" style="margin-top:8px">${dueR.map((d, k) => `<div class="li" style="border-color:rgba(255,255,255,.12)"><div class="grow"><div class="t">${esc(d.client.name)}</div><div class="small mute">${fm(d.period)} · ${inr(d.terms.amount)} · billing date ${fd(d.billDate)}</div></div><button class="btn light sm" data-a="make-due" data-k="${k}">Create bill</button></div>`).join('')}</div></section>` : ''}
  <section class="card" style="margin-top:16px"><nav class="tabs">${f('open', 'Not fully paid')}${f('paid', 'Paid')}${f('all', 'All bills')}</nav><div class="list">${invs.map(billRow).join('') || '<div class="empty">No bills here.</div>'}</div></section>`;
};

VIEWS.bill = r => {
  const i = S.fin_invoices[r.id]; if (!i) return `<div class="card empty">Bill not found. <a href="#billing">Billing</a></div>`;
  const st = invStatus(i), bz = biz();
  return `<div class="sec noprint"><a href="#billing" class="btn ghost sm">${ico('left')}Billing</a><span class="row"><button class="btn ghost sm" data-a="edit-bill" data-id="${i.id}">Edit</button><button class="btn danger sm" data-a="del-bill" data-id="${i.id}">Delete</button></span></div>
  <div class="grid g2"><section class="card billdoc">
    <div class="billtop"><span class="chip" style="background:var(--brand);border-radius:14px;padding:6px 10px"><img src="logo.png" alt="The Kinetic Loom" style="height:56px;display:block"></span><div style="text-align:right"><div class="big" style="font-size:40px">Bill</div><div class="b">${esc(i.number)}</div><div class="small mute">Date ${fdy(i.issueDate)}<br>Due ${fdy(i.dueDate)}</div></div></div>
    <div class="two" style="margin:18px 0"><div><div class="small mute">From</div><div class="b">${esc(bz.name || 'The Kinetic Loom')}</div><div class="small" style="white-space:pre-line">${esc(bz.address || '')}</div>${bz.phone ? `<div class="small">${esc(bz.phone)}</div>` : ''}</div><div><div class="small mute">Bill to</div><div class="b">${esc(invWho(i))}</div>${invPhone(i) ? `<div class="small">${esc(invPhone(i))}</div>` : ''}${i.period ? `<div class="small mute">For ${fm(i.period)}</div>` : ''}</div></div>
    <table class="itab"><thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Rate</th><th class="num">Amount</th></tr></thead><tbody>${(i.items || []).map(x => `<tr><td>${esc(x.desc)}</td><td class="num">${num(x.qty)}</td><td class="num">${inr(x.rate)}</td><td class="num">${inr(num(x.qty) * num(x.rate))}</td></tr>`).join('')}</tbody></table>
    <div class="tot"><div><span>Total</span><b class="num">${inr(i.total)}</b></div><div><span>Paid</span><b class="num">${inr(invPaid(i))}</b></div><div class="bal"><span>Balance due</span><b class="num">${inr(invBal(i))}</b></div></div>
    ${bz.upi ? `<p class="small">Pay by UPI: <b>${esc(bz.upi)}</b></p>` : ''}${i.notes ? `<p class="small" style="white-space:pre-line">${esc(i.notes)}</p>` : ''}${bz.note ? `<p class="small mute">${esc(bz.note)}</p>` : ''}
  </section>
  <div class="grid noprint" style="align-content:start">
    <section class="slate"><div class="row between"><h2>Send</h2>${chip(st, STL[st])}</div><p class="small mute">On a phone, “Send on WhatsApp” opens the share menu with the bill picture attached. Pick WhatsApp, then the client.</p>
      <div class="row" style="margin-top:10px"><button class="btn light" data-a="share-bill" data-id="${i.id}">${ico('wa')}Send on WhatsApp</button><button class="btn sm out" data-a="save-bill" data-id="${i.id}">${ico('down')}Save picture</button><button class="btn sm out" data-a="print">${ico('print')}PDF / print</button></div></section>
    <section class="card"><div class="sec"><h3>Payments</h3><button class="btn navy sm" data-a="add-pay" data-id="${i.id}">${ico('plus')}Record payment</button></div>
      <div class="list">${(i.payments || []).map(p => `<div class="li"><span class="ic">${ico('money')}</span><div class="grow"><div class="t num" style="text-align:left">${inr(p.amount)}</div><div class="small mute">${fdy(p.date)} · ${esc(p.method || '')}${p.note ? ' · ' + esc(p.note) : ''}</div></div><button class="btn ghost sm" data-a="del-pay" data-id="${i.id}" data-p="${esc(p.id)}">Remove</button></div>`).join('') || '<div class="empty">No payments recorded yet.</div>'}</div></section>
  </div></div>`;
};

VIEWS.admin = () => {
  const all = list('clients').sort((a, b) => (a.name || '').localeCompare(b.name || '')), bz = biz();
  const users = list('users').sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  return `<div class="sec"><div><h1>Admin</h1><div class="mute">Clients, contract terms, team and business details</div></div><button class="btn navy" data-a="new-client">${ico('plus')}Add client</button></div>
  <div class="grid g2"><section class="card"><h2>Clients</h2><div class="list" style="margin-top:8px">${all.map(c => { const tm = S.fin_terms[c.id] || {}; return `<div class="li"><span class="sw" style="width:16px;height:16px;background:${esc(c.color || '#001C55')}"></span><div class="grow"><a class="t clink" href="#c-${c.id}">${esc(c.name)}</a><div class="small mute">${tm.model === 'retainer' ? 'Retainer ' + inr(tm.amount) + '/month' : tm.model === 'flex' ? 'Free flow' : num(tm.unitRate) > 0 ? 'Per video ' + inr(tm.unitRate) : 'Per project'} · targets ${num(c.targets && c.targets.videos)} videos, ${num(c.targets && c.targets.posts)} posts${c.active === false ? ' · archived' : ''}</div></div><button class="btn ghost sm" data-a="edit-client" data-id="${c.id}">Edit</button></div>`; }).join('') || '<div class="empty">No clients yet. Tap “Add client”.</div>'}</div></section>
  <div class="grid" style="align-content:start">
  <section class="card"><div class="sec"><h2>Business details</h2><button class="btn ghost sm" data-a="edit-biz">Edit</button></div><p class="b" style="margin:0">${esc(bz.name || 'The Kinetic Loom')}</p><p class="small" style="white-space:pre-line;margin:4px 0">${esc(bz.address || 'Address not added yet')}</p><p class="small mute">Bill numbers start with ${esc(bz.prefix || 'TKL')}. Shown on every bill.</p></section>
  <section class="card"><div class="sec"><h2>Team logins</h2><button class="btn ghost sm" data-a="new-user">${ico('plus')}Add login</button></div><div class="list">${users.map(u => `<div class="li"><span class="ic">${ico('user')}</span><div class="grow"><div class="t">${esc(u.name || 'Unnamed')}${u.id === ME.uid ? ' (you)' : ''}</div><div class="small mute">${esc(u.email || '')} · ${u.role === 'admin' ? 'Partner: sees everything' : 'Team: no money'}</div></div><button class="btn ghost sm" data-a="edit-user" data-id="${u.id}">Edit</button></div>`).join('') || '<div class="empty">No logins listed.</div>'}</div><p class="small mute">To add a person: create their email and password in Firebase first (see the launch guide), ask them to sign in once, then add them here with the code their screen shows.</p></section>
  <section class="card"><h2>Backup</h2><p class="small mute">Download a copy of everything (clients, scripts, shoots, bills) once a month and keep it in Google Drive.</p><button class="btn ghost" data-a="backup">${ico('down')}Download backup</button></section>
  <section class="card"><h2>Import data</h2><p class="small mute">Load a data file (for example the client list Claude prepares for you, or a backup). Items with the same ID are replaced; everything else stays.</p><label class="btn ghost" for="importFile">${ico('down')}Choose data file</label><input type="file" id="importFile" accept=".json,application/json" data-c="import" hidden>${LIVE ? '' : ' <button class="btn danger sm" data-a="reset-demo">Reset sample data</button>'}</section>
  </div></div>`;
};

/* ---------- forms ---------- */
const clientOpts = () => clientsActive().map(c => [c.id, c.name]);
function delForm(d, preset = {}) {
  d = d || {};
  if (!clientsActive().length) { toast(isAdmin() ? 'Add a client first (Admin)' : 'Ask a partner to add a client first'); return; }
  const cl = d.clientId || preset.clientId || (route().v === 'c' ? route().id : '') || clientsActive()[0].id;
  const scripts = list('scripts').filter(s => s.clientId === cl).map(s => [s.id, s.title]);
  form({
    title: d.id ? 'Edit deliverable' : 'New deliverable', fields: [
      { k: 'clientId', label: 'Client', type: 'select', options: clientOpts(), value: cl },
      { k: 'type', label: 'Type', type: 'select', options: DTYPE, value: d.type || 'video', half: true },
      { k: 'status', label: 'Status', type: 'select', options: DSTAT, value: d.status || 'planned', half: true },
      { k: 'title', label: 'Title', value: d.title, req: true, ph: 'e.g. Diwali offer reel' },
      { k: 'dueDate', label: 'Due to client', type: 'date', value: d.dueDate || preset.dueDate || todayS(), half: true },
      { k: 'postDate', label: 'Goes live on Instagram', type: 'date', value: d.postDate || preset.postDate || '', half: true },
      { k: 'scriptId', label: 'Script (optional)', type: 'select', options: [['', 'No script'], ...scripts], value: d.scriptId || '', hint: 'Link the script this video is shot from. When that shoot is done, this moves to Editing.' },
      { k: 'billing', label: 'Billing', type: 'select', options: [['', 'Counts per video'], ['package', 'Part of a package (not counted again)']], value: d.billing || '', hint: 'Package videos are already covered by the package price, so per-video bills skip them.' },
      { k: 'link', label: 'File link (optional)', type: 'url', value: d.link, ph: 'https://drive.google.com/…' },
      { k: 'notes', label: 'Notes', type: 'textarea', value: d.notes }
    ],
    save: v => {
      if (v.link && !safeUrl(v.link)) { $('#fErr').textContent = 'File link must start with https://'; return false; }
      if (v.status === 'delivered' && d.status !== 'delivered') v.deliveredAt = todayS();
      if (v.status !== 'delivered') v.deliveredAt = '';
      if (v.scriptId && (!S.scripts[v.scriptId] || S.scripts[v.scriptId].clientId !== v.clientId)) v.scriptId = '';
      if (d.id) patch('deliverables', d.id, v); else add('deliverables', v);
      toast('Saved');
    },
    onDelete: d.id ? () => confirmBox('Delete this deliverable?', 'Delete', () => { del('deliverables', d.id); toast('Deleted'); }) : null
  });
  $('#f_clientId').addEventListener('change', e => { $('#f_scriptId').innerHTML = [['', 'No script'], ...list('scripts').filter(s => s.clientId === e.target.value).map(s => [s.id, s.title || 'Untitled'])].map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join(''); });
}
function shootForm(h, preset = {}) {
  h = h || {};
  if (!clientsActive().length) { toast(isAdmin() ? 'Add a client first (Admin)' : 'Ask a partner to add a client first'); return; }
  const cl = h.clientId || preset.clientId || (route().v === 'c' ? route().id : '') || clientsActive()[0].id;
  const scripts = list('scripts').filter(s => s.clientId === cl).map(s => [s.id, s.title || 'Untitled']);
  form({
    title: h.id ? 'Edit shoot' : 'Schedule a shoot', fields: [
      { k: 'clientId', label: 'Client', type: 'select', options: clientOpts(), value: cl },
      { k: 'date', label: 'Date', type: 'date', value: h.date || preset.date || todayS(), req: true },
      { k: 'start', label: 'Start time', type: 'time', value: h.start || '09:00', half: true },
      { k: 'end', label: 'End time', type: 'time', value: h.end || '13:00', half: true },
      { k: 'location', label: 'Location', value: h.location, ph: 'Studio, client office…' },
      { k: 'crew', label: 'Crew', value: h.crew, ph: 'Who is coming' },
      { k: 'scriptIds', label: 'Scripts to shoot', type: 'checks', options: scripts, value: h.scriptIds || [], hint: 'Their shot lists appear on the shoot page as checkboxes.' },
      { k: 'notes', label: 'Notes', type: 'textarea', value: h.notes, ph: 'Props, outfits, lenses…' }
    ],
    save: v => {
      v.scriptIds = (v.scriptIds || []).filter(id => S.scripts[id] && S.scripts[id].clientId === v.clientId);
      if (h.id) { patch('shoots', h.id, v); toast('Shoot updated'); }
      else { const id = add('shoots', { ...v, status: 'planned' }); toast('Shoot scheduled'); setTimeout(() => { location.hash = 'shoot-' + id; }, 50); }
    },
    onDelete: h.id ? () => confirmBox('Delete this shoot?', 'Delete', () => { del('shoots', h.id); location.hash = 'shoots'; }) : null
  });
  $('#f_clientId').addEventListener('change', e => { const opts = list('scripts').filter(s => s.clientId === e.target.value); $('#f_scriptIds').innerHTML = opts.length ? opts.map(s => `<label><input type="checkbox" value="${esc(s.id)}">${esc(s.title || 'Untitled')}</label>`).join('') : '<span class="mute small">No scripts for this client yet.</span>'; });
}
function clientForm(c) {
  c = c || {}; const tm = (c.id && S.fin_terms[c.id]) || {};
  form({
    title: c.id ? 'Edit client' : 'New client', fields: [
      { k: 'name', label: 'Client / brand name', value: c.name, req: true, hint: 'Saved in capitals, like FUSE.' },
      { k: 'contact', label: 'Contact person', value: c.contact, half: true },
      { k: 'phone', label: 'WhatsApp number', type: 'tel', value: c.phone, half: true, ph: '98xxxxxxxx' },
      { k: 'instagram', label: 'Instagram handle', value: c.instagram, ph: 'brandname', half: true },
      { k: 'color', label: 'Colour tag', type: 'select', options: COLORS, value: c.color || '#001C55', half: true },
      { k: 'tv', label: 'Videos per month', type: 'number', value: c.targets ? c.targets.videos : '', half: true },
      { k: 'tp', label: 'Posts per month', type: 'number', value: c.targets ? c.targets.posts : '', half: true },
      { k: 'model', label: 'How they pay', type: 'select', options: [['retainer', 'Monthly retainer'], ['project', 'Per project / per video'], ['flex', 'Free flow (no fixed rate)']], value: tm.model || 'retainer' },
      { k: 'amount', label: 'Retainer amount (₹ a month)', type: 'number', value: tm.amount ?? '', half: true },
      { k: 'retainerService', label: 'Retainer counts as', type: 'select', options: SVC, value: tm.retainerService || 'social', half: true },
      { k: 'unitRate', label: 'Rate per video (₹, optional)', type: 'number', value: tm.unitRate ?? '', half: true },
      { k: 'photoRate', label: 'Photography rate (₹ per shoot, optional)', type: 'number', value: tm.photoRate ?? '', half: true },
      { k: 'billingDay', label: 'Bill on day of month (1–28)', type: 'number', value: tm.billingDay ?? 1, half: true },
      { k: 'payDays', label: 'Payment due after (days)', type: 'number', value: tm.payDays ?? 7, half: true },
      { k: 'startMonth', label: 'First month to bill', type: 'select', options: monthOpts(tm.startMonth || ymOf(new Date())), value: tm.startMonth || ymOf(new Date()), half: true },
      { k: 'reviewMonth', label: 'Rate review due (optional)', type: 'select', options: [['', 'No review date'], ...monthOpts(tm.reviewMonth || '')], value: tm.reviewMonth || '', hint: 'From this month, Billing reminds you to revise the rate. Change the amount above any time.' },
      { k: 'description', label: 'Line shown on the retainer bill', value: tm.description || 'Monthly retainer: social media content and management' },
      { k: 'active', label: 'Status', type: 'select', options: [['yes', 'Active'], ['no', 'Archived (hidden from menu)']], value: c.active === false ? 'no' : 'yes' }
    ],
    save: v => {
      const data = { name: v.name.toUpperCase(), contact: v.contact, phone: v.phone, instagram: v.instagram.replace(/^@/, ''), color: v.color, targets: { videos: num(v.tv), posts: num(v.tp) }, active: v.active !== 'no' };
      const terms = { model: v.model, amount: num(v.amount), billingDay: Math.min(28, Math.max(1, num(v.billingDay) || 1)), payDays: Math.max(0, num(v.payDays)), startMonth: v.startMonth || '', reviewMonth: v.reviewMonth || '', unitRate: num(v.unitRate), retainerService: v.retainerService || 'social', photoRate: num(v.photoRate), description: v.description };
      if (v.model === 'retainer' && !terms.amount) { $('#fErr').textContent = 'Enter the monthly retainer amount, or choose “Per project”.'; return false; }
      let id = c.id;
      if (id) patch('clients', id, data); else id = add('clients', data);
      put('fin_terms', id, terms);
      toast('Client saved');
    }
  });
}

function billForm(inv, preset = {}) {
  inv = inv || {};
  const kind = inv.kind || preset.kind || 'project';
  const items = (inv.items && inv.items.length ? inv.items : [{ desc: '', qty: 1, rate: '' }]).map(x => ({ ...x }));
  const opts = clientOpts();
  if (kind !== 'onetime' && !opts.length) { toast('Add a client first (Admin)'); return; }
  const itemRows = () => items.map((x, k) => `<div class="irow"><input class="inp" data-k="${k}" data-f="desc" value="${esc(x.desc)}" placeholder="What it's for" aria-label="Item"><select class="inp" data-k="${k}" data-f="service" aria-label="Service">${SVC.map(([v, l]) => `<option value="${v}"${(x.service || svcDefault(kind)) === v ? ' selected' : ''}>${l}</option>`).join('')}</select><input class="inp" data-k="${k}" data-f="qty" value="${esc(x.qty)}" inputmode="decimal" aria-label="Quantity"><input class="inp" data-k="${k}" data-f="rate" value="${esc(x.rate)}" inputmode="decimal" placeholder="₹" aria-label="Rate"><button class="iconbtn" data-rm="${k}" aria-label="Remove item">✕</button></div>`).join('');
  const total = () => items.reduce((s, x) => s + num(x.qty) * num(x.rate), 0);
  const issue = inv.issueDate || todayS();
  openModal(`<div class="sec"><h2>${inv.id ? 'Edit bill' : KINDL[kind] + ' bill'}</h2><button class="iconbtn" data-a="modal-close" aria-label="Close">✕</button></div>
  ${kind === 'onetime' ? `<div class="two"><div class="fld"><label for="bName">Customer name *</label><input id="bName" value="${esc(inv.customer && inv.customer.name)}"></div><div class="fld"><label for="bPhone">WhatsApp number</label><input id="bPhone" type="tel" inputmode="tel" value="${esc(inv.customer && inv.customer.phone)}"></div></div>`
      : `<div class="fld"><label for="bClient">Client</label><select id="bClient">${opts.map(([v, l]) => `<option value="${esc(v)}"${v === (inv.clientId || preset.clientId) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></div>`}
  ${kind !== 'onetime' ? (() => { const sel = inv.id ? (inv.period || '') : (kind === 'retainer' ? ymOf(new Date()) : ''); const opts = [...(kind === 'project' ? [['', 'Not a monthly bill']] : []), ...monthOpts(sel || ymOf(new Date()))]; return `<div class="fld"><label for="bPeriod">For month</label><select id="bPeriod">${opts.map(([v, l]) => `<option value="${v}"${v === sel ? ' selected' : ''}>${l}</option>`).join('')}</select>${kind === 'project' ? '<span class="hint">For clients billed per video, pick the month: the videos delivered that month are filled in (at least their monthly minimum). Change the number if needed.</span>' : ''}</div>`; })() : ''}
  <div class="two"><div class="fld"><label for="bIssue">Bill date</label><input id="bIssue" type="date" value="${esc(issue)}"></div><div class="fld"><label for="bDue">Payment due</label><input id="bDue" type="date" value="${esc(inv.dueDate || ymd(addDays(pd(issue), 7)))}"></div></div>
  <div class="fld"><label>Items</label><div class="irow head"><span>Description</span><span>Service</span><span>Qty</span><span>Rate ₹</span><span></span></div><div id="bItems">${itemRows()}</div><div class="row"><button class="btn ghost sm" id="bAdd" type="button">${ico('plus')}Add line</button><button class="btn ghost sm" id="bPhoto" type="button" hidden>${ico('plus')}<span></span></button></div></div>
  <div class="row between" style="margin:8px 0 14px"><span class="b">Total</span><span class="big" id="bTot" style="font-size:30px">${inr(total())}</span></div>
  <div class="fld"><label for="bNotes">Note on bill (optional)</label><textarea id="bNotes" style="min-height:70px" placeholder="e.g. 50% advance received">${esc(inv.notes)}</textarea></div>
  <p class="err" id="fErr"></p><div class="row" style="justify-content:flex-end"><button class="btn ghost" data-a="modal-close">Cancel</button><button class="btn navy" id="bSave">${inv.id ? 'Save bill' : 'Create bill'}</button></div>`);
  const box = $('#bItems');
  const redraw = () => { box.innerHTML = itemRows(); $('#bTot').textContent = inr(total()); };
  box.addEventListener('input', e => { const t = e.target; if (t.dataset.k == null) return; items[+t.dataset.k][t.dataset.f] = t.value; $('#bTot').textContent = inr(total()); });
  box.addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (!b) return; items.splice(+b.dataset.rm, 1); if (!items.length) items.push({ desc: '', qty: 1, rate: '' }); redraw(); });
  $('#bAdd').onclick = () => { items.push({ desc: '', qty: 1, rate: '', service: svcDefault(kind) }); redraw(); };
  const photoRate = () => { const el = $('#bClient'); const tm = el && S.fin_terms[el.value]; return tm ? num(tm.photoRate) : 0; };
  const showPhoto = () => { const r = photoRate(), b = $('#bPhoto'); b.hidden = !(r > 0); b.lastElementChild.textContent = `Photography (${inr(r)})`; };
  $('#bPhoto').onclick = () => { const r = photoRate(); if (items.length === 1 && !items[0].desc && !num(items[0].rate)) items.length = 0; items.push({ desc: 'Photography', qty: 1, rate: r, service: 'photo' }); redraw(); };
  if ($('#bClient')) $('#bClient').addEventListener('change', showPhoto); showPhoto();
  $('#bIssue').addEventListener('change', e => { if (!inv.id && e.target.value) $('#bDue').value = ymd(addDays(pd(e.target.value), 7)); });
  if (!inv.id && kind !== 'onetime') {
    const fill = () => {
      const cid = $('#bClient').value, tm = S.fin_terms[cid];
      if (kind === 'retainer' && tm && tm.model === 'retainer' && items.length === 1 && !items[0].desc) { items[0] = { desc: `${tm.description || 'Monthly retainer'} (${fm($('#bPeriod').value || ymOf(new Date()))})`, qty: 1, rate: num(tm.amount), service: tm.retainerService || 'social' }; redraw(); }
      if (kind === 'project' && tm && num(tm.unitRate) > 0 && items.length === 1 && !items[0].desc) {
        if (!$('#bPeriod').value) $('#bPeriod').value = ymOf(new Date());
        const per = $('#bPeriod').value, a0 = per + '-01', b0 = monthEnd(per), c = S.clients[cid] || {};
        const done = list('deliverables').filter(d => d.clientId === cid && d.type === 'video' && d.billing !== 'package' && d.status === 'delivered' && inRange(d.deliveredAt || d.dueDate, a0, b0)).length;
        items[0] = { desc: `${tm.model === 'retainer' ? 'Extra videos' : 'Videos delivered'} (${fm(per)})`, qty: Math.max(done, num(c.targets && c.targets.videos)) || 1, rate: num(tm.unitRate), service: 'video' }; redraw();
      }
    };
    const refill = () => { items.length = 0; items.push({ desc: '', qty: 1, rate: '', service: svcDefault(kind) }); fill(); };
    $('#bClient').addEventListener('change', refill); $('#bPeriod').addEventListener('change', () => { const tm = S.fin_terms[$('#bClient').value]; if (kind === 'retainer' || (tm && num(tm.unitRate) > 0)) refill(); });
    fill();
  }
  $('#bSave').onclick = () => {
    const clean_items = items.map(x => ({ desc: String(x.desc || '').trim(), service: SVCL[x.service] ? x.service : svcDefault(kind), qty: num(x.qty) || 1, rate: num(x.rate) })).filter(x => x.desc || x.rate);
    if (!clean_items.length) { $('#fErr').textContent = 'Add at least one item with an amount.'; return; }
    if (clean_items.some(x => !x.desc)) { $('#fErr').textContent = 'Every line needs a description.'; return; }
    const data = { kind, issueDate: $('#bIssue').value || todayS(), dueDate: $('#bDue').value || $('#bIssue').value || todayS(), items: clean_items, total: clean_items.reduce((s, x) => s + x.qty * x.rate, 0), notes: $('#bNotes').value.trim() };
    if (kind === 'onetime') { const n = $('#bName').value.trim(); if (!n) { $('#fErr').textContent = 'Enter the customer name.'; return; } data.customer = { name: n, phone: $('#bPhone').value.trim() }; data.clientId = ''; }
    else data.clientId = $('#bClient').value;
    data.period = kind === 'retainer' ? ($('#bPeriod').value || ymOf(new Date())) : kind === 'project' ? ($('#bPeriod').value || '') : '';
    if (kind === 'retainer' && list('fin_invoices').some(i => i.id !== inv.id && i.kind === 'retainer' && i.clientId === data.clientId && i.period === data.period)) { $('#fErr').textContent = `There is already a retainer bill for ${cName(data.clientId)} for ${fm(data.period)}.`; return; }
    if (inv.id) { put('fin_invoices', inv.id, { ...inv, ...data, id: undefined }); closeModal(); toast('Bill saved'); }
    else { const id = add('fin_invoices', { ...data, number: nextBillNo(data.issueDate), payments: [] }); closeModal(); toast('Bill created'); setTimeout(() => { location.hash = 'bill-' + id; }, 50); }
  };
}

/* ---------- bill picture (for WhatsApp) ---------- */
const logoImg = new Image(); logoImg.src = 'logo.png';
async function billPicture(i) {
  try { await Promise.all([document.fonts.load('800 200px "League Spartan"'), document.fonts.load('700 26px Manrope'), document.fonts.load('500 26px Manrope'), document.fonts.load('800 20px Manrope')]); } catch { }
  if (!logoImg.complete) await new Promise(r => { logoImg.onload = logoImg.onerror = r; });
  const W = 1080, M = 76, R = W - M, bz = biz(), cv = document.createElement('canvas'); cv.width = W; cv.height = 3600;
  const g = cv.getContext('2d');
  const F = (w, s) => `${w} ${s}px Manrope, Arial, sans-serif`, D = (w, s) => `${w} ${s}px "League Spartan", Manrope, Arial, sans-serif`;
  const INK = '#FFFFFF', SOFT = '#B9B9B9', DIM = '#7A7A7A', LINE = '#2A2A2A';
  const txt = (t, x, y, font, color, align = 'left') => { g.font = font; g.fillStyle = color; g.textAlign = align; g.fillText(String(t ?? ''), x, y); g.textAlign = 'left'; };
  const label = (t, x, y, align = 'left') => { g.save(); g.font = F(800, 17); g.fillStyle = DIM; g.textAlign = align; if ('letterSpacing' in g) g.letterSpacing = '2px'; g.fillText(t.toUpperCase(), x, y); g.restore(); };
  const wrap = (text, x, y, maxW, lh, font, color) => { g.font = font; g.fillStyle = color; const out = []; String(text || '').split('\n').forEach(p => { let line = ''; p.split(' ').forEach(w => { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }); out.push(line); }); out.forEach((l, k) => g.fillText(l, x, y + k * lh)); return y + out.length * lh; };
  // ground
  g.fillStyle = '#050505'; g.fillRect(0, 0, W, cv.height);
  // hero: giant gradient TKL, cropped at the top and melting into black
  g.save();
  const grad = g.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, '#0B1E5B'); grad.addColorStop(0.3, '#2F5BD3'); grad.addColorStop(0.58, '#7FA2FF'); grad.addColorStop(0.8, '#FFEFD3'); grad.addColorStop(1, '#F3B57A');
  g.textAlign = 'center'; g.fillStyle = grad;
  if ('letterSpacing' in g) g.letterSpacing = '-14px';
  g.font = D(800, 500); { const fit = 500 * (W - 70) / Math.max(1, g.measureText('TKL').width); g.font = D(800, Math.min(640, fit)); }
  g.shadowColor = 'rgba(80,120,255,.55)'; g.shadowBlur = 90;
  g.fillText('TKL', W / 2 + 10, 380);
  g.shadowBlur = 0; g.fillText('TKL', W / 2 + 10, 380);
  g.restore();
  const fade = g.createLinearGradient(0, 150, 0, 440); fade.addColorStop(0, 'rgba(5,5,5,0)'); fade.addColorStop(0.5, 'rgba(5,5,5,.6)'); fade.addColorStop(1, 'rgba(5,5,5,1)');
  g.fillStyle = fade; g.fillRect(0, 150, W, 300);
  const sheen = g.createLinearGradient(0, 0, 0, 120); sheen.addColorStop(0, 'rgba(5,5,5,.65)'); sheen.addColorStop(1, 'rgba(5,5,5,0)'); g.fillStyle = sheen; g.fillRect(0, 0, W, 120);
  // logo chip + number
  let y = 480;
  if (logoImg.naturalWidth) { const h = 58, w = logoImg.naturalWidth * h / logoImg.naturalHeight; g.fillStyle = '#FFEFD3'; g.beginPath(); g.roundRect ? g.roundRect(M, y - 6, w + 28, h + 16, 16) : g.rect(M, y - 6, w + 28, h + 16); g.fill(); g.drawImage(logoImg, M + 14, y + 2, w, h); }
  txt(i.number || '', R, y + 40, F(800, 24), INK, 'right');
  y += 190;
  txt('INVOICE', M - 6, y, D(800, 136), INK);
  y += 92;
  // from / bill to / dates
  const c2 = 450;
  label('From', M, y); label('Bill to', c2, y); label('Issued', R, y, 'right');
  y += 36;
  let yl = wrap(bz.name || 'The Kinetic Loom', M, y, 330, 32, F(800, 25), INK);
  if (bz.address) yl = wrap(bz.address, M, yl, 330, 29, F(500, 20), SOFT);
  if (bz.phone) yl = wrap(bz.phone, M, yl, 330, 29, F(500, 20), SOFT);
  let yr = wrap(invWho(i), c2, y, 300, 32, F(800, 25), INK);
  if (invPhone(i)) yr = wrap(invPhone(i), c2, yr, 300, 29, F(500, 20), SOFT);
  if (i.period) yr = wrap('For ' + fm(i.period), c2, yr, 300, 29, F(500, 20), SOFT);
  txt(fdy(i.issueDate), R, y, F(600, 22), INK, 'right');
  label('Due', R, y + 46, 'right'); txt(fdy(i.dueDate), R, y + 80, F(600, 22), INK, 'right');
  y = Math.max(yl, yr, y + 90) + 70;
  // items
  const cQ = 690, cR = 840;
  label('Description', M, y); label('Qty', cQ, y, 'right'); label('Rate', cR, y, 'right'); label('Amount', R, y, 'right');
  y += 22; g.fillStyle = '#5A5A5A'; g.fillRect(M, y, R - M, 2); y += 2;
  for (const x of i.items || []) {
    const top = y + 50;
    const end = wrap(x.desc, M, top, cQ - M - 70, 32, F(600, 24), INK);
    txt(String(num(x.qty)), cQ, top, F(500, 22), SOFT, 'right'); txt(inr(x.rate), cR, top, F(500, 22), SOFT, 'right'); txt(inr(num(x.qty) * num(x.rate)), R, top, F(800, 23), INK, 'right');
    y = end + 22; g.fillStyle = LINE; g.fillRect(M, y, R - M, 2); y += 2;
  }
  // totals
  y += 56; const tL = 640;
  const row = (l, v, strong) => { txt(l, tL, y, F(strong ? 800 : 500, strong ? 25 : 22), strong ? INK : SOFT); txt(v, R, y, F(strong ? 800 : 600, strong ? 25 : 22), strong ? INK : SOFT, 'right'); y += strong ? 54 : 42; };
  row('Total', inr(i.total)); row('Paid', inr(invPaid(i)));
  g.fillStyle = '#3A3A3A'; g.fillRect(tL, y - 24, R - tL, 2); y += 18;
  row('Balance due', inr(invBal(i)), true);
  // payment + notes
  y += 70;
  if (bz.upi) { label('Payment details', M, y); y += 36; y = wrap('UPI: ' + bz.upi, M, y, R - M, 30, F(500, 21), SOFT) + 34; }
  if (i.notes) { label('Notes', M, y); y += 36; y = wrap(i.notes, M, y, R - M, 30, F(500, 21), SOFT) + 34; }
  label('Thank you', M, y); y += 36; y = wrap(bz.note || 'Thank you for working with us.', M, y, R - M, 30, F(500, 21), SOFT);
  y += 90;
  txt('THE KINETIC LOOM', W / 2, y, D(800, 30), '#3C3C3C', 'center');
  y += 60;
  const out = document.createElement('canvas'); out.width = W; out.height = y; out.getContext('2d').drawImage(cv, 0, 0);
  return new Promise(r => out.toBlob(b => r(b), 'image/png'));
}
function billMessage(i) {
  const bz = biz();
  return `Hi ${invWho(i)}, here is your bill ${i.number}${i.period ? ' for ' + fm(i.period) : ''} from ${bz.name || 'The Kinetic Loom'}.\nAmount due: ${inr(invBal(i))} by ${fdy(i.dueDate)}.\nThank you!`;
}
function downloadBlob(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
async function shareBill(i) {
  const blob = await billPicture(i); const name = `Bill-${i.number}.png`; const msg = billMessage(i);
  const file = new File([blob], name, { type: 'image/png' });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text: msg }); return; } }
  catch (e) { if (e && e.name === 'AbortError') return; }
  // Computer: save the picture, then open the client's WhatsApp chat with the message typed in.
  downloadBlob(blob, name);
  const n = waNumber(invPhone(i));
  const url = (n ? `https://wa.me/${n}` : 'https://wa.me/') + '?text=' + encodeURIComponent(msg);
  openModal(`<h2>Almost done</h2><p>The bill picture <b>${esc(name)}</b> was saved to your Downloads.</p><ol><li>Tap the button below. WhatsApp opens${n ? ' on ' + esc(invWho(i)) + '’s chat' : ''} with the message typed.</li><li>Attach the saved picture (📎 → Photos &amp; videos), then press send.</li></ol>${n ? '' : '<p class="small mute">No WhatsApp number is saved for this customer, so you\'ll pick the chat yourself.</p>'}<div class="row" style="justify-content:flex-end"><button class="btn ghost" data-a="modal-close">Close</button><a class="btn navy" href="${esc(url)}" target="_blank" rel="noopener">${ico('wa')}Open WhatsApp</a></div>`);
}

/* ---------- actions ---------- */
const ACT = {
  drawer: () => { $('#drawer').classList.add('on'); $('#scrim').classList.add('on'); },
  'close-drawer': () => { $('#drawer').classList.remove('on'); $('#scrim').classList.remove('on'); },
  'modal-close': closeModal,
  theme: () => { const order = ['auto', 'light', 'dark'], cur = lsGet('tkl-theme') || 'auto'; const t = applyTheme(order[(order.indexOf(cur) + 1) % 3]); toast('Theme: ' + THEME_L[t]); },
  'set-theme': t => { applyTheme(t.dataset.t); ACT.account(); },
  account: () => openModal(`<h2>${esc(ME.name || 'Account')}</h2><p class="mute">${esc(ME.email || '')}<br>${isAdmin() ? 'Partner login: sees everything, including money.' : 'Team login: scheduling, scripts and deliveries.'}</p><p class="small mute">${LIVE ? 'Connected. Changes sync to every device you sign in on, and work offline too.' : 'Demo mode: data is saved on this device only.'}</p><div class="fld"><label>Appearance</label><div class="row">${['auto', 'light', 'dark'].map(k => `<button class="btn sm ${(lsGet('tkl-theme') || 'auto') === k ? 'navy' : 'ghost'}" data-a="set-theme" data-t="${k}">${ico(k === 'dark' ? 'moon' : k === 'light' ? 'sun' : 'auto')}${k === 'auto' ? 'Auto' : k === 'light' ? 'Light' : 'Dark'}</button>`).join('')}</div><span class="hint">Auto switches with your phone or laptop's light/dark setting.</span></div><div class="row" style="justify-content:flex-end"><button class="btn ghost" data-a="modal-close">Close</button><button class="btn danger" data-a="signout">Sign out</button></div>`),
  signout: () => { closeModal(); ACT['close-drawer'](); B.signOut(); },
  wnav: t => { const d = +t.dataset.d; ui.wOff = d === 0 ? 0 : ui.wOff + d; ui.day = null; render(); },
  pickday: t => { ui.day = t.dataset.d && ui.day !== t.dataset.d ? t.dataset.d : null; render(); },
  mnav: t => { ui[t.dataset.k] = addMonths(ui[t.dataset.k], +t.dataset.d); render(); },
  'new-del': t => delForm(null, { clientId: t.dataset.cl }),
  'edit-del': t => delForm(S.deliverables[t.dataset.id]),
  'new-shoot': t => shootForm(null, { clientId: t.dataset.cl }),
  'edit-shoot': t => shootForm(S.shoots[t.dataset.id]),
  'finish-shoot': t => { const h = S.shoots[t.dataset.id]; patch('shoots', h.id, { status: 'done', completedAt: todayS() }); let n = 0; for (const d of list('deliverables')) if (d.scriptId && (h.scriptIds || []).includes(d.scriptId) && (d.status === 'planned' || d.status === 'shooting')) { patch('deliverables', d.id, { status: 'editing' }); n++; } toast('Shoot marked done' + (n ? ` — ${n} moved to Editing` : '')); },
  'new-script': t => { const id = add('scripts', { clientId: t.dataset.cl, title: 'New script', body: '', shots: [] }); location.hash = 'script-' + id; },
  'del-script': t => confirmBox('Delete this script and its shot list?', 'Delete', () => { const s = S.scripts[t.dataset.id]; del('scripts', s.id); list('shoots').forEach(h => { if ((h.scriptIds || []).includes(s.id)) patch('shoots', h.id, { scriptIds: h.scriptIds.filter(x => x !== s.id) }); }); location.hash = `c-${s.clientId}-scripts`; }),
  'del-shot': t => { const s = S.scripts[t.dataset.id], shots = [...(s.shots || [])]; shots.splice(+t.dataset.i, 1); patch('scripts', s.id, { shots }); },
  calday: t => {
    const d = t.dataset.d, cl = t.dataset.cl;
    const dels = list('deliverables').filter(x => x.postDate === d && (!cl || x.clientId === cl)), sh = list('shoots').filter(h => h.date === d && (!cl || h.clientId === cl));
    openModal(`<div class="sec"><h2>${fdw(d)}</h2><button class="iconbtn" data-a="modal-close" aria-label="Close">✕</button></div><div class="list">${sh.map(h => shootRow(h, !cl)).join('')}${dels.map(x => delRow(x, !cl)).join('')}</div>${!sh.length && !dels.length ? '<div class="empty">Nothing on this day.</div>' : ''}<div class="row" style="margin-top:14px"><button class="btn navy" data-a="cal-add-del" data-d="${d}" data-cl="${esc(cl)}">${ico('plus')}Post on this day</button><button class="btn ghost" data-a="cal-add-shoot" data-d="${d}" data-cl="${esc(cl)}">${ico('cam')}Shoot on this day</button></div>`);
  },
  'cal-add-del': t => { closeModal(); delForm(null, { clientId: t.dataset.cl, postDate: t.dataset.d, dueDate: ymd(addDays(pd(t.dataset.d), -1)) }); },
  'cal-add-shoot': t => { closeModal(); shootForm(null, { clientId: t.dataset.cl, date: t.dataset.d }); },
  'new-client': () => clientForm(null),
  'edit-client': t => clientForm(S.clients[t.dataset.id]),
  'edit-biz': () => { const b = biz(); form({ title: 'Business details', fields: [{ k: 'name', label: 'Business name', value: b.name || 'The Kinetic Loom', req: true }, { k: 'address', label: 'Address', type: 'textarea', value: b.address }, { k: 'phone', label: 'Phone (optional)', type: 'tel', value: b.phone }, { k: 'upi', label: 'UPI ID (optional, printed on bills)', value: b.upi, hint: 'Leave empty if you send your UPI QR separately on WhatsApp.' }, { k: 'prefix', label: 'Bill number starts with', value: b.prefix || 'TKL', hint: 'Bills are numbered like TKL-2026-001.' }, { k: 'note', label: 'Thank-you line at the bottom of bills', value: b.note }], save: v => { put('fin_settings', 'business', v); toast('Saved'); } }); },
  'new-user': () => form({ title: 'Add a login', fields: [{ k: 'uid', label: 'Login code (shown on their screen after first sign-in)', req: true }, { k: 'name', label: 'Name', req: true }, { k: 'email', label: 'Email', type: 'email' }, { k: 'role', label: 'Access', type: 'select', options: [['team', 'Team: scheduling, scripts, deliveries (no money)'], ['admin', 'Partner: everything including money']], value: 'team' }], save: v => { if (!/^[A-Za-z0-9]{10,}$/.test(v.uid)) { $('#fErr').textContent = 'That code doesn\'t look right. Copy it exactly from their screen.'; return false; } put('users', v.uid, { name: v.name, email: v.email, role: v.role }); toast('Login added'); } }),
  'edit-user': t => { const u = S.users[t.dataset.id]; form({ title: 'Edit login', fields: [{ k: 'name', label: 'Name', value: u.name, req: true }, { k: 'email', label: 'Email', type: 'email', value: u.email }, { k: 'role', label: 'Access', type: 'select', options: [['team', 'Team: no money'], ['admin', 'Partner: everything']], value: u.role }], save: v => { if (u.id === ME.uid && v.role !== 'admin') { $('#fErr').textContent = 'You can\'t remove your own partner access.'; return false; } put('users', u.id, v); toast('Saved'); }, onDelete: u.id === ME.uid ? null : () => confirmBox(`Remove ${u.name || 'this person'}'s access?`, 'Remove', () => del('users', u.id)) }); },
  'new-bill': t => billForm(null, { kind: t.dataset.kind, clientId: t.dataset.cl }),
  'edit-bill': t => billForm(S.fin_invoices[t.dataset.id]),
  'del-bill': t => confirmBox('Delete this bill?', 'Delete', () => { del('fin_invoices', t.dataset.id); location.hash = 'billing'; }),
  'make-due': t => { const d = dueRetainers()[+t.dataset.k]; if (d) { const id = makeRetainerBill(d); toast('Bill created'); setTimeout(() => { location.hash = 'bill-' + id; }, 50); } },
  'make-all-due': () => { const ds = dueRetainers(); ds.forEach(d => makeRetainerBill(d)); toast(`${ds.length} bill${ds.length > 1 ? 's' : ''} created. Open each one to send it.`); ui.billFilter = 'open'; render(); },
  bfilter: t => { ui.billFilter = t.dataset.k; render(); },
  'add-pay': t => { const i = S.fin_invoices[t.dataset.id]; form({ title: 'Record payment', fields: [{ k: 'amount', label: 'Amount received (₹)', type: 'number', value: invBal(i) || '', req: true }, { k: 'date', label: 'Date received', type: 'date', value: todayS(), req: true }, { k: 'method', label: 'Paid by', type: 'select', options: [['UPI', 'UPI'], ['Cash', 'Cash'], ['Bank transfer', 'Bank transfer'], ['Cheque', 'Cheque'], ['Other', 'Other']], value: 'UPI' }, { k: 'note', label: 'Note (optional)', value: '' }], save: v => { if (!(v.amount > 0)) { $('#fErr').textContent = 'Enter an amount above zero.'; return false; } patch('fin_invoices', i.id, { payments: [...(i.payments || []), { id: newId(), ...v }] }); toast('Payment recorded'); } }); },
  'del-pay': t => confirmBox('Remove this payment?', 'Remove', () => { const i = S.fin_invoices[t.dataset.id]; patch('fin_invoices', i.id, { payments: (i.payments || []).filter(p => p.id !== t.dataset.p) }); }),
  'share-bill': t => shareBill(S.fin_invoices[t.dataset.id]).catch(e => { console.error(e); toast('Could not make the bill picture'); }),
  'save-bill': async t => { const i = S.fin_invoices[t.dataset.id]; downloadBlob(await billPicture(i), `Bill-${i.number}.png`); toast('Bill picture saved'); },
  print: () => window.print(),
  backup: () => { const data = { exportedAt: new Date().toISOString() }; for (const k of Object.keys(S)) data[k] = S[k]; downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), `kinetic-loom-backup-${todayS()}.json`); toast('Backup downloaded'); },
  'reset-demo': () => confirmBox('Reset all sample data?', 'Reset', () => { B.resetDemo(); toast('Sample data restored'); })
};

document.addEventListener('click', e => {
  const t = e.target.closest('[data-a]'); if (!t) return;
  const a = t.dataset.a; if (!ACT[a]) return;
  e.preventDefault(); if (a !== 'drawer' && a !== 'close-drawer') ACT['close-drawer']();
  ACT[a](t, e);
});
document.addEventListener('change', e => {
  const t = e.target, c = t.dataset && t.dataset.c; if (!c) return;
  if (c === 'dstatus') { const d = S.deliverables[t.dataset.id]; patch('deliverables', d.id, { status: t.value, deliveredAt: t.value === 'delivered' ? (d.deliveredAt || todayS()) : '' }); toast(DSTATL[t.value]); }
  if (c === 'tick') { const s = S.scripts[t.dataset.id], shots = (s.shots || []).map(x => ({ ...x })); shots[+t.dataset.i].done = t.checked; patch('scripts', s.id, { shots });
    if (t.checked) afterTick(s.id); else list('shoots').forEach(h => { if (h.status === 'done' && (h.scriptIds || []).includes(s.id)) patch('shoots', h.id, { status: 'planned' }); }); }
  if (c === 'sfield') { const s = S.scripts[t.dataset.id]; if (s && s[t.dataset.f] !== t.value) patch('scripts', s.id, { [t.dataset.f]: t.value }); }
  if (c === 'shottext') { const s = S.scripts[t.dataset.id], shots = (s.shots || []).map(x => ({ ...x })); if (shots[+t.dataset.i] && shots[+t.dataset.i].text !== t.value) { shots[+t.dataset.i].text = t.value; patch('scripts', s.id, { shots }); } }
});
const IMPORTABLE = ['clients', 'deliverables', 'scripts', 'shoots', 'fin_invoices', 'fin_terms', 'fin_settings'];
function importData(text) {
  let d; try { d = JSON.parse(text); } catch { toast('That file is not a valid data file'); return; }
  if (!d || typeof d !== 'object') { toast('That file is not a valid data file'); return; }
  const plan = []; let bad = 0;
  for (const col of IMPORTABLE) {
    const docs = d[col]; if (!docs || typeof docs !== 'object' || Array.isArray(docs)) continue;
    for (const [id, v] of Object.entries(docs)) {
      if (!/^[A-Za-z0-9_-]{1,100}$/.test(id) || !v || typeof v !== 'object' || Array.isArray(v)) { bad++; continue; }
      const body = { ...v }; delete body.id; plan.push([col, id, body]);
    }
  }
  if (!plan.length) { toast('Nothing to import in that file'); return; }
  const count = c => plan.filter(p => p[0] === c).length;
  const exist = plan.filter(([c, id]) => S[c] && S[c][id]).length;
  const names = { clients: 'clients', deliverables: 'deliverables', scripts: 'scripts', shoots: 'shoots', fin_invoices: 'bills', fin_terms: 'contracts', fin_settings: 'business settings' };
  openModal(`<h2>Import this file?</h2><ul>${IMPORTABLE.filter(count).map(c => `<li>${count(c)} ${count(c) === 1 ? names[c].replace(/s$/, '') : names[c]}</li>`).join('')}</ul>${exist ? `<p class="small" style="color:var(--warn)">${exist} of these already exist and will be replaced with the file's version.</p>` : ''}${bad ? `<p class="small mute">${bad} unreadable entries will be skipped.</p>` : ''}<div class="row" style="justify-content:flex-end"><button class="btn ghost" data-a="modal-close">Cancel</button><button class="btn navy" id="impGo">Import</button></div>`);
  $('#impGo').onclick = () => { closeModal(); for (const [c, id, body] of plan) put(c, id, body); toast(`Imported ${plan.length} items`); };
}
document.addEventListener('change', e => {
  const t = e.target; if (!t || t.dataset.c !== 'import' || !t.files || !t.files[0]) return;
  if (!isAdmin()) { toast('Only partners can import'); return; }
  const f = t.files[0]; t.value = '';
  if (f.size > 5e6) { toast('That file is too big'); return; }
  f.text().then(importData).catch(() => toast('Could not read that file'));
});
document.addEventListener('submit', e => {
  const f = e.target; if (f.id !== 'addShot') return; e.preventDefault();
  const inp = $('#newShot'), txt = inp.value.trim(); if (!txt) return;
  const s = S.scripts[f.dataset.id]; const shots = [...(s.shots || []), { id: newId(), text: txt, done: false }];
  patch('scripts', s.id, { shots });
  // A new shot means the shoot isn't finished any more
  list('shoots').forEach(h => { if (h.status === 'done' && (h.scriptIds || []).includes(s.id)) patch('shoots', h.id, { status: 'planned' }); });
  inp.blur(); cancelAnimationFrame(raf); render(); const n = $('#newShot'); if (n) n.focus();
});
document.addEventListener('focusout', () => setTimeout(() => { if (pending && !holding()) render(); }, 0));
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); ACT['close-drawer'](); } });
window.addEventListener('hashchange', () => { ACT['close-drawer'](); closeModal(); ui.day = null; pending = false; if (document.activeElement && $('#main').contains(document.activeElement)) document.activeElement.blur(); render(); window.scrollTo(0, 0); });
const net = () => { const n = $('#net'), on = navigator.onLine; n.classList.toggle('off', !on); n.lastElementChild.textContent = on ? (LIVE ? 'Synced' : 'Demo') : 'Offline'; n.title = on ? '' : 'No internet: changes are saved on this device and sync later'; };
window.addEventListener('online', net); window.addEventListener('offline', net);

/* ---------- login & start ---------- */
function showLogin(msg = '') {
  ME = null; unsubs.splice(0).forEach(u => { try { u(); } catch { } });
  for (const k of Object.keys(S)) S[k] = {};
  $('#top').hidden = true; $('#bnav').hidden = true; $('#main').hidden = true; $('#demoNote').hidden = true;
  const L = $('#login'); L.hidden = false;
  L.innerHTML = `<div class="box"><div class="logo"><img src="logo.png" alt="The Kinetic Loom"></div><div><h1>Studio</h1><p class="mute" style="margin:4px 0 0">Deliveries, shoots, scripts${LIVE ? ' and billing' : ''} in one place.</p></div>
  ${LIVE ? `<form id="loginF" class="card" style="display:grid;gap:4px"><div class="fld"><label for="lE">Email</label><input id="lE" type="email" autocomplete="username" required></div><div class="fld"><label for="lP">Password</label><input id="lP" type="password" autocomplete="current-password" required></div><p class="err" id="lErr">${esc(msg)}</p><button class="btn navy" type="submit">Sign in</button><button class="btn ghost sm" type="button" id="lReset" style="margin-top:6px">Forgot password?</button></form>`
      : `<div class="card" style="display:grid;gap:10px"><p class="small mute" style="margin:0">Demo mode with sample clients. Try both logins to see the difference.</p><button class="btn navy" data-demo="admin">Enter as a partner (sees money)</button><button class="btn ghost" data-demo="team">Enter as team member (no money)</button><p class="err">${esc(msg)}</p></div>`}</div>`;
  if (LIVE) {
    $('#loginF').onsubmit = async e => { e.preventDefault(); $('#lErr').textContent = 'Signing in…'; try { await B.signIn($('#lE').value.trim(), $('#lP').value); } catch (er) { $('#lErr').textContent = /network/.test(er.code || '') ? 'No internet. The first sign-in on a device needs internet.' : 'Wrong email or password.'; } };
    $('#lReset').onclick = async () => { const e = $('#lE').value.trim(); if (!e) { $('#lErr').textContent = 'Type your email first, then tap “Forgot password?”.'; return; } try { await B.reset(e); $('#lErr').textContent = 'Password reset email sent. Check your inbox.'; } catch { $('#lErr').textContent = 'Could not send the reset email. Check the address.'; } };
  } else L.querySelectorAll('[data-demo]').forEach(b => b.onclick = () => B.signIn(b.dataset.demo));
}
function showNoAccess(u) {
  $('#login').hidden = false; $('#top').hidden = true; $('#main').hidden = true;
  $('#login').innerHTML = `<div class="box"><div class="logo"><img src="logo.png" alt="The Kinetic Loom"></div><div class="card"><h2>Almost there</h2><p>Your sign-in works, but a partner still needs to give you access.</p><p class="small mute">Send this code to a partner. They add it in Admin → Team logins:</p><p class="b" style="font-size:18px;word-break:break-all;background:var(--paper2);padding:10px 12px;border-radius:12px">${esc(u.uid)}</p><div class="row"><button class="btn navy" id="cpy">Copy code</button><button class="btn ghost" id="retry">I've been added</button><button class="btn ghost" id="so">Sign out</button></div></div></div>`;
  $('#cpy').onclick = async () => { try { await navigator.clipboard.writeText(u.uid); toast('Copied'); } catch { toast('Select the code and copy it'); } };
  $('#retry').onclick = () => location.reload();
  $('#so').onclick = () => B.signOut();
}
async function startApp(u) {
  const me = await B.getMe(u);
  if (!me || (me.role !== 'admin' && me.role !== 'team')) { showNoAccess(u); return; }
  unsubs.splice(0).forEach(f => { try { f(); } catch { } });
  ME = { ...me, uid: u.uid, email: me.email || u.email };
  $('#login').hidden = true; $('#top').hidden = false; $('#bnav').hidden = false; $('#main').hidden = false; $('#demoNote').hidden = LIVE;
  $('#meBtn').textContent = (ME.name || ME.email || 'K').trim().charAt(0).toUpperCase();
  net();
  const cols = isAdmin() ? [...BASE_COLS, ...FIN_COLS] : BASE_COLS;
  let first = true; const timer = setTimeout(() => { if (first) toast(navigator.onLine ? 'Still loading — slow connection' : 'Offline — showing what is saved on this device'); }, 10000);
  for (const c of cols) unsubs.push(B.listen(c, o => { S[c] = o; if (first) { first = false; clearTimeout(timer); } schedule(); }));
  render();
}

(async function boot() {
  try {
    if ('serviceWorker' in navigator && LIVE && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
    B = LIVE ? await liveBackend() : demoBackend();
  } catch (e) {
    console.error(e);
    $('#login').hidden = false; $('#login').innerHTML = `<div class="box card"><h2>Can't start</h2><p>The app couldn't load. If this is the first time on this device, connect to the internet and refresh.</p><button class="btn navy" onclick="location.reload()">Try again</button></div>`; return;
  }
  B.onAuth(u => { if (u) startApp(u).catch(e => { console.error(e); showLogin('Something went wrong. Try again.'); }); else showLogin(); });
})();
