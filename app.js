// The Kinetic Loom — studio app. Plain JavaScript, no build step.
import * as CFG from './config.js';
// Business logic lives in ./core (pure functions, no screens), so the look can be redone without touching the maths.
import * as Dt from './core/dates.js';
import * as Bl from './core/billing.js';
import * as Ac from './core/accounting.js';
import * as Dv from './core/deliverables.js';
import * as Pm from './core/permissions.js';

const LIVE = !!(CFG.firebaseConfig && CFG.firebaseConfig.apiKey);
const CAL_ACCOUNT = CFG.calendarAccount || 'kineticloom@gmail.com';
const TZ = CFG.timeZone || 'Asia/Kolkata';

/* ---------- small helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const ord = n => n + ((n % 100 >= 11 && n % 100 <= 13) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'));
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
const inr = Bl.inr;
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const clean = o => JSON.parse(JSON.stringify(o));
const inRange = (s, a, b) => !!s && s >= a && s <= b;
const timeF = t => { if (!t) return ''; const [h, m] = t.split(':').map(Number); const ap = h >= 12 ? 'pm' : 'am'; return `${(h % 12) || 12}${m ? ':' + pad(m) : ''}${ap}`; };
const safeUrl = u => /^https:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '';
const lsGet = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };

/* ---------- icons ---------- */
const P = {
  late: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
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
  clip: '<path d="M8 4h8M9 4v3h6V4M6 6h12v15H6z"/><path d="M9 12l2 2 4-4"/>',
  meet: '<circle cx="9" cy="8" r="3.2"/><circle cx="17" cy="9.5" r="2.5"/><path d="M3 19c.8-3.4 3.2-5 6-5s5.2 1.6 6 5M15 14.6c2.6-.4 4.8 1 5.6 4.4"/>'
};
const ico = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;

/* ---------- constants ---------- */
const DSTAT = Dv.STATUSES.map(([k, l]) => [k, k === 'delivered' ? 'Delivered' : l]);
const DSTATL = Object.fromEntries(DSTAT);
const DTYPE = Dv.TYPES;
const DTYPEL = Object.fromEntries(DTYPE);
const COLORS = [['#001C55', 'Navy'], ['#2F5BD3', 'Blue'], ['#0B0B0C', 'Black'], ['#8A6A3A', 'Bronze'], ['#5B7FA3', 'Steel'], ['#B4472B', 'Rust'], ['#3E7B5B', 'Green'], ['#7B4BA8', 'Plum']];
const SVC = Bl.SERVICES, SVCL = Bl.SERVICE_L;
const MEDIA = Bl.MEDIA_SERVICES;
const BASE_COLS = ['clients', 'deliverables', 'scripts', 'shoots', 'meetings', 'users'];
const FIN_COLS = ['fin_invoices', 'fin_terms', 'fin_settings', 'fin_expenses', 'fin_scope'];

/* ---------- state ---------- */
const S = { clients: {}, deliverables: {}, scripts: {}, shoots: {}, meetings: {}, users: {}, fin_invoices: {}, fin_terms: {}, fin_settings: {}, fin_expenses: {}, fin_scope: {} };
let ME = null; let B = null; const unsubs = [];
const isAdmin = () => Pm.can(ME, 'money');
const canEditAll = () => Pm.can(ME, 'edit_deliverable_full');
const list = n => Object.values(S[n] || {});
const clientsActive = () => list('clients').filter(c => c.active !== false).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
const cName = id => (S.clients[id] && S.clients[id].name) || 'Unknown client';
const cColor = id => (S.clients[id] && S.clients[id].color) || '#001C55';
const biz = () => S.fin_settings.business || {};
const ui = { wOff: 0, day: null, mMoney: ymOf(new Date()), mClient: ymOf(new Date()), mCal: ymOf(new Date()), billFilter: 'open', cyc: {}, acc: 'month', accM: ymOf(new Date()) };

/* ---------- write helpers (never wait on the network: works offline) ---------- */
const fail = e => { console.error(e); toast(e && e.code === 'permission-denied' ? 'Not allowed for your login' : 'Could not save — check connection'); };
function local(col, id, v) { const o = { ...S[col] }; if (v === null) delete o[id]; else o[id] = { ...clean(v), id }; S[col] = o; schedule(); }
function add(col, data) { const id = newId(), d = { ...data, createdAt: Date.now() }; local(col, id, d); Promise.resolve(B.set(col, id, d)).catch(fail); return id; }
function put(col, id, data) { local(col, id, data); Promise.resolve(B.set(col, id, data)).catch(fail); }
function patch(col, id, data) { local(col, id, deepMerge(S[col][id], clean(data))); Promise.resolve(B.update(col, id, data)).catch(fail); }
function del(col, id) { local(col, id, null); Promise.resolve(B.remove(col, id)).catch(fail); }
const stamp = () => ({ updatedAt: new Date().toISOString(), updatedBy: (ME && (ME.name || ME.email)) || '' });
// Deliverable edits go through the permission guard, so a team login only ever writes the fields it is allowed to.
function patchDel(id, data) { const g = Pm.guardDeliverablePatch(ME, { ...data, ...stamp() }); if (!g) { toast('Not allowed for your login'); return false; } patch('deliverables', id, g); return true; }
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
    // Sign out also wipes this device's saved copy of the data, so the next person on a shared device sees nothing.
    signOut: async () => {
      // Only wipe once every change has reached the database, so nothing made offline is ever lost.
      const synced = await Promise.race([F.waitForPendingWrites(db).then(() => true, () => false), new Promise(r => setTimeout(() => r(false), 8000))]);
      try { await A.signOut(auth); } catch (e) { }
      if (synced) { try { await F.terminate(db); await F.clearIndexedDbPersistence(db); } catch (e) { } }
      try { Object.keys(localStorage).filter(k => k.startsWith('tkl-me-') || k === 'tkl-last-active').forEach(k => localStorage.removeItem(k)); } catch (e) { }
      location.reload();
    },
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
  const KEY = 'tkl-demo-v4';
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

// Clean slate: the demo starts empty except for the two sample logins. Real data comes in through Admin → Import data.
function seed() {
  return { clients: {}, deliverables: {}, scripts: {}, shoots: {}, fin_invoices: {}, fin_terms: {}, fin_expenses: {}, fin_scope: {},
    fin_settings: { business: { name: 'The Kinetic Loom', address: '', phone: '', upi: '', prefix: 'TKL', note: 'Thank you for working with us.', defaultVideoRate: 3500, tax: { enabled: false, rate: 18 }, gstin: '' } },
    users: { 'demo-admin': { name: 'Partner', role: 'admin', email: 'partner@kineticloom.demo' }, 'demo-team': { name: 'Team member', role: 'team', email: 'team@kineticloom.demo' } } };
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
applyTheme('auto'); // light/dark always follows the device (user decision, 8 Dec)

/* ---------- UI plumbing ---------- */
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
function openModal(html) { $('#sheet').innerHTML = html; $('#modal').classList.add('on'); document.body.style.overflow = 'hidden'; const f = $('#sheet').querySelector('input,select,textarea'); if (f && window.innerWidth > 700) f.focus(); }
function closeModal() { $('#modal').classList.remove('on'); $('#sheet').innerHTML = ''; document.body.style.overflow = ''; }
function confirmBox(text, yesLabel, onYes) {
  openModal(`<h3>${esc(text)}</h3><p class="mute small">This can't be undone.</p><div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn ghost" data-a="modal-close">Cancel</button><button class="btn danger" id="cfYes">${esc(yesLabel)}</button></div>`);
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
    else input = `<input id="${id}" name="${esc(x.k)}" autocomplete="off" type="${x.type || 'text'}" value="${esc(val)}" placeholder="${esc(x.ph || '')}"${x.type === 'number' ? ' inputmode="decimal" step="any"' : ''}${x.type === 'tel' ? ' inputmode="tel"' : ''}>`;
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

/* ---------- business logic (thin layer over ./core) ---------- */
const invs = () => list('fin_invoices');
const exps = () => list('fin_expenses');
const invPaid = i => Ac.paidOn(i);
const invBal = i => Ac.balanceOf(i, invs());
const invDue = i => Ac.amountDue(i, invs());
const invTotal = i => Ac.billTotal(i);
const invStatus = i => Ac.statusOf(i, invs(), todayS());
const STL = Ac.STATUS_L;
function invWho(i) { return i.clientId ? cName(i.clientId) : (i.customer && i.customer.name) || 'Customer'; }
function invPhone(i) { return i.clientId ? (S.clients[i.clientId] && S.clients[i.clientId].phone) || '' : (i.customer && i.customer.phone) || ''; }
const nextBillNo = (dateS, credit) => Bl.nextBillNo(invs(), (biz().prefix || 'TKL') + (credit ? 'CN' : ''), dateS || todayS());
const termsOf = cid => S.fin_terms[cid] || {};
const anchorOf = cid => Dt.clampAnchor((termsOf(cid).cycle || {}).anchorDay || 1);
const clientCycle = (cid, date) => Dt.cycleFor(date || todayS(), anchorOf(cid));
const basisOf = cid => Bl.quotaBasisOf(termsOf(cid));
const itemRatesOf = cid => termsOf(cid).itemRates || {};
const periodNow = (cid, date) => Bl.periodAt(termsOf(cid), date || todayS());
const isCycleBill = i => !Ac.isVoid(i) && (i.billType === 'retainer' || i.billType === 'per_unit' || (!i.billType && i.kind === 'retainer'));
const cycleKeyOf = i => i.cycleKey || (i.period ? i.period + '-01' : '');
const nowISO = () => new Date().toISOString();
const who = () => (ME && (ME.name || ME.email)) || '';
// The day a cycle's bill is made: the billing day (1–28) inside the cycle, or the last day of the cycle when set to 0.
function billDateIn(cid, cycle) {
  const day = num(termsOf(cid).billingDay);
  if (!day) return cycle.end;
  const [y, m] = cycle.start.split('-').map(Number), d = Math.min(28, Math.max(1, day));
  let c = `${y}-${pad(m)}-${pad(d)}`; if (c < cycle.start) { const [ny, nm] = Dt.shiftMonth(y, m, 1); c = `${ny}-${pad(nm)}-${pad(d)}`; }
  return c;
}
// A draft bill for one client's cycle, built from the contract terms that applied then and the deliveries in that cycle.
function cycleDraft(cid, cycle) {
  const c = S.clients[cid], tm = termsOf(cid), p = Bl.periodAt(tm, cycle.start) || Bl.periodAt(tm, cycle.end);
  if (!c || !p || p.model === 'flex') return null;
  const adjustments = list('fin_scope').filter(l => l.clientId === cid && l.cycleKey === cycle.key && l.type === 'reduce' && num(l.amount));
  const args = { client: c, terms: tm, cycle, deliverables: list('deliverables'), itemRates: itemRatesOf(cid), adjustments: adjustments.map(l => ({ id: l.id, reason: l.reason || 'Scope reduced', amount: -Math.abs(num(l.amount)) })) };
  const d = p.model === 'retainer' ? Bl.buildRetainerBill(args) : Bl.buildPerUnitBill(args);
  return d.items.length ? d : null;
}
// Cycle bills that should exist (their billing date has come) but don't: last cycle and this one.
function dueCycleBills() {
  const out = [], t = todayS();
  for (const c of clientsActive()) {
    const tm = termsOf(c.id); if (!tm.model && !(tm.rates || []).length) continue;
    const cur = clientCycle(c.id, t);
    for (const cy of [Dt.shiftCycle(cur, -1), cur]) {
      const billDate = billDateIn(c.id, cy); if (billDate > t) continue;
      const p = Bl.periodAt(tm, cy.start) || Bl.periodAt(tm, cy.end); if (!p || p.model === 'flex') continue;
      if (invs().some(i => i.clientId === c.id && isCycleBill(i) && cycleKeyOf(i) === cy.key)) continue;
      const draft = cycleDraft(c.id, cy); if (!draft) continue;
      out.push({ client: c, cycle: cy, billDate, draft, total: Bl.billTotals(draft).total });
    }
  }
  return out;
}
function makeCycleBill(d) {
  const tm = termsOf(d.client.id), due = Dt.addDays(d.billDate, Math.max(0, num(tm.payDays)));
  const carry = Ac.pendingCarry(invs(), d.client.id, d.cycle.key);
  const doc = { ...d.draft, number: nextBillNo(d.billDate), issueDate: d.billDate, dueDate: due, payments: [], notes: '', status: 'active', auto: true, carryIn: carry.map(x => x.id), tax: taxDefault(), generatedAt: nowISO(), history: [{ at: nowISO(), by: who(), action: 'created', total: Bl.billTotals(d.draft).total }] };
  doc.total = Bl.billTotals(doc).total;
  const id = add('fin_invoices', doc);
  carry.forEach(x => patch('fin_invoices', x.id, { carry: { ...x.carry, toBill: id } }));
  return id;
}
const taxDefault = () => { const t = biz().tax || {}; return { enabled: !!t.enabled, rate: num(t.rate) || 18 }; };
// Saves a bill: recomputes its total, keeps an edit history, never loses payments.
function saveBill(id, doc, note) {
  const prev = id ? S.fin_invoices[id] : null, body = { ...doc }; delete body.id;
  body.total = Bl.billTotals(body).total;
  body.history = [...((prev && prev.history) || body.history || []), { at: nowISO(), by: who(), action: prev ? 'edited' : 'created', note: note || '', prevTotal: prev ? num(prev.total) : null, total: body.total }].slice(-40);
  if (prev) { body.updatedAt = nowISO(); put('fin_invoices', id, body); return id; }
  body.generatedAt = nowISO(); return add('fin_invoices', body);
}
// Unbilled value still expected in a month: cycle bills not made yet (current and future months only).
function unbilledFor(ym) {
  if (ym < ymOf(new Date())) return 0;
  let sum = 0;
  for (const c of clientsActive()) {
    const tm = termsOf(c.id); if (!tm.model && !(tm.rates || []).length) continue;
    const day = Math.min(28, Math.max(1, num(tm.billingDay) || 28)), cy = clientCycle(c.id, `${ym}-${pad(day)}`);
    if (invs().some(i => i.clientId === c.id && isCycleBill(i) && cycleKeyOf(i) === cy.key)) continue;
    const p = Bl.periodAt(tm, cy.start) || Bl.periodAt(tm, cy.end); if (!p) continue;
    if (p.model === 'retainer') { const d = cycleDraft(c.id, cy); sum += d ? Bl.billTotals(d).total : num(p.retainerAmount); }
    else if (p.model === 'per_unit') { const d = cycleDraft(c.id, cy), got = d ? Bl.billTotals(d).total : 0; const minV = num((p.minUnits || {}).videos) || num(c.targets && c.targets.videos); sum += Math.max(got, minV * Bl.unitRate(p, 'videos')); }
  }
  return sum;
}
function money(ym) {
  const m = Ac.summary(invs(), exps(), ym + '-01', monthEnd(ym)), unbilled = unbilledFor(ym);
  const expected = m.opening + m.income + unbilled;
  return { ...m, carried: m.opening, unbilled, expected, balance: Math.max(0, expected - m.received) };
}
// Keeps automatic cycle bills in step with deliveries: only bills not yet sent, edited by hand or paid.
let recT = 0;
function reconcileSoon() { if (!isAdmin()) return; clearTimeout(recT); recT = setTimeout(reconcile, 900); }
function reconcile() {
  if (!isAdmin()) return;
  for (const i of invs()) {
    if (!i.auto || i.sentAt || Ac.isVoid(i) || invPaid(i) > 0 || !isCycleBill(i) || !i.clientId) continue;
    const cy = Dt.makeCycle(cycleKeyOf(i), anchorOf(i.clientId)), d = cycleDraft(i.clientId, cy);
    if (!d) continue;
    const same = JSON.stringify(clean(d.items)) === JSON.stringify(clean(i.items || [])) && JSON.stringify(clean(d.adjustments || [])) === JSON.stringify(clean(i.adjustments || []));
    if (!same) saveBill(i.id, { ...i, items: d.items, adjustments: d.adjustments }, 'Updated automatically after a delivery or scope change');
  }
}
const billStale = i => { if (!isCycleBill(i) || !i.clientId) return false; const d = cycleDraft(i.clientId, Dt.makeCycle(cycleKeyOf(i), anchorOf(i.clientId))); return !!d && JSON.stringify(clean(d.items)) !== JSON.stringify(clean((i.items || []).filter(x => x.kind !== 'carry'))); };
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
  const adminOnly = ['billing', 'bill', 'admin', 'accounts'];
  let html;
  if (adminOnly.includes(r.v) && !isAdmin()) html = `<div class="card empty">This section is for partners only.</div>`;
  else html = (VIEWS[r.v] || VIEWS.dashboard)(r);
  const y = window.scrollY, same = main.dataset.view === location.hash;
  main.innerHTML = html; main.dataset.view = location.hash;
  // Keep the chosen tab (Cycle, Shoots…) in view in the sideways tab strip instead of jumping back to the first tab.
  main.querySelectorAll('.tabs').forEach(tb => { const c = tb.querySelector('a.cur'); if (!c) return; const a = tb.getBoundingClientRect(), b = c.getBoundingClientRect(); tb.scrollLeft += (b.left - a.left) - (a.width - b.width) / 2; });
  if (same) window.scrollTo(0, y);
  renderNav(r);
}

function renderNav(r) {
  const navItem = (href, icon, label, cur) => `<a href="#${href}" class="${cur ? 'cur' : ''}">${icon}<span>${esc(label)}</span></a>`;
  const cl = clientsActive();
  $('#drawer').innerHTML = `<div class="row between" style="padding:0 8px"><span class="brand"><span class="chip"><img src="logo.png" alt="" width="420" height="250" style="height:34px;width:auto"></span></span><button class="iconbtn" data-a="close-drawer" aria-label="Close menu">✕</button></div>
  <div class="nav">
    <div class="lbl">Studio</div>
    ${navItem('dashboard', ico('home'), 'Dashboard', r.v === 'dashboard')}
    ${navItem('calendar', ico('cal'), 'Calendar', r.v === 'calendar')}
    ${navItem('shoots', ico('cam'), 'All shoots', r.v === 'shoots')}
    ${navItem('meetings', ico('meet'), 'Meetings', r.v === 'meetings')}
    ${navItem('overdue', ico('late'), 'Overdue' + (overdueDels().length ? ` (${overdueDels().length})` : ''), r.v === 'overdue')}
    ${isAdmin() ? navItem('billing', ico('bill'), 'Billing', r.v === 'billing' || r.v === 'bill') : ''}
    ${isAdmin() ? navItem('accounts', ico('money'), 'Accounts', r.v === 'accounts') : ''}
    <div class="lbl">Clients</div>
    ${cl.length ? cl.map(c => `<a href="#c-${c.id}" class="${r.v === 'c' && r.id === c.id ? 'cur' : ''}"><span class="sw" style="background:${esc(c.color || '#001C55')}"></span><span>${esc(c.name)}</span></a>`).join('') : `<span class="mute small" style="padding:8px 12px">No clients yet${isAdmin() ? ' — add one in Admin' : ''}.</span>`}
    ${isAdmin() ? `<div class="lbl">Manage</div>${navItem('admin', ico('gear'), 'Admin', r.v === 'admin')}` : ''}
    <div class="lbl">Account</div>
    <a href="#" data-a="signout">${ico('out')}<span>Sign out (${esc(ME.name || 'me')})</span></a>
  </div>`;
  const bi = (href, icon, label, cur) => `<a href="#${href}" class="${cur ? 'cur' : ''}">${ico(icon)}<span>${label}</span></a>`;
  $('#bnav').innerHTML = bi('dashboard', 'home', 'Home', r.v === 'dashboard' || r.v === 'weekplan') + bi('calendar', 'cal', 'Calendar', r.v === 'calendar') + bi('shoots', 'cam', 'Shoots', r.v === 'shoots' || r.v === 'shoot') + (isAdmin() ? bi('billing', 'bill', 'Billing', r.v === 'billing' || r.v === 'bill') : '');
}

/* ---------- shared pieces ---------- */
const monthNav = (key, ym) => `<div class="row" style="gap:8px"><button class="iconbtn" data-a="mnav" data-k="${key}" data-d="-1" aria-label="Previous month">${ico('left')}</button><span class="b" style="min-width:128px;text-align:center">${fm(ym)}</span><button class="iconbtn" data-a="mnav" data-k="${key}" data-d="1" aria-label="Next month">${ico('right')}</button></div>`;
const RO = () => canEditAll() ? '' : ' readonly';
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

const MSTAT = [['planned', 'Planned'], ['done', 'Done'], ['cancelled', 'Cancelled']];
function meetCal(m) { return gcalUrl(`Meeting · ${cName(m.clientId)}${m.title ? ': ' + m.title : ''}`, m.date, m.start, m.end, [m.attendees && 'With: ' + m.attendees, m.notes].filter(Boolean).join('\n'), m.place); }
function meetRow(m, showClient = true) {
  const st = m.status === 'done' ? chip('done', 'Done') : m.status === 'cancelled' ? chip('void', 'Cancelled') : '';
  return `<div class="li"><span class="ic">${ico('meet')}</span><div class="grow"><a href="#" class="clink t" data-a="edit-meet" data-id="${m.id}">${showClient ? esc(cName(m.clientId)) + ' · ' : ''}${esc(m.title || 'Meeting')}</a><div class="small mute">${fdw(m.date)}${m.start ? ' · ' + timeF(m.start) + (m.end > m.start ? '–' + timeF(m.end) : '') : ''}${m.place ? ' · ' + esc(m.place) : ''}</div></div>
  <span class="acts">${st}<a class="iconbtn" style="width:36px;height:36px" href="${esc(meetCal(m))}" target="_blank" rel="noopener" title="Add to Google Calendar" aria-label="Add meeting to Google Calendar">${ico('cal')}</a></span></div>`;
}

/* ---------- views ---------- */
const VIEWS = {};

/* Weekly plan items for one day: deliveries due, shoots, posts going live. Each gets a status: done / overdue / soon. */
// Deliverables still in play (scrapped ones are left out of plans, counts and overdue).
const liveDels = () => list('deliverables').filter(d => !Dv.isScrapped(d));
function planItems(d) {
  const t = todayS(), dels = liveDels(), out = [];
  list('shoots').filter(h => h.date === d).sort((x, y) => (x.start || '').localeCompare(y.start || '')).forEach(h => out.push({ st: h.status === 'done' ? 'done' : d < t ? 'overdue' : 'soon', html: `<a class="clink" href="#shoot-${h.id}"><b>${esc(cName(h.clientId))}</b> shoot${h.start ? ' · ' + timeF(h.start) : ''}${h.location ? ' · ' + esc(h.location) : ''}</a>` }));
  list('meetings').filter(m => m.date === d && m.status !== 'cancelled').sort((x, y) => (x.start || '').localeCompare(y.start || '')).forEach(m => out.push({ st: m.status === 'done' ? 'done' : d < t ? 'overdue' : 'soon', html: `<a href="#" class="clink" data-a="edit-meet" data-id="${m.id}"><b>${esc(cName(m.clientId))}</b> meeting${m.start ? ' · ' + timeF(m.start) : ''}${m.title ? ' · ' + esc(m.title) : ''}</a>` }));
  dels.filter(x => x.dueDate === d).forEach(x => out.push({ st: x.status === 'delivered' ? 'done' : d < t && x.status !== 'review' ? 'overdue' : 'soon', html: `<a href="#" class="clink" data-a="edit-del" data-id="${x.id}"><b>${esc(cName(x.clientId))}</b> delivery · ${esc(x.title || 'Untitled')}</a>` }));
  dels.filter(x => x.postDate === d).forEach(x => out.push({ st: x.status === 'delivered' && d <= t ? 'done' : d < t && x.status !== 'delivered' ? 'overdue' : 'soon', html: `<a href="#" class="clink" data-a="edit-del" data-id="${x.id}"><b>${esc(cName(x.clientId))}</b> goes live · ${esc(x.title || 'Untitled')}</a>` }));
  return out;
}
const planState = items => !items.length ? '' : items.some(i => i.st === 'overdue') ? 'overdue' : items.every(i => i.st === 'done') ? 'done' : 'soon';
const PLAN_L = { done: 'Completed', overdue: 'Overdue', soon: 'Coming up' };
const weekStart = () => addDays(monday(new Date()), 7 * ui.wOff);
const weekNav = () => `<div class="row" style="gap:8px"><button class="iconbtn" data-a="wnav" data-d="-1" aria-label="Previous week">${ico('left')}</button>${ui.wOff ? `<button class="btn ghost sm" data-a="wnav" data-d="0">Today</button>` : ''}<button class="iconbtn" data-a="wnav" data-d="1" aria-label="Next week">${ico('right')}</button></div>`;

VIEWS.dashboard = () => {
  const ws = weekStart(), a = ymd(ws), b = ymd(addDays(ws, 6)), t = todayS();
  const dels = liveDels(), shootsAll = list('shoots');
  const strip = [...Array(7)].map((_, i) => {
    const d = ymd(addDays(ws, i)), st = planState(planItems(d));
    return `<button class="day${d === t ? ' today' : ''}" data-a="pickday" data-d="${d}" aria-label="${fdw(d)}${st ? ', ' + PLAN_L[st] : ''}"><span class="dn">${DAYS[i]}</span><b>${pd(d).getDate()}</b><span class="pdot ${st}"></span></button>`;
  }).join('');
  // Which media type a shoot is for: from the deliverables linked to its scripts (unlinked shoots count as video shoots).
  const shootTypes = h => { const ids = h.scriptIds || []; const ts = dels.filter(d => d.scriptId && ids.includes(d.scriptId)).map(d => d.type); return ts.length ? ts : ['video']; };
  const R = 52, C = 2 * Math.PI * R, arc = C * 0.75;
  const gauge = (label, types) => {
    const due = dels.filter(d => types.includes(d.type) && inRange(d.dueDate, a, b)), done = due.filter(d => d.status === 'delivered');
    const pct = due.length ? Math.round(done.length / due.length * 100) : 0, fill = arc * (due.length ? done.length / due.length : 0);
    const shoots = shootsAll.filter(h => inRange(h.date, a, b) && shootTypes(h).some(x => types.includes(x))).length;
    const live = dels.filter(d => types.includes(d.type) && inRange(d.postDate, a, b)).length;
    const over = dels.filter(d => types.includes(d.type) && d.dueDate && d.dueDate < t && d.status !== 'delivered' && d.status !== 'review').length;
    return `<section class="card gcard"><div class="row between"><span class="b">Deliveries ${label}</span><span class="small mute">Mon–Sun</span></div>
      <div class="gbody"><div class="ringwrap"><svg viewBox="0 0 140 120" class="ring" role="img" aria-label="${done.length} of ${due.length} delivered">
        <circle cx="70" cy="66" r="${R}" fill="none" stroke="var(--track)" stroke-width="14" stroke-linecap="round" stroke-dasharray="${arc} ${C}" transform="rotate(135 70 66)"/>
        ${fill > 0 ? `<circle cx="70" cy="66" r="${R}" fill="none" stroke="var(--ink)" stroke-width="14" stroke-linecap="round" stroke-dasharray="${fill} ${C}" transform="rotate(135 70 66)"/>` : ''}</svg>
        <div class="ringtxt"><span class="gnum">${done.length}<span>/${due.length}</span></span><span class="tiny mute">delivered · ${pct}%</span></div></div>
      <div class="gstats"><div><b>${shoots}</b><span>Shoots</span></div><div><b>${live}</b><span>Going Live</span></div><div><b${over ? ' style="color:var(--red)"' : ''}>${over}</b><span>Overdue</span></div></div></div></section>`;
  };
  const days = [...Array(7)].map((_, i) => ymd(addDays(ws, i)));
  const upcoming = days.map(d => ({ d, items: planItems(d) })).filter(x => x.items.length);
  const preview = upcoming.slice(0, 3).map(x => `<div class="wpmini"><span class="pdot ${planState(x.items)}"></span><span class="b">${fd(x.d)}</span><span class="mute">${DAYS[(pd(x.d).getDay() + 6) % 7]} · ${x.items.length} item${x.items.length > 1 ? 's' : ''}</span></div>`).join('');
  const overdue = dels.filter(d => d.dueDate && d.dueDate < t && d.status !== 'delivered' && d.status !== 'review').sort((x, y) => x.dueDate.localeCompare(y.dueDate));
  let moneyCard = '';
  if (isAdmin()) {
    const m = money(ui.mMoney), dueN = dueCycleBills().length;
    moneyCard = `<section class="card"><div class="sec"><h2>Money</h2>${monthNav('mMoney', ui.mMoney)}</div>
    <div class="stats s4"><div class="stat"><span class="small mute">Carried over</span><span class="v num" style="text-align:left">${inr(m.carried)}</span><span class="small mute">unpaid from before</span></div>
    <div class="stat"><span class="small mute">New this month</span><span class="v" >${inr(m.income + m.unbilled)}</span><span class="small mute">${m.unbilled ? inr(m.unbilled) + ' not billed yet' : 'all billed'}</span></div>
    <div class="stat"><span class="small mute">Received</span><span class="v" style="color:var(--ok)">${inr(m.received)}</span><span class="small mute">payments this month</span></div>
    <div class="stat"><span class="small mute">Balance to collect</span><span class="v" style="color:var(--navy)">${inr(m.balance)}</span><span class="small mute">of ${inr(m.expected)} expected</span></div></div>
    <div style="margin:16px 0 12px">${bar(m.received, m.expected)}</div>
    <p class="small mute" style="margin:0 0 8px">Expenses ${inr(m.expenses)} · net cash ${inr(m.netCash)}</p>
    <div class="row between"><span class="small mute">${dueN ? `${dueN} cycle bill${dueN > 1 ? 's are' : ' is'} due to be created and sent.` : 'No cycle bills waiting.'}</span><span class="row"><a class="btn sm ghost" href="#accounts">Accounts</a><a class="btn sm ${dueN ? 'navy' : 'ghost'}" href="#billing">Open billing</a></span></div></section>`;
  }

  return `<div class="sec hero"><div><h1>${ui.wOff === 0 ? 'This Week' : ui.wOff === -1 ? 'Last Week' : ui.wOff === 1 ? 'Next Week' : 'Week of ' + fd(a)}</h1><div class="sub">${fd(a)} – ${fdy(b)} · Hi ${esc(ME.name || '')}</div></div>
  <div class="row" style="gap:8px">${canEditAll() ? `<button class="iconbtn round" data-a="new-del" aria-label="New deliverable" title="New deliverable">${ico('plus')}</button><button class="iconbtn round" data-a="new-shoot" aria-label="New shoot" title="New shoot">${ico('cam')}</button><button class="iconbtn round" data-a="new-meet" aria-label="New client meeting" title="New client meeting">${ico('meet')}</button>` : ''}${weekNav()}</div></div>
  <div class="week">${strip}</div>
  <div class="grid g2" style="margin-top:16px">
    ${gauge('Videos', ['video'])}
    ${gauge('Posts', ['post'])}
  </div>
  <div class="grid homegrid">
    <a class="card wpcard clink" href="#weekplan"><div class="row between"><h2>Week plan</h2><span class="iconbtn round" aria-hidden="true">${ico('right')}</span></div>
      ${upcoming.length ? `<div class="wpminis">${preview}</div>${upcoming.length > 3 ? `<div class="small mute" style="margin-top:8px">+${upcoming.length - 3} more day${upcoming.length - 3 > 1 ? 's' : ''}</div>` : ''}` : `<div class="empty">Nothing scheduled this week yet.</div>`}</a>
    ${moneyCard}
    ${overdue.length ? `<section class="card"><div class="sec"><h2>Overdue</h2><a class="small clink" href="#overdue">See all ${overdue.length}</a></div><div class="list">${overdue.slice(0, 8).map(d => delRow(d)).join('')}</div></section>` : ''}
  </div>`;
};

// Overdue = due date has passed and the item is not delivered yet (items with the client for review are not counted).
// Nothing is stored for this: it is worked out live from each deliverable's due date and status, so delivering it clears it.
const overdueDels = () => { const t = todayS(); return liveDels().filter(d => Dt.isDate(d.dueDate) && d.dueDate < t && d.status !== 'delivered' && d.status !== 'review').sort((x, y) => x.dueDate.localeCompare(y.dueDate)); };
VIEWS.overdue = () => {
  const t = todayS(), over = overdueDels(), since = Dt.addDays(t, -30);
  const late = list('deliverables').filter(d => d.status === 'delivered' && Dt.isDate(d.deliveredAt) && Dt.isDate(d.dueDate) && d.deliveredAt > d.dueDate && d.deliveredAt >= since).sort((x, y) => y.deliveredAt.localeCompare(x.deliveredAt));
  const review = list('deliverables').filter(d => Dt.isDate(d.dueDate) && d.dueDate < t && d.status === 'review').sort((x, y) => x.dueDate.localeCompare(y.dueDate));
  const days = n => n + ' day' + (n === 1 ? '' : 's');
  const byClient = {}; over.forEach(d => (byClient[d.clientId] = byClient[d.clientId] || []).push(d));
  const groups = Object.entries(byClient).sort((a, b) => cName(a[0]).localeCompare(cName(b[0]))).map(([cid, ds]) => `<section class="card"><div class="sec"><h2><a class="clink" href="#c-${esc(cid)}">${esc(cName(cid))}</a></h2><span class="small mute">${ds.length} overdue</span></div><div class="list">${ds.map(d => delRow(d, false).replace('<div class="small mute">Due ', `<div class="small mute"><span style="color:var(--red)">${days(Dt.diffDays(d.dueDate, t))} late</span> · Due `)).join('')}</div></section>`).join('');
  const simple = (d, extra) => `<div class="li"><div class="grow"><a href="#" class="clink t" data-a="edit-del" data-id="${d.id}">${esc(d.title || 'Untitled')}</a><div class="small mute">${esc(cName(d.clientId))} · Due ${fd(d.dueDate)} · ${extra}</div></div></div>`;
  return `<div class="sec hero"><div><h1>Overdue</h1><div class="sub">${over.length ? over.length + ' not delivered past their due date' : 'Nothing overdue'}</div></div></div>
  <div class="grid">${groups || '<section class="card empty">Nothing is overdue. Well done.</section>'}
  ${review.length ? `<section class="card"><div class="sec"><h2>With the client for review</h2><span class="small mute">past due, not counted as overdue</span></div><div class="list">${review.map(d => simple(d, 'in review')).join('')}</div></section>` : ''}
  ${late.length ? `<section class="card"><div class="sec"><h2>Delivered late</h2><span class="small mute">last 30 days</span></div><div class="list">${late.map(d => simple(d, `delivered ${fd(d.deliveredAt)} · ${days(Dt.diffDays(d.dueDate, d.deliveredAt))} late`)).join('')}</div></section>` : ''}</div>`;
};
VIEWS.weekplan = () => {
  const ws = weekStart(), a = ymd(ws), b = ymd(addDays(ws, 6)), t = todayS();
  const cards = [...Array(7)].map((_, i) => ymd(addDays(ws, i))).map(d => {
    const items = planItems(d); if (!items.length) return '';
    const st = planState(items);
    return `<section class="card wpday${d === t ? ' today' : ''}" id="wp-${d}"><div class="row between"><div><span class="b">${fd(d)}</span> <span class="mute">${DAYS[(pd(d).getDay() + 6) % 7]}${d === t ? ' · Today' : ''}</span></div><span class="pdot big ${st}" title="${PLAN_L[st]}" aria-label="${PLAN_L[st]}"></span></div>
      <ul class="wplist">${items.map(x => `<li><span class="pdot ${x.st}" title="${PLAN_L[x.st]}"></span><span>${x.html}</span></li>`).join('')}</ul></section>`;
  }).join('');
  return `<div class="sec hero"><div><h1>Weekly Plan</h1><div class="sub">${fd(a)} – ${fdy(b)}</div></div>${weekNav()}</div>
  <div class="legend"><span><i class="pdot done"></i>Completed</span><span><i class="pdot soon"></i>Coming up</span><span><i class="pdot overdue"></i>Overdue</span></div>
  <div class="grid wpgrid">${cards || '<section class="card empty">Nothing scheduled this week yet.</section>'}</div>`;
};

VIEWS.calendar = () => {
  const ym = ui.mCal;
  return `<div class="sec"><div><h1>Content calendar</h1><div class="mute">All clients · posts going live and shoots</div></div>${monthNav('mCal', ym)}</div>
  ${calGrid(ym, null)}`;
};

function calGrid(ym, clientId) {
  const first = pd(ym + '-01'), start = monday(first), t = todayS();
  const dels = liveDels().filter(d => !clientId || d.clientId === clientId), shoots = list('shoots').filter(h => !clientId || h.clientId === clientId), meets = list('meetings').filter(m => m.status !== 'cancelled' && (!clientId || m.clientId === clientId));
  let cells = '';
  const rows = Math.ceil((((first.getDay() + 6) % 7) + pd(monthEnd(ym)).getDate()) / 7);
  for (let i = 0; i < rows * 7; i++) {
    const d = ymd(addDays(start, i));
    const ev = [...shoots.filter(h => h.date === d).map(h => `<span class="ev sh" style="--c:${esc(cColor(h.clientId))}">● Shoot${clientId ? '' : ' · ' + esc(cName(h.clientId))}</span>`),
    ...meets.filter(m => m.date === d).map(m => `<span class="ev sh" style="--c:${esc(cColor(m.clientId))}">◆ Meeting${clientId ? '' : ' · ' + esc(cName(m.clientId))}</span>`),
    ...dels.filter(x => x.postDate === d).map(x => `<span class="ev" style="--c:${esc(cColor(x.clientId))}">${x.type === 'video' ? '▶' : '▢'} ${esc(x.title)}</span>`)];
    cells += `<button class="cell${d.slice(0, 7) !== ym ? ' out' : ''}${d === t ? ' today' : ''}" data-a="calday" data-d="${d}" data-cl="${esc(clientId || '')}"><span class="dn">${pd(d).getDate()}</span>${ev.slice(0, 3).join('')}${ev.length > 3 ? `<span class="ev more">+${ev.length - 3} more</span>` : ''}</button>`;
  }
  return `<div class="cal card"><div class="calhead">${DAYS.map(d => `<span>${d}</span>`).join('')}</div><div class="calbody">${cells}</div></div>
  <p class="small mute">Tap a day to see it or add a post. ▶ video / reel · ▢ post · ● shoot · ◆ meeting</p>`;
}

VIEWS.shoots = () => {
  const t = todayS(), all = list('shoots').sort((x, y) => (x.date + (x.start || '')).localeCompare(y.date + (y.start || '')));
  const up = all.filter(h => h.date >= t), past = all.filter(h => h.date < t).reverse();
  return `<div class="sec"><div><h1>Shoots</h1><div class="mute">Every client, in date order</div></div>${canEditAll() ? `<button class="btn navy" data-a="new-shoot">${ico('plus')}Schedule shoot</button>` : ''}</div>
  <section class="card"><h3>Coming up</h3><div class="list">${up.map(h => shootRow(h)).join('') || '<div class="empty">No shoots scheduled.</div>'}</div></section>
  <section class="card" style="margin-top:16px"><h3>Past</h3><div class="list">${past.slice(0, 30).map(h => shootRow(h)).join('') || '<div class="empty">No past shoots yet.</div>'}</div></section>`;
};

VIEWS.meetings = () => {
  const t = todayS(), all = list('meetings').sort((x, y) => (x.date + (x.start || '')).localeCompare(y.date + (y.start || '')));
  const up = all.filter(m => m.date >= t), past = all.filter(m => m.date < t).reverse();
  return `<div class="sec"><div><h1>Meetings</h1><div class="mute">Client meetings, in date order</div></div>${canEditAll() ? `<button class="btn navy" data-a="new-meet">${ico('plus')}Add meeting</button>` : ''}</div>
  <section class="card"><h3>Coming up</h3><div class="list">${up.map(m => meetRow(m)).join('') || '<div class="empty">No meetings scheduled.</div>'}</div></section>
  <section class="card" style="margin-top:16px"><h3>Past</h3><div class="list">${past.slice(0, 30).map(m => meetRow(m)).join('') || '<div class="empty">No past meetings yet.</div>'}</div></section>`;
};

VIEWS.c = r => {
  const c = S.clients[r.id]; if (!c) return `<div class="card empty">This client was not found. <a href="#dashboard">Back to dashboard</a></div>`;
  const tab = r.tab || 'overview';
  const tabs = [['overview', 'Overview'], ['cycle', 'Cycle'], ['deliverables', 'Deliverables'], ['calendar', 'Content calendar'], ['scripts', 'Scripts'], ['shoots', 'Shoots'], ['meetings', 'Meetings'], ...(isAdmin() ? [['billing', 'Billing']] : [])];
  const wa = waNumber(c.phone);
  const head = `<div class="sec"><div class="row"><span class="sw" style="width:18px;height:18px;border-radius:6px;background:${esc(c.color || '#001C55')}"></span><div><h1>${esc(c.name)}</h1><div class="mute small">${[c.contact, c.instagram && '@' + String(c.instagram).replace(/^@/, '')].filter(Boolean).map(esc).join(' · ')}</div></div></div>
  <div class="row">${wa ? `<a class="btn ghost sm" href="https://wa.me/${wa}" target="_blank" rel="noopener">${ico('wa')}WhatsApp</a>` : ''}${isAdmin() ? `<button class="btn ghost sm" data-a="edit-client" data-id="${c.id}">Edit client</button>` : ''}</div></div>
  <nav class="tabs">${tabs.map(([k, l]) => `<a href="#c-${c.id}-${k}" class="${tab === k ? 'cur' : ''}">${l}</a>`).join('')}</nav>`;
  return head + (CT[tab] || CT.overview)(c);
};

const CT = {};
const modelLabel = p => !p ? 'No contract yet' : p.model === 'retainer' ? `Retainer ${inr(p.retainerAmount)} / cycle` : p.model === 'flex' ? 'Free flow' : Bl.unitRate(p, 'videos') ? `Per video ${inr(Bl.unitRate(p, 'videos'))}` : 'Per item';
CT.overview = c => {
  const ym = ui.mClient, a = ym + '-01', b = monthEnd(ym), t = todayS();
  const mine = liveDels().filter(d => d.clientId === c.id && inRange(d.dueDate, a, b));
  const cnt = svc => { const x = mine.filter(d => Bl.delService(d) === svc); return { all: x.length, done: x.filter(d => d.status === 'delivered').length }; };
  const v = cnt('videos'), p = cnt('posts'), tv = num(c.targets && c.targets.videos), tp = num(c.targets && c.targets.posts);
  const pipe = DSTAT.filter(([k]) => k !== 'scrapped').map(([k, l]) => `<div class="stat"><span class="v">${mine.filter(d => d.status === k).length}</span><span class="small mute">${l}</span></div>`).join('');
  const shoots = list('shoots').filter(h => h.clientId === c.id && h.date >= t).sort((x, y) => x.date.localeCompare(y.date)).slice(0, 4);
  const next = liveDels().filter(d => d.clientId === c.id && d.status !== 'delivered').sort((x, y) => (x.dueDate || '9').localeCompare(y.dueDate || '9')).slice(0, 6);
  let fin = '';
  if (isAdmin()) {
    const pNow = periodNow(c.id), owed = invs().filter(i => i.clientId === c.id).reduce((s, i) => s + invBal(i), 0), cy = clientCycle(c.id);
    // Contract split into a big figure + a short line under it, so nothing overlaps on phones.
    const ct = !pNow ? ['—', 'No contract yet'] : pNow.model === 'retainer' ? [inr(pNow.retainerAmount), 'Retainer · per cycle'] : pNow.model === 'flex' ? ['Free flow', 'No fixed rate'] : Bl.unitRate(pNow, 'videos') ? [inr(Bl.unitRate(pNow, 'videos')), 'Per video'] : ['Per item', 'Rates set per item'];
    fin = `<section class="card mcard"><div class="sec"><h3>Money</h3><a class="btn ghost sm" href="#c-${c.id}-billing">Bills</a></div>
      <div class="mrows"><div class="mrow"><span class="small mute">Contract now</span><span class="mv">${esc(ct[0])}</span><span class="small mute">${esc(ct[1])}</span></div>
      <div class="mrow"><span class="small mute">Owed to us</span><span class="mv"${owed > 0 ? ' style="color:var(--red)"' : ''}>${inr(owed)}</span><span class="small mute">${owed > 0 ? 'unpaid on bills' : 'all paid up'}</span></div>
      <div class="mrow wide"><span class="small mute">Current cycle</span><span class="b">${esc(cy.label)}</span></div></div></section>`;
  }
  return `<div class="sec"><h2>Month targets</h2>${monthNav('mClient', ym)}</div>
  <div class="grid g2"><section class="slate"><div class="stats">
    <div class="stat"><span class="small mute">Videos delivered</span><span class="big">${v.done}<span style="opacity:.5;font-size:.6em"> / ${tv || v.all}</span></span>${bar(v.done, tv || v.all)}<span class="small mute">${v.all} planned${tv ? ` · target ${tv}` : ''}</span></div>
    <div class="stat"><span class="small mute">Posts delivered</span><span class="big">${p.done}<span style="opacity:.5;font-size:.6em"> / ${tp || p.all}</span></span>${bar(p.done, tp || p.all)}<span class="small mute">${p.all} planned${tp ? ` · target ${tp}` : ''}</span></div></div>
    <div class="stats pipe" style="margin-top:20px;gap:8px">${pipe}</div></section>
    <section class="card"><div class="sec"><h3>Next up</h3>${canEditAll() ? `<button class="btn sm navy" data-a="new-del" data-cl="${c.id}">${ico('plus')}Add</button>` : ''}</div><div class="list">${next.map(d => delRow(d, false)).join('') || '<div class="empty">Nothing pending.</div>'}</div></section></div>
  <div class="grid g2" style="margin-top:16px"><section class="card"><div class="sec"><h3>Upcoming shoots</h3>${canEditAll() ? `<button class="btn sm ghost" data-a="new-shoot" data-cl="${c.id}">${ico('plus')}Shoot</button>` : ''}</div><div class="list">${shoots.map(h => shootRow(h, false)).join('') || '<div class="empty">No shoots scheduled.</div>'}</div></section>${fin}</div>`;
};
// Billing-cycle view: the client's cycle split into Monday–Sunday weeks, quota progress and spillovers.
CT.cycle = c => {
  const anchor = anchorOf(c.id), base = clientCycle(c.id), off = ui.cyc[c.id] || 0, cy = Dt.shiftCycle(base, off), basis = basisOf(c.id);
  const v = Dv.cycleView({ client: c, cycle: cy, deliverables: list('deliverables'), basis, scopeLog: isAdmin() ? list('fin_scope') : [], today: todayS(), anchorDay: anchor });
  const nav = `<div class="row" style="gap:8px"><button class="iconbtn" data-a="cycnav" data-id="${c.id}" data-d="-1" aria-label="Previous cycle">${ico('left')}</button><span class="b" style="min-width:150px;text-align:center">${esc(cy.label)}</span><button class="iconbtn" data-a="cycnav" data-id="${c.id}" data-d="1" aria-label="Next cycle">${ico('right')}</button>${off ? `<button class="btn ghost sm" data-a="cycnav" data-id="${c.id}" data-d="0">Now</button>` : ''}</div>`;
  const item = (d, done) => `<div class="small"><a href="#" class="clink" data-a="edit-del" data-id="${d.id}">${esc(d.title || 'Untitled')}</a> <span class="mute">· ${esc(DTYPEL[d.type] || d.type)} · ${done ? 'delivered ' + fd(d.deliveredAt) : 'due ' + fd(d.dueDate)}${Bl.billableOf(d) !== 'quota' ? ' · ' + (Bl.billableOf(d) === 'extra' ? 'extra' : '₹0') : ''}</span></div>`;
  const weeks = v.weeks.map(w => `<div class="li" style="display:block"><div class="row between"><span class="b">Week ${w.index} · ${esc(w.label)}${w.partial ? ' <span class="small mute">(part week)</span>' : ''}</span><span class="small mute">${w.delivered.length} delivered · ${w.scheduled.length} due</span></div>
    ${w.scheduled.length ? `<div style="margin-top:8px"><div class="small mute">Scheduled</div>${w.scheduled.map(d => item(d, false)).join('')}</div>` : ''}
    ${w.delivered.length ? `<div style="margin-top:8px"><div class="small mute">Delivered</div>${w.delivered.map(d => item(d, true)).join('')}</div>` : ''}</div>`).join('');
  const counts = Object.entries(v.counts).map(([k, x]) => `<div class="stat"><span class="small mute">${esc(x.label)}</span><span class="v">${x.delivered}<span style="opacity:.5;font-size:.6em"> / ${x.target || x.planned}</span></span>${bar(x.delivered, x.target || x.planned)}<span class="small mute">${x.planned} planned${x.target ? ` · quota ${x.target}` : ''}</span></div>`).join('') || '<p class="small mute">No quota set. Add videos / posts per month in Edit client.</p>';
  const spill = [...v.spillIn.map(d => `<div class="small">↘ In from earlier cycle: <b>${esc(d.title || '')}</b> <span class="mute">(${d.status === 'delivered' ? 'delivered ' + fd(d.deliveredAt) : 'still pending'})</span></div>`),
    ...v.spillOut.map(d => `<div class="small">↗ Spills to next cycle: <b>${esc(d.title || '')}</b> <span class="mute">(${d.status === 'delivered' ? 'delivered ' + fd(d.deliveredAt) + ', outside quota window' : 'not delivered by ' + fd(v.window.end)})</span></div>`),
    ...v.logged.map(l => `<div class="small">✎ ${esc(fd(l.date))}: ${esc(SCOPE_L[l.type] || l.type)}${l.qty ? ' · ' + num(l.qty) + ' ' + esc(SVCL[l.service] || '') : ''}${isAdmin() && num(l.amount) ? ' · ' + inr(l.amount) : ''}${l.reason ? ' · ' + esc(l.reason) : ''}</div>`)].join('');
  return `<div class="sec"><div><h2>Billing cycle</h2><div class="small mute">${anchor === 1 ? '1st to last day of the month' : `${ord(anchor)} to ${ord(anchor - 1)} of next month`} · quota basis ${basis === 'FOUR_WEEK_BLOCK' ? 'FOUR_WEEK_BLOCK (28 days)' : 'CALENDAR_CYCLE'}${v.window.outside ? ` · quota window ends ${fd(v.window.end)}` : ''}</div></div>${nav}</div>
  <div class="grid g2"><section class="slate"><div class="stats">${counts}</div><p class="small mute" style="margin-top:12px">Counts deliveries approved by the client inside the quota window. Posting date doesn't matter.</p></section>
  <section class="card"><div class="sec"><h3>Spillover log</h3>${isAdmin() ? `<button class="btn ghost sm" data-a="scope" data-cl="${c.id}" data-k="${cy.key}">Scope change</button>` : ''}</div>${spill || '<div class="empty">Nothing spilled over in this cycle.</div>'}</section></div>
  <section class="card" style="margin-top:16px"><div class="sec"><h3>Weeks (Mon–Sun)</h3><span class="small mute">${v.deliveredCount} delivered this cycle</span></div><div class="list">${weeks}</div></section>`;
};
const SCOPE_L = { reduce: 'Scope reduced: amount lowered', rollover: 'Scope reduced: rolled over at ₹0', added: 'Scope added: charged extra', spillover: 'Spillover noted' };
CT.deliverables = c => {
  const ym = ui.mClient, a = ym + '-01', b = monthEnd(ym);
  const mine = list('deliverables').filter(d => d.clientId === c.id && (inRange(d.dueDate, a, b) || (!d.dueDate && ym === ymOf(new Date())))).sort((x, y) => (x.dueDate || '').localeCompare(y.dueDate || ''));
  const box = (title, arr, empty) => `<section class="card"><div class="sec"><h3>${title}</h3><span class="small mute">${arr.filter(d => d.status === 'delivered').length}/${arr.filter(d => !Dv.isScrapped(d)).length} delivered</span></div><div class="list">${arr.map(d => delRow(d, false)).join('') || `<div class="empty">${empty}</div>`}</div></section>`;
  const vids = mine.filter(d => d.type === 'video'), posts = mine.filter(d => d.type === 'post'), other = mine.filter(d => d.type !== 'video' && d.type !== 'post');
  return `<div class="sec">${monthNav('mClient', ym)}${canEditAll() ? `<button class="btn navy" data-a="new-del" data-cl="${c.id}">${ico('plus')}Add deliverable</button>` : ''}</div>
  <div class="grid g2">${box('Videos / reels', vids, 'No videos this month.')}${box('Posts', posts, 'No posts this month.')}${other.length ? box('Photos and services', other, '') : ''}</div>
  <p class="small mute">Listed by the month they're due. “Delivered” means the client approved it, whether or not it's posted yet.</p>`;
};
CT.calendar = c => `<div class="sec"><h2>Content calendar</h2>${monthNav('mClient', ui.mClient)}</div>${calGrid(ui.mClient, c.id)}`;
CT.scripts = c => {
  const mine = list('scripts').filter(s => s.clientId === c.id).sort((x, y) => (y.createdAt || 0) - (x.createdAt || 0));
  return `<div class="sec"><span class="mute">Scripts are for our own shoots. Clients don't see them.</span>${canEditAll() ? `<button class="btn navy" data-a="new-script" data-cl="${c.id}">${ico('plus')}New script</button>` : ''}</div>
  <div class="grid g3">${mine.map(s => { const p = scriptProg(s); return `<a class="card clink" href="#script-${s.id}" style="display:grid;gap:12px"><div class="row between"><span class="ic">${ico('script')}</span>${p.total && p.done === p.total ? chip('done', 'All shot') : `<span class="small b">${p.done}/${p.total} shots</span>`}</div><h3>${esc(s.title || 'Untitled script')}</h3><span class="small mute" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(s.body || 'No notes yet')}</span>${bar(p.done, p.total)}</a>`; }).join('') || '<div class="card empty">No scripts yet.</div>'}</div>`;
};
CT.shoots = c => {
  const all = list('shoots').filter(h => h.clientId === c.id).sort((x, y) => y.date.localeCompare(x.date));
  return `<div class="sec"><span></span>${canEditAll() ? `<button class="btn navy" data-a="new-shoot" data-cl="${c.id}">${ico('plus')}Schedule shoot</button>` : ''}</div><section class="card"><div class="list">${all.map(h => shootRow(h, false)).join('') || '<div class="empty">No shoots yet.</div>'}</div></section>`;
};
CT.meetings = c => {
  const all = list('meetings').filter(m => m.clientId === c.id).sort((x, y) => y.date.localeCompare(x.date));
  return `<div class="sec"><span></span>${canEditAll() ? `<button class="btn navy" data-a="new-meet" data-cl="${c.id}">${ico('plus')}Add meeting</button>` : ''}</div><section class="card"><div class="list">${all.map(m => meetRow(m, false)).join('') || '<div class="empty">No meetings yet.</div>'}</div></section>`;
};
CT.billing = c => {
  if (!isAdmin()) return '';
  const tm = termsOf(c.id), ps = Bl.periodsOf(tm), mine = invs().filter(i => i.clientId === c.id).sort((x, y) => (y.issueDate || '').localeCompare(x.issueDate || '') || (y.number || '').localeCompare(x.number || ''));
  const t = todayS(), rv = Bl.nextReview(tm, t), cy = clientCycle(c.id);
  const per = p => `<div class="li"><div class="grow"><div class="t">${esc(modelLabel(p))}</div><div class="small mute">${fdy(p.from)} → ${p.to ? fdy(p.to) : 'ongoing'}${p.model === 'retainer' ? ' · covers ' + (p.inScope || []).map(k => SVCL[k]).join(', ') : ''}${Object.entries(p.unitRates || {}).filter(([, r]) => num(r)).map(([k, r]) => ` · ${SVCL[k] || k} ${inr(r)}`).join('')}${p.chargeMinimum ? ` · minimum ${num((p.minUnits || {}).videos)} videos` : ''}</div></div><button class="btn ghost sm" data-a="edit-rate" data-cl="${c.id}" data-from="${esc(p.from)}">Edit</button></div>`;
  const overrides = Object.entries(itemRatesOf(c.id)).filter(([id]) => S.deliverables[id]);
  return `<div class="grid g2"><section class="card"><div class="sec"><h3>Rates and revisions</h3><button class="btn navy sm" data-a="edit-rate" data-cl="${c.id}">${ico('plus')}New revision</button></div>
  <div class="list">${ps.map(per).join('') || '<div class="empty">No contract terms yet.</div>'}</div>
  <p class="small mute">Old bills keep the rate that applied on their dates. Cycle ${esc(cy.label)} · bills on ${num(tm.billingDay) ? 'day ' + num(tm.billingDay) : 'the last day'} · due ${num(tm.payDays) ? num(tm.payDays) + ' days later' : 'the same day'}.${rv ? ` Next rate review: ${fdy(rv)}${rv <= t ? ' (due now)' : ''}.` : ''}</p>
  ${overrides.length ? `<p class="small"><b>Per-item rates:</b> ${overrides.map(([id, o]) => `${esc(S.deliverables[id].title)} ${inr(o.rate)}`).join(' · ')}</p>` : ''}</section>
  <section class="card"><div class="sec"><h3>Bills</h3><span class="row"><button class="btn navy sm" data-a="new-bill" data-cl="${c.id}" data-t="${ps.length && periodNow(c.id) && periodNow(c.id).model === 'retainer' ? 'retainer' : ps.length && periodNow(c.id) && periodNow(c.id).model === 'per_unit' ? 'per_unit' : 'custom'}">${ico('plus')}New bill</button></span></div><div class="list">${mine.map(billRow).join('') || '<div class="empty">No bills yet.</div>'}</div></section></div>`;
};

VIEWS.script = r => {
  const s = S.scripts[r.id]; if (!s) return `<div class="card empty">Script not found. <a href="#dashboard">Back</a></div>`;
  const p = scriptProg(s), shoots = list('shoots').filter(h => (h.scriptIds || []).includes(s.id));
  return `<div class="sec"><a href="#c-${s.clientId}-scripts" class="btn ghost sm">${ico('left')}${esc(cName(s.clientId))}</a>${canEditAll() ? `<button class="btn danger sm" data-a="del-script" data-id="${s.id}">Delete script</button>` : '<span class="small mute">View only</span>'}</div>
  <div class="grid g2"><section class="card">
    <div class="fld"><label for="sTitle">Script title</label><input id="sTitle" class="inp" data-c="sfield" data-f="title" data-id="${s.id}" value="${esc(s.title)}"${RO()}></div>
    <div class="fld"><label for="sBody">Script / concept / voice-over</label><textarea id="sBody" style="min-height:260px" data-c="sfield" data-f="body" data-id="${s.id}" placeholder="Write the idea, the hook, the voice-over, music notes…"${RO()}>${esc(s.body)}</textarea><span class="hint">Saves when you tap outside the box.</span></div>
    <div class="small mute">${shoots.length ? 'Used in: ' + shoots.map(h => `<a href="#shoot-${h.id}">${fdw(h.date)} shoot</a>`).join(', ') : 'Not linked to a shoot yet. Link it when you schedule a shoot.'}</div>
  </section>
  <section class="slate"><div class="row between"><h2>Shot list</h2><span class="b">${p.done}/${p.total}</span></div><div style="margin:12px 0 8px">${bar(p.done, p.total)}</div>
    <div class="shots">${(s.shots || []).map((x, i) => `<div class="shot${x.done ? ' done' : ''}"><label class="tick"><input type="checkbox" data-c="tick" data-id="${s.id}" data-i="${i}"${x.done ? ' checked' : ''}${canEditAll() ? '' : ' disabled'} aria-label="Shot ${i + 1} done"><span>${ico('check')}</span></label><input class="shotin" data-c="shottext" data-id="${s.id}" data-i="${i}" value="${esc(x.text)}" aria-label="Shot ${i + 1}"${RO()}>${canEditAll() ? `<button class="x" data-a="del-shot" data-id="${s.id}" data-i="${i}" aria-label="Remove shot">✕</button>` : ''}</div>`).join('') || '<p class="mute">No shots yet. Add the first one below.</p>'}</div>
    ${canEditAll() ? `<form class="addshot" data-id="${s.id}" id="addShot"><input id="newShot" placeholder="Add a shot, e.g. Close-up: product on table" aria-label="New shot"><button class="btn light sm" type="submit">${ico('plus')}Add</button></form>` : ''}
  </section></div>`;
};

VIEWS.shoot = r => {
  const h = S.shoots[r.id]; if (!h) return `<div class="card empty">Shoot not found. <a href="#shoots">All shoots</a></div>`;
  const p = shootProg(h), scripts = (h.scriptIds || []).map(id => S.scripts[id]).filter(Boolean);
  const linked = list('deliverables').filter(d => d.scriptId && (h.scriptIds || []).includes(d.scriptId));
  return `<div class="sec"><a href="#c-${h.clientId}-shoots" class="btn ghost sm">${ico('left')}${esc(cName(h.clientId))}</a><span class="row">${canEditAll() ? `<button class="btn ghost sm" data-a="edit-shoot" data-id="${h.id}">Edit</button>` : ''}</span></div>
  <div class="grid g2"><section class="slate"><span class="small mute">Shoot · ${esc(cName(h.clientId))}</span><h1 style="margin:8px 0">${fdw(h.date)}</h1>
    <p class="b">${h.start ? timeF(h.start) + (h.end ? ' – ' + timeF(h.end) : '') : 'Time not set'}${h.location ? ' · ' + esc(h.location) : ''}</p>
    ${h.crew ? `<p class="small mute">Crew: ${esc(h.crew)}</p>` : ''}${h.notes ? `<p class="small">${esc(h.notes)}</p>` : ''}
    <div class="row" style="margin-top:16px"><a class="btn light sm" href="${esc(shootCal(h))}" target="_blank" rel="noopener">${ico('cal')}Add to Google Calendar</a>${h.status === 'done' ? chip('done', 'Shoot done') : canEditAll() ? `<button class="btn sm out" data-a="finish-shoot" data-id="${h.id}">Mark shoot done</button>` : ''}</div>
    <p class="small mute" style="margin-top:12px">The calendar button opens Google Calendar on ${esc(CAL_ACCOUNT)} with everything filled in. Press Save there.</p></section>
  <section class="card"><div class="sec"><h2>On set</h2><span class="b">${p.done}/${p.total} shots</span></div>${bar(p.done, p.total)}
    ${scripts.map(s => `<div style="margin-top:16px"><div class="row between"><a class="b" href="#script-${s.id}">${esc(s.title)}</a><span class="small mute">${scriptProg(s).done}/${scriptProg(s).total}</span></div>
      <div class="shots light">${(s.shots || []).map((x, i) => `<div class="shot${x.done ? ' done' : ''}"><label class="tick"><input type="checkbox" data-c="tick" data-id="${s.id}" data-i="${i}"${x.done ? ' checked' : ''}${canEditAll() ? '' : ' disabled'} aria-label="${esc(x.text)}"><span>${ico('check')}</span></label><span class="shottxt">${esc(x.text)}</span></div>`).join('') || '<p class="small mute">This script has no shots yet.</p>'}</div></div>`).join('') || '<div class="empty">No scripts linked. Tap Edit to link the scripts you\'re shooting.</div>'}
    ${linked.length ? `<p class="small mute" style="margin-top:16px">When every shot is ticked, the shoot is marked done and these move to Editing: ${linked.map(d => esc(d.title)).join(', ')}.</p>` : ''}</section></div>`;
};

function billRow(i) {
  const st = invStatus(i), bt = Bl.legacyBillType(i);
  const right = Ac.isCredit(i) ? chip('credit', 'Credit Note') : chip(st, st === 'partial' ? inr(invBal(i)) + ' left' : STL[st]);
  return `<a class="li clink" href="#bill-${i.id}"><span class="ic ${bt === 'retainer' ? 'navy' : !i.clientId ? '' : 'dark'}">${ico('bill')}</span><div class="grow"><div class="t">${esc(invWho(i))}</div><div class="small mute">${esc(i.number)} · ${esc(BTYPE_SHORT[bt] || 'Bill')} · ${fd(i.issueDate)}</div></div><div style="text-align:right"><div class="b num"${Ac.isVoid(i) ? ' style="text-decoration:line-through"' : ''}>${inr(Ac.isCredit(i) ? -invTotal(i) : Ac.isVoid(i) ? num(i.total) : invTotal(i))}</div>${right}</div></a>`;
}
const BTYPE_SHORT = { retainer: 'Retainer', per_unit: 'Per item', package: 'Package', flat: 'Flat rate', goodwill: 'Goodwill', lumpsum: 'Lump sum', custom: 'Custom', credit_note: 'Credit note' };

VIEWS.billing = () => {
  const m = money(ui.mMoney), dueB = dueCycleBills(), t = todayS();
  const reviews = clientsActive().map(c => ({ c, rv: Bl.nextReview(termsOf(c.id), t) })).filter(x => x.rv && x.rv <= Dt.addDays(t, 7));
  let list_ = invs().sort((x, y) => (y.issueDate || '').localeCompare(x.issueDate || '') || (y.number || '').localeCompare(x.number || ''));
  if (ui.billFilter === 'open') list_ = list_.filter(i => invBal(i) > 0); else if (ui.billFilter === 'paid') list_ = list_.filter(i => !Ac.isVoid(i) && !Ac.isCredit(i) && invBal(i) <= 0); else if (ui.billFilter === 'void') list_ = list_.filter(i => Ac.isVoid(i) || Ac.isCredit(i));
  const f = (k, l) => `<a href="#" data-a="bfilter" data-k="${k}" class="${ui.billFilter === k ? 'cur' : ''}">${l}</a>`;
  return `<div class="sec"><div><h1>Billing</h1><div class="mute">Bills, payments and what's owed</div></div><div class="row"><button class="btn navy" data-a="new-bill">${ico('plus')}New bill</button><button class="btn ghost" data-a="new-bill" data-t="lumpsum">${ico('plus')}Lump sum received</button><a class="btn ghost" href="#accounts">Accounts</a></div></div>
  <section class="card"><div class="sec"><h2>${fm(ui.mMoney)}</h2>${monthNav('mMoney', ui.mMoney)}</div><div class="stats s4">
   <div class="stat"><span class="small mute">Carried over</span><span class="v">${inr(m.carried)}</span></div><div class="stat"><span class="small mute">New this month</span><span class="v">${inr(m.income + m.unbilled)}</span></div>
   <div class="stat"><span class="small mute">Received</span><span class="v" style="color:var(--ok)">${inr(m.received)}</span></div><div class="stat"><span class="small mute">Balance</span><span class="v" style="color:var(--navy)">${inr(m.balance)}</span></div></div></section>
  ${reviews.length ? `<section class="card" style="margin-top:16px"><div class="sec"><h2>Rate review due</h2></div><div class="list">${reviews.map(({ c, rv }) => `<div class="li"><div class="grow"><div class="t">${esc(c.name)}</div><div class="small mute">Review ${rv <= t ? 'was due' : 'due'} ${fdy(rv)} · now ${esc(modelLabel(periodNow(c.id)))}</div></div><button class="btn ghost sm" data-a="edit-rate" data-cl="${c.id}">New revision</button></div>`).join('')}</div><p class="small mute">Agree the new rate, then add it as a revision from the date it starts. Earlier bills keep the old rate.</p></section>` : ''}
  ${dueB.length ? `<section class="slate" style="margin-top:16px"><div class="row between"><h2>Cycle bills due</h2><button class="btn light sm" data-a="make-all-due">Create all ${dueB.length}</button></div><div class="list" style="margin-top:8px">${dueB.map((d, k) => `<div class="li" style="border-color:rgba(255,255,255,.12)"><div class="grow"><div class="t">${esc(d.client.name)}</div><div class="small mute">${esc(d.cycle.label)} · ${inr(d.total)} · bill date ${fd(d.billDate)}</div></div><button class="btn light sm" data-a="make-due" data-k="${k}">Create bill</button></div>`).join('')}</div></section>` : ''}
  <section class="card" style="margin-top:16px"><nav class="tabs">${f('open', 'Not fully paid')}${f('paid', 'Paid')}${f('void', 'Void / credit')}${f('all', 'All bills')}</nav><div class="list">${list_.map(billRow).join('') || '<div class="empty">No bills here.</div>'}</div></section>`;
};

// Accounts: income and expenses for a month, a financial year or all time, plus CA exports.
function accRange() {
  if (ui.acc === 'fy') { const fy = Dt.financialYear(ui.accM + '-01'); return { a: fy.start, b: fy.end, label: fy.label }; }
  if (ui.acc === 'all') return { a: '2000-01-01', b: '2999-12-31', label: 'All time' };
  return { a: ui.accM + '-01', b: monthEnd(ui.accM), label: fm(ui.accM) };
}
VIEWS.accounts = () => {
  const { a, b, label } = accRange(), s = Ac.summary(invs(), exps(), a, b), t = todayS();
  const ex = exps().filter(e => inRange(e.date, a, b)).sort((x, y) => y.date.localeCompare(x.date));
  const rec = Ac.receivables(invs(), t, invWho);
  const f = (k, l) => `<a href="#" data-a="accmode" data-k="${k}" class="${ui.acc === k ? 'cur' : ''}">${l}</a>`;
  const nav = ui.acc === 'all' ? '' : `<div class="row" style="gap:8px"><button class="iconbtn" data-a="accnav" data-d="-1" aria-label="Previous">${ico('left')}</button><span class="b" style="min-width:128px;text-align:center">${esc(label)}</span><button class="iconbtn" data-a="accnav" data-d="1" aria-label="Next">${ico('right')}</button></div>`;
  const svc = Object.entries(s.byService).filter(([, v]) => v);
  return `<div class="sec"><div><h1>Accounts</h1><div class="mute">Income and expenses · ${esc(label)}</div></div><div class="row"><button class="btn navy" data-a="new-exp">${ico('plus')}Expense</button><button class="btn ghost" data-a="export">${ico('down')}Export for CA</button></div></div>
  <section class="card"><div class="sec"><nav class="tabs" style="margin:0">${f('month', 'Month')}${f('fy', 'Financial year')}${f('all', 'All time')}</nav>${nav}</div>
  <div class="stats s4"><div class="stat"><span class="small mute">Income billed</span><span class="v">${inr(s.income)}</span><span class="small mute">${s.bills} bill${s.bills === 1 ? '' : 's'}${s.credits ? ' · credits ' + inr(s.credits) : ''}</span></div>
  <div class="stat"><span class="small mute">Received</span><span class="v" style="color:var(--ok)">${inr(s.received)}</span><span class="small mute">${s.collectionRate}% collected</span></div>
  <div class="stat"><span class="small mute">Expenses</span><span class="v">${inr(s.expenses)}</span><span class="small mute">${ex.length} entr${ex.length === 1 ? 'y' : 'ies'}</span></div>
  <div class="stat"><span class="small mute">Net (cash)</span><span class="v" style="color:var(--navy)">${inr(s.netCash)}</span><span class="small mute">billed − expenses ${inr(s.netAccrual)}</span></div></div>
  <p class="small mute" style="margin-top:12px">Owed at the start: ${inr(s.opening)} · owed at the end: ${inr(s.closing)}${s.adjustments.discount ? ' · discounts ' + inr(s.adjustments.discount) : ''}${s.adjustments.goodwill ? ' · goodwill ' + inr(s.adjustments.goodwill) : ''}${s.adjustments.tax ? ' · GST ' + inr(s.adjustments.tax) : ''}</p></section>
  <div class="grid g2" style="margin-top:16px">
  <section class="card"><div class="sec"><h3>Income by service</h3></div><table class="itab"><tbody>${svc.map(([k, v]) => `<tr><td>${esc(SVCL[k] || k)}</td><td class="num">${inr(v)}</td></tr>`).join('') || '<tr><td class="mute">Nothing billed.</td><td></td></tr>'}</tbody></table></section>
  <section class="card"><div class="sec"><h3>Expenses by head</h3></div><table class="itab"><tbody>${Object.entries(s.byHead).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="num">${inr(v)}</td></tr>`).join('') || '<tr><td class="mute">No expenses.</td><td></td></tr>'}</tbody></table></section></div>
  <section class="card" style="margin-top:16px"><div class="sec"><h3>Expenses</h3><button class="btn ghost sm" data-a="new-exp">${ico('plus')}Add</button></div><div class="list">${ex.map(e => `<a href="#" class="li clink" data-a="edit-exp" data-id="${e.id}"><span class="ic">${ico('money')}</span><div class="grow"><div class="t">${esc(e.description || e.head)}</div><div class="small mute">${fdy(e.date)} · ${esc(e.head || 'Other')}${e.vendor ? ' · ' + esc(e.vendor) : ''}${e.mode ? ' · ' + esc(e.mode) : ''}${e.void ? ' · void' : ''}</div></div><span class="b num"${e.void ? ' style="text-decoration:line-through"' : ''}>${inr(e.amount)}</span></a>`).join('') || '<div class="empty">No expenses in this period.</div>'}</div></section>
  <section class="card" style="margin-top:16px"><div class="sec"><h3>Receivables</h3><span class="small mute">${inr(rec.reduce((x, r) => x + r.balance, 0))} owed today</span></div><div class="list">${rec.map(r => `<a class="li clink" href="#bill-${r.id}"><div class="grow"><div class="t">${esc(r.party)}</div><div class="small mute">${esc(r.number)} · due ${fd(r.dueDate)}${r.overdueDays ? ` · ${r.overdueDays} days late` : ''}</div></div><div style="text-align:right"><div class="b num">${inr(r.balance)}</div>${chip(r.status, STL[r.status])}</div></a>`).join('') || '<div class="empty">Nothing owed. 🎉</div>'}</div></section>`;
};

VIEWS.bill = r => {
  const i = S.fin_invoices[r.id]; if (!i) return `<div class="card empty">Bill not found. <a href="#billing">Billing</a></div>`;
  const st = invStatus(i), bz = biz(), T = Bl.billTotals(i), bf = Ac.broughtForward(i, invs()), all = invs();
  const credits = all.filter(c => Ac.isCredit(c) && c.against === i.id && !Ac.isVoid(c));
  const inScope = (i.items || []).filter(x => x.kind !== 'carry' && x.scope !== 'out'), extra = (i.items || []).filter(x => x.kind !== 'carry' && x.scope === 'out');
  const rows = arr => arr.map(x => `<tr><td>${esc(x.desc)}${x.included ? ' <span class="small mute">(included)</span>' : ''}</td><td class="num">${num(x.qty)}</td><td class="num">${x.included ? '—' : inr(x.rate)}</td><td class="num">${inr(Bl.lineAmount(x))}</td></tr>`).join('');
  const table = (h, arr) => arr.length ? `<div class="small mute b" style="margin-top:12px">${h}</div><table class="itab"><thead><tr><th>Description</th><th class="num">Qty</th><th class="num">Rate</th><th class="num">Amount</th></tr></thead><tbody>${rows(arr)}</tbody></table>` : '';
  const line = (l, v, cls = '') => `<div class="${cls}"><span>${l}</span><b class="num">${v}</b></div>`;
  const stale = !Ac.isVoid(i) && billStale(i);
  const carryBox = !Ac.isVoid(i) && !Ac.isCredit(i) && invBal(i) > 0 && (invPaid(i) > 0 || i.carry || (i.dueDate && i.dueDate < todayS())) ? `<section class="card"><h3>Balance left</h3><p class="small mute">${inr(invBal(i))} is still due. ${i.carry ? (i.carry.mode === 'next' ? (i.carry.toBill && S.fin_invoices[i.carry.toBill] ? `Carried to <a href="#bill-${i.carry.toBill}">${esc(S.fin_invoices[i.carry.toBill].number)}</a>.` : 'Will be added to the next cycle bill.') : `To be settled by ${fdy(i.carry.settleBy)} (this cycle).`) : 'Choose how to handle it:'}</p><div class="row"><button class="btn ${i.carry && i.carry.mode === 'settle' ? 'navy' : 'ghost'} sm" data-a="carry" data-id="${i.id}" data-m="settle">Settle this cycle</button>${i.clientId ? `<button class="btn ${i.carry && i.carry.mode === 'next' ? 'navy' : 'ghost'} sm" data-a="carry" data-id="${i.id}" data-m="next">Carry to next cycle</button>` : ''}</div></section>` : '';
  return `<div class="sec noprint"><a href="#billing" class="btn ghost sm">${ico('left')}Billing</a><span class="row">${Ac.isVoid(i) ? `<button class="btn ghost sm" data-a="unvoid-bill" data-id="${i.id}">Restore</button><button class="btn danger sm" data-a="del-bill" data-id="${i.id}">Delete</button>` : `<button class="btn ghost sm" data-a="edit-bill" data-id="${i.id}">Edit</button>${Ac.isCredit(i) ? '' : `<button class="btn ghost sm" data-a="credit-note" data-id="${i.id}">Credit note</button>`}<button class="btn danger sm" data-a="void-bill" data-id="${i.id}">Void</button>`}</span></div>
  ${stale ? `<div class="card noprint" style="margin-bottom:12px"><div class="row between"><span class="small">Deliveries or scope for this cycle changed after this bill was made.</span><button class="btn navy sm" data-a="rebuild-bill" data-id="${i.id}">Update bill</button></div></div>` : ''}
  <div class="grid g2"><section class="card billdoc">
    <div class="billtop"><span class="chip" style="background:var(--brand);border-radius:14px;padding:8px 12px"><img src="logo.png" alt="The Kinetic Loom" width="420" height="250" style="height:56px;width:auto;display:block"></span><div style="text-align:right"><div class="big" style="font-size:40px">${Ac.isCredit(i) ? 'Credit Note' : 'Bill'}</div><div class="b">${esc(i.number)}</div><div class="small mute">Bill Date ${fdy(i.issueDate)}<br>Due Date ${fdy(i.dueDate)}${i.generatedAt ? `<br>Generated On ${fdy(i.generatedAt.slice(0, 10))}` : ''}</div></div></div>
    ${Ac.isVoid(i) ? `<p class="b" style="color:var(--bad)">VOID${i.voidReason ? ': ' + esc(i.voidReason) : ''}</p>` : ''}
    <div class="two" style="margin:20px 0"><div><div class="small mute">Billed By</div><div class="b">${esc(bz.name || 'The Kinetic Loom')}</div><div class="small" style="white-space:pre-line">${esc(bz.address || '')}</div>${bz.phone ? `<div class="small">${esc(bz.phone)}</div>` : ''}${T.tax && bz.gstin ? `<div class="small">GSTIN ${esc(bz.gstin)}</div>` : ''}</div><div><div class="small mute">Billed To</div><div class="b">${esc(invWho(i))}</div>${!i.clientId && i.customer && i.customer.address ? `<div class="small" style="white-space:pre-line">${esc(i.customer.address)}</div>` : ''}${invPhone(i) ? `<div class="small">${esc(invPhone(i))}</div>` : ''}${i.cycleKey && i.clientId ? `<div class="small mute">Cycle ${esc(Dt.makeCycle(i.cycleKey, anchorOf(i.clientId)).label)}</div>` : i.period ? `<div class="small mute">For ${fm(i.period)}</div>` : ''}${Ac.isCredit(i) && S.fin_invoices[i.against] ? `<div class="small mute">Against <a href="#bill-${i.against}">${esc(S.fin_invoices[i.against].number)}</a></div>` : ''}</div></div>
    ${table(extra.length ? 'Service Items' : 'Bill Items', inScope)}${table('Extra Work', extra)}
    <div class="tot">${T.subtotal !== T.total ? line('Subtotal', inr(T.subtotal)) : ''}${(i.adjustments || []).map(a => line(esc(a.label || 'Adjustment'), inr(a.amount))).join('')}${T.goodwill ? line(i.billType === 'goodwill' ? 'Goodwill Adjustment' : 'Bundle Adjustment', inr(T.goodwill)) : ''}${T.tax ? line(`GST (${num(i.tax.rate)}%)`, inr(T.tax)) : ''}
      ${line('Bill Total', inr(T.total))}${i.billType === 'goodwill' ? line('Standard Value', inr(T.reference)) : ''}${credits.map(c => line('Credit ' + esc(c.number), '−' + inr(invTotal(c)))).join('')}${line('Amount Paid', inr(invPaid(i)))}
      ${bf.map(x => line('Brought Forward ' + esc(x.number), inr(x.balance))).join('')}
      ${line('Amount Due', inr(bf.length ? invDue(i) : invBal(i)), 'bal')}</div>
    ${bz.upi ? `<p class="small">Pay by UPI: <b>${esc(bz.upi)}</b></p>` : ''}${i.notes ? `<p class="small" style="white-space:pre-line">${esc(i.notes)}</p>` : ''}${bz.note ? `<p class="small mute">${esc(bz.note)}</p>` : ''}
  </section>
  <div class="grid noprint" style="align-content:start">
    <section class="slate"><div class="row between"><h2>Send</h2>${chip(st, STL[st])}</div><p class="small mute">On a phone, “Send on WhatsApp” opens the share menu with the bill picture attached. Pick WhatsApp, then the client.</p>
      <div class="row" style="margin-top:12px"><button class="btn light" data-a="share-bill" data-id="${i.id}">${ico('wa')}Send on WhatsApp</button><button class="btn sm out" data-a="save-bill" data-id="${i.id}">${ico('down')}Save picture</button><button class="btn sm out" data-a="print">${ico('print')}PDF / print</button></div>${i.sentAt ? `<p class="small mute" style="margin-top:8px">Shared ${fdy(i.sentAt.slice(0, 10))}</p>` : ''}</section>
    ${Ac.isCredit(i) || Ac.isVoid(i) ? '' : `<section class="card"><div class="sec"><h3>Payments</h3><button class="btn navy sm" data-a="add-pay" data-id="${i.id}">${ico('plus')}Record payment</button></div>
      <div class="list">${(i.payments || []).map(p => `<div class="li"><span class="ic">${ico('money')}</span><div class="grow"><div class="t num" style="text-align:left">${inr(p.amount)}</div><div class="small mute">${fdy(p.date)} · ${esc(p.method || '')}${p.viaBill && S.fin_invoices[p.viaBill] ? ' · via ' + esc(S.fin_invoices[p.viaBill].number) : ''}${p.note ? ' · ' + esc(p.note) : ''}</div></div><button class="btn ghost sm" data-a="del-pay" data-id="${i.id}" data-p="${esc(p.id)}">Remove</button></div>`).join('') || '<div class="empty">No payments recorded yet.</div>'}</div></section>`}
    ${carryBox}
    <section class="card"><h3>History</h3><div class="list">${[...(i.history || [])].reverse().slice(0, 12).map(h => `<div class="small">${esc(fdy(String(h.at).slice(0, 10)))} ${esc(String(h.at).slice(11, 16))} · ${esc(h.action)}${h.by ? ' by ' + esc(h.by) : ''}${h.prevTotal != null && h.prevTotal !== h.total ? ` · ${inr(h.prevTotal)} → ${inr(h.total)}` : ''}${h.note ? ' · ' + esc(h.note) : ''}</div>`).join('') || '<div class="small mute">No changes recorded.</div>'}</div></section>
  </div></div>`;
};

VIEWS.admin = () => {
  const all = list('clients').sort((a, b) => (a.name || '').localeCompare(b.name || '')), bz = biz(); void S.fin_terms;
  const users = list('users').sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  return `<div class="sec"><div><h1>Admin</h1><div class="mute">Clients, contract terms, team and business details</div></div><button class="btn navy" data-a="new-client">${ico('plus')}Add client</button></div>
  <div class="grid g2"><section class="card"><h2>Clients</h2><div class="list" style="margin-top:8px">${all.map(c => { const tm = S.fin_terms[c.id] || {}; return `<div class="li"><span class="sw" style="width:16px;height:16px;background:${esc(c.color || '#001C55')}"></span><div class="grow"><a class="t clink" href="#c-${c.id}">${esc(c.name)}</a><div class="small mute">${esc(modelLabel(periodNow(c.id)))} · quota ${num(c.targets && c.targets.videos)} videos, ${num(c.targets && c.targets.posts)} posts${c.active === false ? ' · archived' : ''}</div></div><button class="btn ghost sm" data-a="edit-client" data-id="${c.id}">Edit</button></div>`; }).join('') || '<div class="empty">No clients yet. Tap “Add client”.</div>'}</div></section>
  <div class="grid" style="align-content:start">
  <section class="card"><div class="sec"><h2>Business details</h2><button class="btn ghost sm" data-a="edit-biz">Edit</button></div><p class="b" style="margin:0">${esc(bz.name || 'The Kinetic Loom')}</p><p class="small" style="white-space:pre-line;margin:4px 0">${esc(bz.address || 'Address not added yet')}</p><p class="small mute">Bill numbers start with ${esc(bz.prefix || 'TKL')}. Shown on every bill.</p></section>
  <section class="card"><div class="sec"><h2>Team logins</h2><button class="btn ghost sm" data-a="new-user">${ico('plus')}Add login</button></div><div class="list">${users.map(u => `<div class="li"><span class="ic">${ico('user')}</span><div class="grow"><div class="t">${esc(u.name || 'Unnamed')}${u.id === ME.uid ? ' (you)' : ''}</div><div class="small mute">${esc(u.email || '')} · ${u.role === 'admin' ? 'Partner: sees everything' : 'Team: deliverables only, no money'}</div></div><button class="btn ghost sm" data-a="edit-user" data-id="${u.id}">Edit</button></div>`).join('') || '<div class="empty">No logins listed.</div>'}</div><p class="small mute">To add a person: create their email and password in Firebase first (see the launch guide), ask them to sign in once, then add them here with the code their screen shows.</p></section>
  <section class="card"><h2>Backup</h2><p class="small mute">Download a copy of everything (clients, scripts, shoots, bills) once a month and keep it in Google Drive.</p><button class="btn ghost" data-a="backup">${ico('down')}Download backup</button></section>
  <section class="card"><h2>Import data</h2><p class="small mute">Load a data file (for example the client list Claude prepares for you, or a backup). Items with the same ID are replaced; everything else stays.</p><label class="btn ghost" for="importFile">${ico('down')}Choose data file</label><input type="file" id="importFile" accept=".json,application/json" data-c="import" hidden></section>
  <section class="card"><h2>Start fresh</h2><p class="small mute">Removes every client, deliverable, script, shoot, bill, expense and contract so you can re-enter or import clean data. Logins and business details stay.</p><button class="btn danger sm" data-a="erase-all">Erase all data</button></section>
  </div></div>`;
};

/* ---------- forms ---------- */
const clientOpts = () => clientsActive().map(c => [c.id, c.name]);
// Asks once before marking Delivered (= approved by the client), then records the delivery date.
function confirmDelivered(d, onYes, onNo) {
  openModal(`<h3>Mark “${esc(d.title || 'this item')}” as delivered?</h3><p class="small mute">Delivered means the client has approved it, even if it isn't posted yet. The delivery date is recorded and billing and accounts update.</p>
  <div class="fld"><label for="dvDate">Delivery date</label><input id="dvDate" type="date" value="${esc(!d.id && Dt.isDate(d.dueDate) && d.dueDate < todayS() ? d.dueDate : todayS())}"><span class="hint">${!d.id && Dt.isDate(d.dueDate) && d.dueDate < todayS() ? 'The due date, because this is a new entry for past work.' : 'Today by default.'} Change it if it was approved on another day.</span></div>
  <div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn ghost" id="dvNo">Cancel</button><button class="btn navy" id="dvYes">Yes, delivered</button></div>`);
  $('#dvNo').onclick = () => { closeModal(); onNo && onNo(); };
  $('#dvYes').onclick = () => { const v = $('#dvDate').value; closeModal(); onYes(Dt.isDate(v) ? v : todayS()); };
}
const cycleOfFor = cid => s => Dt.cycleFor(s, anchorOf(cid));
function setDelStatus(d, status, onCancel) {
  if (status === 'delivered' && d.status !== 'delivered') {
    confirmDelivered(d, date => { if (patchDel(d.id, Dv.statusPatch(d, 'delivered', { date, by: who(), cycleOf: cycleOfFor(d.clientId) }))) { toast('Delivered ' + fd(date)); reconcileSoon(); } }, onCancel || (() => render()));
    return;
  }
  if (patchDel(d.id, Dv.statusPatch(d, status, { by: who() }))) { toast(DSTATL[status]); reconcileSoon(); }
}
function delForm(d, preset = {}) {
  d = d || {};
  if (!d.id && !canEditAll()) { toast('Only partners can add deliverables'); return; }
  if (!clientsActive().length) { toast(isAdmin() ? 'Add a client first (Admin)' : 'Ask a partner to add a client first'); return; }
  const cl = d.clientId || preset.clientId || (route().v === 'c' ? route().id : '') || clientsActive()[0].id;
  const logList = (d.deliveryLog || []).slice(-6).reverse().map(l => `<div class="small mute">${esc(String(l.at).slice(0, 10))} · ${esc(l.action)}${l.date ? ' ' + esc(fd(l.date)) : ''}${l.by ? ' by ' + esc(l.by) : ''}${l.reason ? ' · ' + esc(l.reason) : ''}</div>`).join('');
  const extra = logList ? `<div class="fld"><label>Delivery log</label>${logList}</div>` : '';
  // Team logins: status, name and dates only.
  if (!canEditAll()) {
    form({ title: 'Update deliverable', extra, fields: [
      { k: 'title', label: 'Name', value: d.title, req: true },
      { k: 'status', label: 'Status', type: 'select', options: DSTAT, value: d.status || 'planned' },
      { k: 'dueDate', label: 'Due to client', type: 'date', value: d.dueDate || '', half: true },
      { k: 'deliveredAt', label: 'Delivered on', type: 'date', value: d.deliveredAt || '', half: true, hint: 'Only for delivered items. Changes are logged.' }
    ], save: v => saveDel(d, v) });
    return;
  }
  const scripts = list('scripts').filter(s => s.clientId === cl).map(s => [s.id, s.title]);
  const ov = d.id ? itemRatesOf(cl)[d.id] : null;
  form({
    title: d.id ? 'Edit deliverable' : 'New deliverable', extra, fields: [
      { k: 'clientId', label: 'Client', type: 'select', options: clientOpts(), value: cl },
      { k: 'type', label: 'Type', type: 'select', options: DTYPE, value: d.type || 'video', half: true },
      { k: 'status', label: 'Status', type: 'select', options: DSTAT, value: d.status || 'planned', half: true },
      { k: 'title', label: 'Title', value: d.title, req: true, ph: 'e.g. Diwali offer reel…' },
      { k: 'dueDate', label: 'Due to client', type: 'date', value: d.dueDate || preset.dueDate || todayS(), half: true },
      { k: 'postDate', label: 'Goes live on Instagram', type: 'date', value: d.postDate || preset.postDate || '', half: true },
      ...(d.status === 'delivered' ? [{ k: 'deliveredAt', label: 'Delivered on (client approved)', type: 'date', value: d.deliveredAt || '', hint: 'Correct only if needed. Every change is logged.' }] : []),
      { k: 'billable', label: 'Billing', type: 'select', options: Bl.BILLABLE, value: Bl.billableOf(d), hint: 'In scope = covered by the retainer or counted at the per-item rate. Charge extra = billed separately. No charge = ₹0 (rollover, package, goodwill).', half: true },
      { k: 'rate', label: 'Rate for this item (₹, optional)', type: 'number', value: ov ? ov.rate : '', hint: 'Leave empty to use the contract rate.', half: true },
      { k: 'scriptId', label: 'Script (optional)', type: 'select', options: [['', 'No script'], ...scripts], value: d.scriptId || '', hint: 'When that shoot is done, this moves to Editing.' },
      { k: 'link', label: 'File link (optional)', type: 'url', value: d.link, ph: 'https://drive.google.com/…' },
      { k: 'notes', label: 'Notes', type: 'textarea', value: d.notes }
    ],
    save: v => {
      if (v.link && !safeUrl(v.link)) { $('#fErr').textContent = 'File link must start with https://'; return false; }
      if (v.scriptId && (!S.scripts[v.scriptId] || S.scripts[v.scriptId].clientId !== v.clientId)) v.scriptId = '';
      const rate = v.rate; delete v.rate; delete v.billing;
      return saveDel(d, v, id => {
        const rates = { ...itemRatesOf(v.clientId) };
        if (rate === '' || rate == null) { if (rates[id]) { delete rates[id]; put('fin_terms', v.clientId, { ...termsOf(v.clientId), itemRates: rates }); } }
        else if (!rates[id] || num(rates[id].rate) !== num(rate)) { rates[id] = { rate: num(rate), at: todayS() }; put('fin_terms', v.clientId, { ...termsOf(v.clientId), itemRates: rates }); }
      });
    },
    onDelete: d.id ? () => confirmBox('Delete this deliverable?', 'Delete', () => { del('deliverables', d.id); reconcileSoon(); toast('Deleted'); }) : null
  });
  $('#f_clientId').addEventListener('change', e => { $('#f_scriptId').innerHTML = [['', 'No script'], ...list('scripts').filter(s => s.clientId === e.target.value).map(s => [s.id, s.title || 'Untitled'])].map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join(''); });
}
// Saves a deliverable form. Turning it Delivered asks for confirmation first; a changed delivery date is logged.
function saveDel(d, v, after) {
  const newStatus = v.status, deliveredAt = v.deliveredAt; delete v.deliveredAt;
  const cl = v.clientId || d.clientId, cycleOf = cycleOfFor(cl);
  const finish = (statusP) => {
    let body = { ...v, ...(statusP || {}) };
    if (!statusP && d.status === 'delivered' && newStatus === 'delivered' && Dt.isDate(deliveredAt) && deliveredAt !== d.deliveredAt) body = { ...body, ...Dv.correctDeliveryDate(d, deliveredAt, { by: who(), cycleOf, reason: 'Corrected in form' }) };
    if (d.id) { if (!patchDel(d.id, body)) return; after && after(d.id); }
    else { const id = add('deliverables', { ...body, ...stamp() }); after && after(id); }
    reconcileSoon(); toast('Saved');
  };
  if (newStatus === 'delivered' && d.status !== 'delivered') {
    setTimeout(() => confirmDelivered({ ...d, ...v }, date => finish(Dv.statusPatch({ ...d, status: d.status || 'planned' }, 'delivered', { date, by: who(), cycleOf }))), 0);
    return; // the form closes; the confirmation opens next
  }
  finish(newStatus !== d.status && d.id ? Dv.statusPatch(d, newStatus, { by: who() }) : null);
}
function meetForm(m, preset = {}) {
  m = m || {};
  if (!canEditAll()) { toast('Only partners can change meetings'); return; }
  if (!clientsActive().length) { toast('Add a client first (Admin)'); return; }
  const cl = m.clientId || preset.clientId || (route().v === 'c' ? route().id : '') || clientsActive()[0].id;
  form({
    title: m.id ? 'Edit meeting' : 'Add a client meeting', fields: [
      { k: 'clientId', label: 'Client', type: 'select', options: clientOpts(), value: cl },
      { k: 'title', label: 'What it is about', value: m.title, ph: 'Monthly review, new campaign…' },
      { k: 'date', label: 'Date', type: 'date', value: m.date || preset.date || todayS(), req: true },
      { k: 'start', label: 'Start time', type: 'time', value: m.start || (m.id ? '' : '11:00'), half: true },
      { k: 'end', label: 'End time', type: 'time', value: m.end || (m.id ? '' : '12:00'), half: true },
      { k: 'place', label: 'Place or call link', value: m.place, ph: 'Client office, Google Meet…' },
      { k: 'attendees', label: 'Who is attending', value: m.attendees },
      ...(m.id ? [{ k: 'status', label: 'Status', type: 'select', options: MSTAT, value: m.status || 'planned' }] : []),
      { k: 'notes', label: 'Notes', type: 'textarea', value: m.notes, ph: 'Agenda, decisions, next steps…' }
    ],
    save: v => {
      if (m.id) { patch('meetings', m.id, { ...v, ...stamp() }); toast('Meeting updated'); }
      else { add('meetings', { ...v, status: 'planned', ...stamp() }); toast('Meeting added'); }
    },
    onDelete: m.id ? () => confirmBox('Delete this meeting?', 'Delete', () => del('meetings', m.id)) : null
  });
}
function shootForm(h, preset = {}) {
  h = h || {};
  if (!canEditAll()) { toast('Only partners can change shoots'); return; }
  if (!clientsActive().length) { toast('Add a client first (Admin)'); return; }
  const cl = h.clientId || preset.clientId || (route().v === 'c' ? route().id : '') || clientsActive()[0].id;
  const scripts = list('scripts').filter(s => s.clientId === cl).map(s => [s.id, s.title || 'Untitled']);
  form({
    title: h.id ? 'Edit shoot' : 'Schedule a shoot', fields: [
      { k: 'clientId', label: 'Client', type: 'select', options: clientOpts(), value: cl },
      { k: 'date', label: 'Date', type: 'date', value: h.date || preset.date || todayS(), req: true },
      { k: 'start', label: 'Start time', type: 'time', value: h.start || '09:00', half: true },
      { k: 'end', label: 'End time', type: 'time', value: h.end || '13:00', half: true },
      { k: 'location', label: 'Location', value: h.location, ph: 'Studio, client office…' },
      { k: 'crew', label: 'Crew', value: h.crew, ph: 'Who is coming…' },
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
const MODEL_OPTS = [['retainer', 'Retainer (fixed amount each cycle)'], ['per_unit', 'Per video / per item'], ['flex', 'Free flow (no fixed rate)']];
const rateFields = (p, isNew) => [
  { k: 'model', label: 'How they pay', type: 'select', options: MODEL_OPTS, value: p.model || 'retainer' },
  { k: 'retainerAmount', label: 'Retainer amount (₹ per cycle)', type: 'number', value: p.retainerAmount ?? '', half: true },
  { k: 'retainerService', label: 'Retainer counts as', type: 'select', options: SVC, value: p.retainerService || 'social_media_management', half: true },
  { k: 'inScope', label: 'Covered by the retainer (anything else is billed as extra)', type: 'checks', options: SVC.filter(([k]) => k !== 'custom'), value: p.inScope || ['videos', 'posts'] },
  { k: 'r_videos', label: 'Rate per video (₹)', type: 'number', value: (p.unitRates || {}).videos ?? (isNew ? num(biz().defaultVideoRate) || 3500 : ''), half: true },
  { k: 'r_photos', label: 'Rate for photos (₹ per set)', type: 'number', value: (p.unitRates || {}).photos ?? '', half: true },
  { k: 'r_posts', label: 'Rate per post (₹)', type: 'number', value: (p.unitRates || {}).posts ?? '', half: true },
  { k: 'r_other', label: 'Rate for other services (₹)', type: 'number', value: (p.unitRates || {}).custom ?? '', half: true },
  { k: 'minVideos', label: 'Minimum videos per cycle', type: 'number', value: (p.minUnits || {}).videos ?? '', half: true },
  { k: 'chargeMinimum', label: 'Charge the minimum even if fewer are delivered?', type: 'select', options: [['no', 'No'], ['yes', 'Yes']], value: p.chargeMinimum ? 'yes' : 'no', half: true },
  { k: 'description', label: 'Line shown on the bill', value: p.description || 'Monthly retainer: social media content and management' }
];
const readRate = v => ({ model: v.model, retainerAmount: num(v.retainerAmount), retainerService: v.retainerService, inScope: v.inScope || [], unitRates: { videos: num(v.r_videos), photos: num(v.r_photos), posts: num(v.r_posts), custom: num(v.r_other) }, minUnits: v.model === 'per_unit' ? { videos: num(v.minVideos) } : {}, chargeMinimum: v.model === 'per_unit' && v.chargeMinimum === 'yes', description: v.description });
function clientForm(c) {
  c = c || {}; const tm = (c.id && S.fin_terms[c.id]) || {}, cyc = tm.cycle || {}, rv = tm.review || {};
  form({
    title: c.id ? 'Edit client' : 'New client', fields: [
      { k: 'name', label: 'Client / brand name', value: c.name, req: true, hint: 'Saved in capitals, like FUSE.' },
      { k: 'contact', label: 'Contact person', value: c.contact, half: true },
      { k: 'phone', label: 'WhatsApp number', type: 'tel', value: c.phone, half: true, ph: '98xxxxxxxx' },
      { k: 'instagram', label: 'Instagram handle', value: c.instagram, ph: 'brandname…', half: true },
      { k: 'color', label: 'Colour tag', type: 'select', options: COLORS, value: c.color || '#001C55', half: true },
      { k: 'address', label: 'Billing address (optional)', type: 'textarea', value: c.address },
      { k: 'tv', label: 'Videos per cycle (quota)', type: 'number', value: c.targets ? c.targets.videos : '', half: true },
      { k: 'tp', label: 'Posts per cycle (quota)', type: 'number', value: c.targets ? c.targets.posts : '', half: true },
      { k: 'tph', label: 'Photo sets per cycle (quota)', type: 'number', value: c.targets ? c.targets.photos : '', half: true },
      { k: 'anchorDay', label: 'Cycle starts on day', type: 'number', value: cyc.anchorDay || 1, half: true, hint: '1 = 1st to last day of the month. 15 = 15th to 14th.' },
      { k: 'quotaBasis', label: 'Monthly quota covers', type: 'select', options: [['CALENDAR_CYCLE', 'The whole cycle (CALENDAR_CYCLE)'], ['FOUR_WEEK_BLOCK', 'A 4-week block of 28 days (FOUR_WEEK_BLOCK)']], value: Bl.quotaBasisOf(tm) },
      { k: 'billingDay', label: 'Bill on day (1–28, 0 = cycle end)', type: 'number', value: tm.billingDay ?? 25, half: true },
      { k: 'payDays', label: 'Payment due after (days)', type: 'number', value: tm.payDays ?? 0, half: true },
      { k: 'reviewEvery', label: 'Rate review every (days, optional)', type: 'number', value: rv.everyDays || '', half: true, hint: '30 = monthly, 90 = every 3 months.' },
      { k: 'reviewDates', label: 'Or review on dates (optional)', value: (rv.dates || []).join(', '), half: true, ph: '2027-03-01, 2027-09-01' },
      ...(c.id ? [] : [{ k: 'from', label: 'Contract starts', type: 'date', value: todayS() }, ...rateFields({}, true)]),
      { k: 'active', label: 'Status', type: 'select', options: [['yes', 'Active'], ['no', 'Archived (hidden from menu)']], value: c.active === false ? 'no' : 'yes' }
    ],
    extra: c.id ? `<p class="small mute">Rates live under the client's Billing tab → Rates and revisions.</p>` : '',
    save: v => {
      const data = { name: v.name.toUpperCase(), contact: v.contact, phone: v.phone, instagram: v.instagram.replace(/^@/, ''), color: v.color, address: v.address, targets: { videos: num(v.tv), posts: num(v.tp), photos: num(v.tph) }, active: v.active !== 'no' };
      const dates = String(v.reviewDates || '').split(/[\s,]+/).filter(Dt.isDate);
      const base = { ...tm, billingDay: Math.min(28, Math.max(0, num(v.billingDay))), payDays: Math.max(0, num(v.payDays)), cycle: { anchorDay: Dt.clampAnchor(v.anchorDay), quotaBasis: v.quotaBasis }, review: { everyDays: Math.max(0, num(v.reviewEvery)), dates } };
      if (!c.id) {
        const p = { ...readRate(v), from: Dt.isDate(v.from) ? v.from : todayS() };
        if (p.model === 'retainer' && !p.retainerAmount) { $('#fErr').textContent = 'Enter the retainer amount, or choose another way they pay.'; return false; }
        base.rates = Bl.addRevision({ rates: [] }, p); base.model = p.model;
      }
      let id = c.id;
      if (id) patch('clients', id, data); else id = add('clients', data);
      put('fin_terms', id, base);
      toast('Client saved');
    }
  });
}
// Add or edit one rate period (revision). Earlier bills keep their own rates.
function rateForm(cid, from) {
  const tm = termsOf(cid), p = from ? (Bl.periodsOf(tm).find(x => x.from === from) || {}) : {};
  form({
    title: from ? 'Edit rates' : 'New rate revision', fields: [
      { k: 'from', label: 'Effective from', type: 'date', value: p.from || todayS(), req: true, half: true },
      { k: 'to', label: 'Ends on (optional)', type: 'date', value: p.to || '', half: true, hint: 'Leave empty if it runs until the next revision.' },
      ...rateFields(from ? p : { ...(periodNow(cid) || {}) }, !from)
    ],
    save: v => {
      if (!Dt.isDate(v.from)) { $('#fErr').textContent = 'Pick the date the new rates start.'; return false; }
      const np = { ...readRate(v), from: v.from, to: Dt.isDate(v.to) ? v.to : '', id: p.id };
      if (np.model === 'retainer' && !np.retainerAmount) { $('#fErr').textContent = 'Enter the retainer amount.'; return false; }
      const rates = Bl.addRevision(tm, np, from);
      put('fin_terms', cid, { ...tm, rates, model: (Bl.periodAt({ rates }, todayS()) || np).model });
      reconcileSoon(); toast('Rates saved');
    },
    onDelete: from && Bl.periodsOf(tm).length > 1 ? () => confirmBox('Delete this rate period?', 'Delete', () => { put('fin_terms', cid, { ...tm, rates: Bl.removeRevision(tm, from) }); reconcileSoon(); }) : null
  });
}
// Scope change for a client's cycle: reduce the amount, roll over +N at ₹0, or note added work.
function scopeForm(cid, cycleKey) {
  const cy = Dt.makeCycle(cycleKey, anchorOf(cid)), next = Dt.shiftCycle(cy, 1);
  form({
    title: 'Scope change · ' + cy.label, fields: [
      { k: 'type', label: 'What happened', type: 'select', options: [['reduce', 'Fewer delivered: lower this cycle\'s bill'], ['rollover', 'Fewer delivered: add them next cycle at ₹0'], ['added', 'More delivered: charge extra (note only)']], value: 'reduce' },
      { k: 'service', label: 'Item', type: 'select', options: SVC, value: 'videos', half: true },
      { k: 'qty', label: 'How many', type: 'number', value: 1, half: true },
      { k: 'amount', label: 'Reduce the bill by (₹)', type: 'number', value: '', hint: 'Only for “lower this cycle\'s bill”.' },
      { k: 'reason', label: 'Reason', value: '' }
    ],
    save: v => {
      if (v.type === 'reduce' && !(num(v.amount) > 0)) { $('#fErr').textContent = 'Enter how much to reduce the bill by.'; return false; }
      add('fin_scope', { clientId: cid, cycleKey: cy.key, toCycle: v.type === 'rollover' ? next.key : '', type: v.type, service: v.service, qty: num(v.qty), amount: v.type === 'reduce' ? num(v.amount) : 0, reason: v.reason, date: todayS(), by: who() });
      if (v.type === 'rollover') { const type = { videos: 'video', posts: 'post', photos: 'photo' }[v.service] || v.service; Dv.rolloverDocs({ clientId: cid, type, n: num(v.qty), cycle: next, reason: v.reason }).forEach(doc => add('deliverables', { ...doc, ...stamp() })); }
      if (v.type === 'added') toast('Noted. Mark the extra deliverables as “Charge extra” so they appear on the bill.');
      reconcileSoon(); toast('Scope change logged');
    }
  });
}
function expenseForm(e) {
  e = e || {};
  const heads = [...new Set([...EXP_HEADS, ...exps().map(x => x.head).filter(Boolean)])];
  form({
    title: e.id ? 'Edit expense' : 'New expense', fields: [
      { k: 'date', label: 'Date', type: 'date', value: e.date || todayS(), req: true, half: true },
      { k: 'amount', label: 'Amount (₹)', type: 'number', value: e.amount ?? '', req: true, half: true },
      { k: 'head', label: 'Head / category', type: 'select', options: heads.map(h => [h, h]), value: e.head || 'Equipment', half: true },
      { k: 'newHead', label: 'Or a new head', value: '', half: true, ph: 'e.g. Studio rent…' },
      { k: 'description', label: 'What for', value: e.description, req: true },
      { k: 'vendor', label: 'Paid to (optional)', value: e.vendor, half: true },
      { k: 'mode', label: 'Paid by', type: 'select', options: PAY_MODES, value: e.mode || 'UPI', half: true },
      { k: 'clientId', label: 'For client (optional)', type: 'select', options: [['', 'General / studio'], ...clientOpts()], value: e.clientId || '' },
      { k: 'ref', label: 'Receipt / invoice no. (optional)', value: e.ref },
      { k: 'notes', label: 'Notes', type: 'textarea', value: e.notes },
      ...(e.id ? [{ k: 'void', label: 'Status', type: 'select', options: [['no', 'Counted'], ['yes', 'Void (kept for records, not counted)']], value: e.void ? 'yes' : 'no' }] : [])
    ],
    save: v => {
      if (!(num(v.amount) > 0)) { $('#fErr').textContent = 'Enter an amount above zero.'; return false; }
      const head = v.newHead || v.head; delete v.newHead;
      const body = { ...v, head, amount: num(v.amount), void: v.void === 'yes', clientName: v.clientId ? cName(v.clientId) : '', cycleKey: v.clientId ? clientCycle(v.clientId, v.date).key : '', ...stamp() };
      if (e.id) put('fin_expenses', e.id, { ...e, ...body, id: undefined }); else add('fin_expenses', body);
      toast('Expense saved');
    },
    onDelete: e.id ? () => confirmBox('Delete this expense?', 'Delete', () => del('fin_expenses', e.id)) : null
  });
}
const EXP_HEADS = ['Equipment', 'Software and subscriptions', 'Travel', 'Crew and freelancers', 'Props and sets', 'Food', 'Marketing', 'Rent and utilities', 'Bank charges', 'Other'];
const PAY_MODES = [['UPI', 'UPI'], ['Cash', 'Cash'], ['Bank transfer', 'Bank transfer'], ['Card', 'Card'], ['Cheque', 'Cheque'], ['Other', 'Other']];

// One bill form for every kind of bill. Retainer and per-item bills are filled from the client's cycle and can be edited line by line.
function billForm(inv, preset = {}) {
  inv = inv || {};
  const editing = !!inv.id, credit = Ac.isCredit(inv) || preset.t === 'credit_note';
  let type = credit ? 'credit_note' : (inv.billType || (editing ? Bl.legacyBillType(inv) : preset.t || 'custom'));
  let items = (inv.items || []).filter(x => x.kind !== 'carry').map(x => ({ ...x }));
  let adj = (inv.adjustments || []).map(a => ({ ...a }));
  const opts = clientOpts();
  const isCyc = () => type === 'retainer' || type === 'per_unit';
  const typeOpts = credit ? [['credit_note', 'Credit note']] : Bl.BILL_TYPES;
  const tax = inv.tax || taxDefault();
  const custom = !inv.clientId && editing && !credit;
  const itemRows = () => items.map((x, k) => `<div class="irow"><input class="inp" data-k="${k}" data-f="desc" value="${esc(x.desc)}" placeholder="What it's for" aria-label="Item"><select class="inp" data-k="${k}" data-f="mode" aria-label="Service and charge">${SVC.map(([v, l]) => `<option value="${v}|c"${Bl.normService(x.service) === v && !x.included && x.scope !== 'out' ? ' selected' : ''}>${l}</option><option value="${v}|x"${Bl.normService(x.service) === v && x.scope === 'out' && !x.included ? ' selected' : ''}>${l} · extra</option><option value="${v}|i"${Bl.normService(x.service) === v && x.included ? ' selected' : ''}>${l} · ₹0 incl.</option>`).join('')}</select><input class="inp" data-k="${k}" data-f="qty" value="${esc(x.qty)}" inputmode="decimal" aria-label="Quantity"><input class="inp" data-k="${k}" data-f="rate" value="${esc(x.rate)}" inputmode="decimal" placeholder="₹" aria-label="Rate"><button class="iconbtn" data-rm="${k}" aria-label="Remove item">✕</button></div>`).join('');
  const adjRows = () => adj.map((a, k) => `<div class="row" style="gap:8px;margin-bottom:8px"><input class="inp grow" data-j="${k}" data-f="label" value="${esc(a.label)}" placeholder="Discount / adjustment" aria-label="Adjustment"><input class="inp" style="width:120px" data-j="${k}" data-f="amount" value="${esc(a.amount)}" inputmode="decimal" placeholder="−500" aria-label="Amount"><button class="iconbtn" data-rmj="${k}" aria-label="Remove adjustment">✕</button></div>`).join('');
  const doc = () => ({ billType: type, items: items.map(x => ({ ...x, qty: num(x.qty) || (x.qty === 0 ? 0 : 1), rate: num(x.rate) })), adjustments: adj.map(a => ({ ...a, amount: num(a.amount) })), tax: { enabled: $('#bTax') ? $('#bTax').value === 'on' : false, rate: num($('#bTaxR') ? $('#bTaxR').value : 18) }, promised: type === 'goodwill' ? num($('#bProm') && $('#bProm').value) : isCyc() && $('#bProm') && $('#bProm').value.trim() !== '' ? num($('#bProm').value) : '' });
  const cycOpts = cid => { const cur = clientCycle(cid); return [-6, -5, -4, -3, -2, -1, 0, 1].map(n => Dt.shiftCycle(cur, n)).map(c => [c.key, c.label]); };
  const selCl = inv.clientId || preset.clientId || (opts[0] || [''])[0];
  openModal(`<div class="sec"><h2>${editing ? 'Edit ' + esc(inv.number) : credit ? 'Credit note' : 'New bill'}</h2><button class="iconbtn" data-a="modal-close" aria-label="Close">✕</button></div>
  ${credit ? `<p class="small mute">Lowers what is owed on ${esc((S.fin_invoices[inv.against || preset.against] || {}).number || 'the bill')} without changing the original bill.</p>` : `<div class="fld"><label for="bType">Bill type</label><select id="bType"${editing ? ' disabled' : ''}>${typeOpts.map(([v, l]) => `<option value="${v}"${v === type ? ' selected' : ''}>${l}</option>`).join('')}</select></div>`}
  <div class="fld" id="bWhoBox"><label for="bWho">Bill to</label><select id="bWho"${credit ? ' disabled' : ''}>${opts.map(([v, l]) => `<option value="${esc(v)}"${!custom && v === selCl ? ' selected' : ''}>${esc(l)}</option>`).join('')}<option value=""${custom || (!opts.length) ? ' selected' : ''}>Someone else (not a client)</option></select></div>
  <div id="bCust"><div class="two"><div class="fld"><label for="bName">Name *</label><input id="bName" value="${esc(inv.customer && inv.customer.name)}"></div><div class="fld"><label for="bPhone">WhatsApp number</label><input id="bPhone" type="tel" inputmode="tel" value="${esc(inv.customer && inv.customer.phone)}"></div></div><div class="fld"><label for="bAddr">Address (optional)</label><textarea id="bAddr" style="min-height:60px">${esc(inv.customer && inv.customer.address)}</textarea></div></div>
  <div class="fld" id="bCycBox"><label for="bCyc">Billing cycle</label><select id="bCyc"></select><span class="hint">Lines are filled from the deliveries in this cycle and the rates that applied then. You can still change any line.</span><button class="btn ghost sm" id="bFill" type="button" style="margin-top:8px">Refill from deliveries</button></div>
  <div id="bPkg" class="two"><div class="fld"><label for="bPkgAmt">Package / flat price (₹)</label><input id="bPkgAmt" inputmode="decimal"></div><div class="fld"><label for="bPkgInc">What's included</label><input id="bPkgInc" placeholder="6 videos, 10 photos"></div></div>
  <div class="two"><div class="fld"><label for="bIssue">Bill date</label><input id="bIssue" type="date" value="${esc(inv.issueDate || todayS())}"></div><div class="fld"><label for="bDue">Due date</label><input id="bDue" type="date" value="${esc(inv.dueDate || todayS())}"></div></div>
  <div class="fld" id="bLumpBox"><label for="bMode">Received by</label><select id="bMode">${PAY_MODES.map(([v, l]) => `<option>${l}</option>`).join('')}</select><span class="hint">Bill date, due date and payment date are the same day; the bill is saved as Paid in Full.</span></div>
  <div class="fld"><label>Items</label><div class="irow head"><span>Description</span><span>Service / charge</span><span>Qty</span><span>Rate ₹</span><span></span></div><div id="bItems"></div><button class="btn ghost sm" id="bAdd" type="button">${ico('plus')}Add line</button></div>
  <div class="fld"><label>Discounts and adjustments</label><div id="bAdj"></div><button class="btn ghost sm" id="bAddAdj" type="button">${ico('plus')}Add discount / adjustment</button><span class="hint">Use a minus sign to reduce, e.g. −500.</span></div>
  <div class="fld" id="bPromBox"><label for="bProm" id="bPromL">Amount the client agreed to pay (₹)</label><input id="bProm" inputmode="decimal" value="${esc(inv.promised ?? '')}"><span class="hint" id="bPromH"></span></div>
  <div class="two"><div class="fld"><label for="bTax">GST</label><select id="bTax"><option value="off"${!tax.enabled ? ' selected' : ''}>Off (not registered)</option><option value="on"${tax.enabled ? ' selected' : ''}>On</option></select></div><div class="fld"><label for="bTaxR">GST rate %</label><input id="bTaxR" inputmode="decimal" value="${esc(tax.rate)}"></div></div>
  <div class="row between" style="margin:8px 0 16px"><span class="b">Bill Total</span><span class="big" id="bTot" style="font-size:30px">₹0</span></div>
  <div class="fld"><label for="bNotes">Note on bill (optional)</label><textarea id="bNotes" style="min-height:70px">${esc(inv.notes)}</textarea></div>
  ${editing ? `<div class="fld"><label for="bWhy">What changed (for the history)</label><input id="bWhy" placeholder="e.g. Added the extra reel"></div>` : ''}
  <p class="err" id="fErr"></p><div class="row" style="justify-content:flex-end"><button class="btn ghost" data-a="modal-close">Cancel</button><button class="btn navy" id="bSave">${editing ? 'Save bill' : 'Create bill'}</button></div>`);
  const box = $('#bItems'), abox = $('#bAdj');
  const totalNow = () => { $('#bTot').textContent = inr(Bl.billTotals(doc()).total); };
  const redraw = () => { box.innerHTML = itemRows(); abox.innerHTML = adjRows(); totalNow(); };
  const show = () => {
    const who = $('#bWho').value;
    $('#bCust').hidden = !!who || credit; $('#bCycBox').hidden = !isCyc() || !who || credit; $('#bPkg').hidden = !(type === 'package' || type === 'flat') || editing;
    $('#bLumpBox').hidden = type !== 'lumpsum' || editing; $('#bPromBox').hidden = type !== 'goodwill' && !isCyc(); $('#bPromL').textContent = type === 'goodwill' ? 'Amount the client agreed to pay (₹)' : 'Agreed bundle total (₹, optional)'; $('#bPromH').textContent = type === 'goodwill' ? 'Every deliverable stays listed at its standard value; the bill total is the agreed amount.' : 'Leave empty to bill the lines as listed. Fill it when everything on this bill is sold as one bundle price: the lines stay listed and the difference shows as a Bundle Adjustment.';
    if (isCyc() && who) { const cur = $('#bCyc').value || (editing && cycleKeyOf(inv)) || clientCycle(who).key; $('#bCyc').innerHTML = cycOpts(who).map(([v, l]) => `<option value="${v}"${v === cur ? ' selected' : ''}>${esc(l)}</option>`).join(''); if (cur && ![...$('#bCyc').options].some(o => o.value === cur)) $('#bCyc').insertAdjacentHTML('beforeend', `<option value="${cur}" selected>${esc(Dt.makeCycle(cur, anchorOf(who)).label)}</option>`); }
  };
  const fillCycle = () => {
    const who = $('#bWho').value; if (!who || !isCyc()) return;
    const cy = Dt.makeCycle($('#bCyc').value, anchorOf(who)), p = Bl.periodAt(termsOf(who), cy.start) || Bl.periodAt(termsOf(who), cy.end);
    const args = { client: S.clients[who], terms: termsOf(who), cycle: cy, deliverables: list('deliverables'), itemRates: itemRatesOf(who), adjustments: list('fin_scope').filter(l => l.clientId === who && l.cycleKey === cy.key && l.type === 'reduce').map(l => ({ id: l.id, reason: l.reason || 'Scope reduced', amount: -Math.abs(num(l.amount)) })) };
    const d = type === 'retainer' ? Bl.buildRetainerBill(args) : Bl.buildPerUnitBill(args);
    items = d.items; adj = d.adjustments;
    if (!items.length) { items = [{ desc: '', qty: 1, rate: type === 'per_unit' && p ? Bl.unitRate(p, 'videos') : '', service: type === 'retainer' ? 'social_media_management' : 'videos', scope: 'in' }]; $('#fErr').textContent = p ? '' : 'No contract rates for this cycle. Add them in the client\'s Billing tab, or type the lines.'; }
    if (!editing) { const bd = billDateIn(who, cy); $('#bIssue').value = bd; $('#bDue').value = Dt.addDays(bd, Math.max(0, num(termsOf(who).payDays))); }
    redraw();
  };
  const applyPkg = () => { if (!(type === 'package' || type === 'flat')) return; const amt = num($('#bPkgAmt').value), inc = $('#bPkgInc').value.trim(); items = [{ desc: type === 'package' ? 'Shoot package' + (inc ? ` (${inc})` : '') : (inc || 'Flat-rate shoot'), qty: 1, rate: amt, service: 'custom', scope: 'in' }]; if (type === 'package' && inc) inc.split(/[,+]/).map(s => s.trim()).filter(Boolean).forEach(s => { const m = s.match(/^(\d+)\s+(.*)$/); const what = (m ? m[2] : s).toLowerCase(); const svc = /video|reel/.test(what) ? 'videos' : /photo|picture|image/.test(what) ? 'photos' : /post/.test(what) ? 'posts' : 'custom'; items.push({ desc: m ? m[2] : s, qty: m ? +m[1] : 1, rate: 0, included: true, service: svc, scope: 'in' }); }); redraw(); };
  const onItem = e => { const t = e.target; if (t.dataset.k == null) return; const x = items[+t.dataset.k]; if (!x) return; if (t.dataset.f === 'mode') { const [svc, m] = t.value.split('|'); x.service = svc; x.included = m === 'i'; x.scope = m === 'x' ? 'out' : 'in'; } else x[t.dataset.f] = t.value; totalNow(); };
  box.addEventListener('input', onItem); box.addEventListener('change', onItem);
  box.addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (!b) return; items.splice(+b.dataset.rm, 1); redraw(); });
  abox.addEventListener('input', e => { const t = e.target; if (t.dataset.j == null) return; adj[+t.dataset.j][t.dataset.f] = t.value; totalNow(); });
  abox.addEventListener('click', e => { const b = e.target.closest('[data-rmj]'); if (!b) return; adj.splice(+b.dataset.rmj, 1); redraw(); });
  $('#bAdd').onclick = () => { items.push({ desc: '', qty: 1, rate: '', service: type === 'retainer' ? 'videos' : 'custom', scope: type === 'retainer' ? 'out' : 'in' }); redraw(); };
  $('#bAddAdj').onclick = () => { adj.push({ label: 'Discount', kind: 'discount', amount: '' }); redraw(); };
  ['bTax', 'bTaxR', 'bProm'].forEach(id => $('#' + id).addEventListener('input', totalNow));
  $('#bPkgAmt').addEventListener('input', applyPkg); $('#bPkgInc').addEventListener('input', applyPkg);
  if ($('#bType')) $('#bType').addEventListener('change', e => { type = e.target.value; show(); if (isCyc()) fillCycle(); else if (type === 'lumpsum') { items = [{ desc: 'Consolidated services', qty: 1, rate: '', service: 'custom', scope: 'in' }]; redraw(); } else redraw(); });
  $('#bWho').addEventListener('change', () => { show(); if (isCyc()) fillCycle(); });
  $('#bCyc').addEventListener('change', fillCycle); $('#bFill').onclick = fillCycle;
  $('#bIssue').addEventListener('change', e => { if (!editing && e.target.value && type === 'lumpsum') $('#bDue').value = e.target.value; });
  show();
  if (!editing && isCyc()) fillCycle(); else { if (!items.length) items = [{ desc: type === 'lumpsum' ? 'Consolidated services' : '', qty: 1, rate: '', service: 'custom', scope: 'in' }]; redraw(); }
  $('#bSave').onclick = () => {
    const d = doc(), err = m => { $('#fErr').textContent = m; };
    d.items = d.items.map(x => ({ desc: String(x.desc || '').trim(), service: Bl.normService(x.service), qty: num(x.qty) || 1, rate: num(x.rate), scope: x.scope === 'out' ? 'out' : 'in', ...(x.included ? { included: true } : {}), ...(x.refRate != null && x.refRate !== '' ? { refRate: num(x.refRate) } : {}), ...(x.deliverableId ? { deliverableId: x.deliverableId } : {}), kind: 'item' })).filter(x => x.desc || x.rate);
    d.adjustments = d.adjustments.filter(a => num(a.amount)).map(a => ({ label: String(a.label || 'Adjustment').trim(), kind: num(a.amount) < 0 ? 'discount' : 'adjustment', amount: num(a.amount), ...(a.sourceId ? { sourceId: a.sourceId } : {}) }));
    if (!d.items.length) return err('Add at least one item with an amount.');
    if (d.items.some(x => !x.desc)) return err('Every line needs a description.');
    const who = credit ? (inv.clientId || (S.fin_invoices[preset.against] || {}).clientId || '') : $('#bWho').value;
    const body = { ...(editing ? inv : {}), ...d, issueDate: $('#bIssue').value || todayS(), dueDate: $('#bDue').value || $('#bIssue').value || todayS(), notes: $('#bNotes').value.trim(), clientId: who, auto: false };
    if (!who) { const n = $('#bName').value.trim(); if (!n && !credit) return err('Enter who the bill is for.'); body.customer = credit ? (S.fin_invoices[preset.against] || {}).customer || inv.customer || {} : { name: n, phone: $('#bPhone').value.trim(), address: $('#bAddr').value.trim() }; }
    else delete body.customer;
    body.kind = type === 'retainer' ? 'retainer' : who ? 'project' : 'onetime';
    if (isCyc() && who) { body.cycleKey = $('#bCyc').value; body.period = body.cycleKey.slice(0, 7); if (invs().some(i => i.id !== inv.id && i.clientId === who && isCycleBill(i) && cycleKeyOf(i) === body.cycleKey)) return err(`There is already a cycle bill for ${cName(who)} for this cycle. Edit that one instead.`); }
    else if (!editing) { body.cycleKey = who ? clientCycle(who, body.issueDate).key : ''; body.period = ''; }
    if (credit) { body.against = inv.against || preset.against; const orig = S.fin_invoices[body.against]; if (orig && Bl.billTotals(body).total > invBal(orig) + 0.001 && !editing) return err(`A credit note can't be more than what is still owed (${inr(invBal(orig))}).`); }
    if (type === 'lumpsum' && !editing) { body.dueDate = body.issueDate; body.payments = [{ id: newId(), date: body.issueDate, amount: Bl.billTotals(body).total, method: $('#bMode').value, note: 'Lump sum received' }]; }
    if (!editing) { body.number = nextBillNo(body.issueDate, credit); body.payments = body.payments || []; body.status = 'active'; if (who && !credit) { const carry = Ac.pendingCarry(invs(), who, body.cycleKey); if (carry.length) body.carryIn = carry.map(x => x.id); } }
    const why = editing && $('#bWhy') ? $('#bWhy').value.trim() : '';
    closeModal();
    const id = saveBill(inv.id, body, why);
    if (!editing) (body.carryIn || []).forEach(cid => { const x = S.fin_invoices[cid]; if (x) patch('fin_invoices', cid, { carry: { ...x.carry, toBill: id } }); });
    toast(editing ? 'Bill saved' : 'Bill created'); if (!editing) setTimeout(() => { location.hash = 'bill-' + id; }, 50);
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
  txt(Ac.isCredit(i) ? 'CREDIT' : 'INVOICE', M - 6, y, D(800, 136), INK);
  if (Ac.isVoid(i)) txt('VOID', R, y, D(800, 60), '#FF7A6B', 'right');
  y += 92;
  // from / bill to / dates
  const c2 = 450;
  label('Billed By', M, y); label('Billed To', c2, y); label('Bill Date', R, y, 'right');
  y += 36;
  let yl = wrap(bz.name || 'The Kinetic Loom', M, y, 330, 32, F(800, 25), INK);
  if (bz.address) yl = wrap(bz.address, M, yl, 330, 29, F(500, 20), SOFT);
  if (bz.phone) yl = wrap(bz.phone, M, yl, 330, 29, F(500, 20), SOFT);
  let yr = wrap(invWho(i), c2, y, 300, 32, F(800, 25), INK);
  if (invPhone(i)) yr = wrap(invPhone(i), c2, yr, 300, 29, F(500, 20), SOFT);
  if (!i.clientId && i.customer && i.customer.address) yr = wrap(i.customer.address, c2, yr, 300, 29, F(500, 20), SOFT);
  if (i.cycleKey && i.clientId) yr = wrap('Cycle ' + Dt.makeCycle(i.cycleKey, anchorOf(i.clientId)).label, c2, yr, 300, 29, F(500, 20), SOFT); else if (i.period) yr = wrap('For ' + fm(i.period), c2, yr, 300, 29, F(500, 20), SOFT);
  if (Ac.isCredit(i) && S.fin_invoices[i.against]) yr = wrap('Against ' + S.fin_invoices[i.against].number, c2, yr, 300, 29, F(500, 20), SOFT);
  if (Bl.billTotals(i).tax && bz.gstin) yl = wrap('GSTIN ' + bz.gstin, M, yl, 330, 29, F(500, 20), SOFT);
  txt(fdy(i.issueDate), R, y, F(600, 22), INK, 'right');
  label('Due Date', R, y + 46, 'right'); txt(fdy(i.dueDate), R, y + 80, F(600, 22), INK, 'right');
  if (i.generatedAt) { label('Generated On', R, y + 126, 'right'); txt(fdy(i.generatedAt.slice(0, 10)), R, y + 160, F(600, 22), INK, 'right'); }
  y = Math.max(yl, yr, y + (i.generatedAt ? 170 : 90)) + 70;
  // items: service items first, then extra work (out of scope)
  const cQ = 690, cR = 840, T = Bl.billTotals(i);
  const group = (title, arr) => {
    if (!arr.length) return;
    label(title, M, y); label('Qty', cQ, y, 'right'); label('Rate', cR, y, 'right'); label('Amount', R, y, 'right');
    y += 22; g.fillStyle = '#5A5A5A'; g.fillRect(M, y, R - M, 2); y += 2;
    for (const x of arr) {
      const top = y + 50;
      const end = wrap(x.desc + (x.included ? ' (included)' : ''), M, top, cQ - M - 70, 32, F(600, 24), INK);
      txt(String(num(x.qty)), cQ, top, F(500, 22), SOFT, 'right'); txt(x.included ? '—' : inr(x.rate), cR, top, F(500, 22), SOFT, 'right'); txt(inr(Bl.lineAmount(x)), R, top, F(800, 23), INK, 'right');
      y = end + 22; g.fillStyle = LINE; g.fillRect(M, y, R - M, 2); y += 2;
    }
    y += 50;
  };
  const its = (i.items || []).filter(x => x.kind !== 'carry'), extraW = its.filter(x => x.scope === 'out');
  group(extraW.length ? 'Service Items' : 'Description', its.filter(x => x.scope !== 'out')); group('Extra Work', extraW);
  // totals
  y += 6; const tL = 600;
  const row = (l, v, strong) => { txt(l, tL, y, F(strong ? 800 : 500, strong ? 25 : 22), strong ? INK : SOFT); txt(v, R, y, F(strong ? 800 : 600, strong ? 25 : 22), strong ? INK : SOFT, 'right'); y += strong ? 54 : 42; };
  if (T.subtotal !== T.total) row('Subtotal', inr(T.subtotal));
  for (const a of i.adjustments || []) row(String(a.label || 'Adjustment').slice(0, 26), inr(a.amount));
  if (T.goodwill) row(i.billType === 'goodwill' ? 'Goodwill Adjustment' : 'Bundle Adjustment', inr(T.goodwill));
  if (T.tax) row(`GST (${num(i.tax.rate)}%)`, inr(T.tax));
  row('Bill Total', inr(T.total));
  if (i.billType === 'goodwill') row('Standard Value', inr(T.reference));
  for (const c of invs().filter(c => Ac.isCredit(c) && c.against === i.id && !Ac.isVoid(c))) row('Credit ' + c.number, '−' + inr(invTotal(c)));
  if (!Ac.isCredit(i)) row('Amount Paid', inr(invPaid(i)));
  const bf = Ac.broughtForward(i, invs()); for (const x of bf) row('Brought Forward', inr(x.balance));
  g.fillStyle = '#3A3A3A'; g.fillRect(tL, y - 24, R - tL, 2); y += 18;
  row(Ac.isCredit(i) ? 'Credit Amount' : 'Amount Due', inr(Ac.isCredit(i) ? T.total : (bf.length ? invDue(i) : invBal(i))), true);
  label('Payment Status', tL, y + 10); txt(STL[invStatus(i)] || '', R, y + 10, F(700, 22), SOFT, 'right'); y += 30;
  // payment + notes
  y += 70;
  if (bz.upi) { label('Payment Details', M, y); y += 36; y = wrap('UPI: ' + bz.upi, M, y, R - M, 30, F(500, 21), SOFT) + 34; }
  if (i.notes) { label('Notes', M, y); y += 36; y = wrap(i.notes, M, y, R - M, 30, F(500, 21), SOFT) + 34; }
  label('Thank You', M, y); y += 36; y = wrap(bz.note || 'Thank you for working with us.', M, y, R - M, 30, F(500, 21), SOFT);
  y += 90;
  txt('THE KINETIC LOOM', W / 2, y, D(800, 30), '#3C3C3C', 'center');
  y += 60;
  const out = document.createElement('canvas'); out.width = W; out.height = y; out.getContext('2d').drawImage(cv, 0, 0);
  return new Promise(r => out.toBlob(b => r(b), 'image/png'));
}
function billMessage(i) {
  const bz = biz();
  return `Hi ${invWho(i)}, here is your ${Ac.isCredit(i) ? 'credit note' : 'bill'} ${i.number}${i.cycleKey && i.clientId ? ' for ' + Dt.makeCycle(i.cycleKey, anchorOf(i.clientId)).label : i.period ? ' for ' + fm(i.period) : ''} from ${bz.name || 'The Kinetic Loom'}.\n${Ac.isCredit(i) ? 'Credit: ' + inr(invTotal(i)) : 'Amount due: ' + inr(Ac.broughtForward(i, invs()).length ? invDue(i) : invBal(i)) + ' by ' + fdy(i.dueDate)}.\nThank you!`;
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
  account: () => openModal(`<h2>${esc(ME.name || 'Account')}</h2><p class="mute">${esc(ME.email || '')}<br>${isAdmin() ? 'Partner login: sees everything, including money.' : 'Team login: sees the schedule, updates deliverable status, name and dates.'}</p><p class="small mute">${LIVE ? 'Connected. Changes sync to every device you sign in on, and work offline too.' : 'Demo mode: data is saved on this device only.'}</p><div class="row" style="justify-content:flex-end"><button class="btn ghost" data-a="modal-close">Close</button><button class="btn danger" data-a="signout">Sign out</button></div>`),
  signout: () => { closeModal(); ACT['close-drawer'](); B.signOut(); },
  wnav: t => { const d = +t.dataset.d; ui.wOff = d === 0 ? 0 : ui.wOff + d; ui.day = null; render(); },
  pickday: t => { ui.focusDay = t.dataset.d; location.hash = 'weekplan'; },
  mnav: t => { ui[t.dataset.k] = addMonths(ui[t.dataset.k], +t.dataset.d); render(); },
  'new-del': t => delForm(null, { clientId: t.dataset.cl }),
  'edit-del': t => delForm(S.deliverables[t.dataset.id]),
  'new-shoot': t => shootForm(null, { clientId: t.dataset.cl }),
  'new-meet': t => meetForm(null, { clientId: t.dataset.cl }),
  'edit-meet': t => meetForm(S.meetings[t.dataset.id]),
  'cal-add-meet': t => { closeModal(); meetForm(null, { clientId: t.dataset.cl, date: t.dataset.d }); },
  'edit-shoot': t => shootForm(S.shoots[t.dataset.id]),
  'finish-shoot': t => { if (!canEditAll()) return; const h = S.shoots[t.dataset.id]; patch('shoots', h.id, { status: 'done', completedAt: todayS() }); let n = 0; for (const d of list('deliverables')) if (d.scriptId && (h.scriptIds || []).includes(d.scriptId) && (d.status === 'planned' || d.status === 'shooting')) { patch('deliverables', d.id, { status: 'editing' }); n++; } toast('Shoot marked done' + (n ? ` — ${n} moved to Editing` : '')); },
  'new-script': t => { if (!canEditAll()) return; const id = add('scripts', { clientId: t.dataset.cl, title: 'New script', body: '', shots: [] }); location.hash = 'script-' + id; },
  'del-script': t => confirmBox('Delete this script and its shot list?', 'Delete', () => { const s = S.scripts[t.dataset.id]; del('scripts', s.id); list('shoots').forEach(h => { if ((h.scriptIds || []).includes(s.id)) patch('shoots', h.id, { scriptIds: h.scriptIds.filter(x => x !== s.id) }); }); location.hash = `c-${s.clientId}-scripts`; }),
  'del-shot': t => { if (!canEditAll()) return; const s = S.scripts[t.dataset.id], shots = [...(s.shots || [])]; shots.splice(+t.dataset.i, 1); patch('scripts', s.id, { shots }); },
  calday: t => {
    const d = t.dataset.d, cl = t.dataset.cl;
    const dels = list('deliverables').filter(x => x.postDate === d && (!cl || x.clientId === cl)), sh = list('shoots').filter(h => h.date === d && (!cl || h.clientId === cl)), mt = list('meetings').filter(m => m.date === d && (!cl || m.clientId === cl));
    openModal(`<div class="sec"><h2>${fdw(d)}</h2><button class="iconbtn" data-a="modal-close" aria-label="Close">✕</button></div><div class="list">${sh.map(h => shootRow(h, !cl)).join('')}${mt.map(m => meetRow(m, !cl)).join('')}${dels.map(x => delRow(x, !cl)).join('')}</div>${!sh.length && !dels.length && !mt.length ? '<div class="empty">Nothing on this day.</div>' : ''}${canEditAll() ? `<div class="dayadd"><button data-a="cal-add-del" data-d="${d}" data-cl="${esc(cl)}">${ico('post')}<span>Add post</span></button><button data-a="cal-add-shoot" data-d="${d}" data-cl="${esc(cl)}">${ico('cam')}<span>Add shoot</span></button><button data-a="cal-add-meet" data-d="${d}" data-cl="${esc(cl)}">${ico('meet')}<span>Add meeting</span></button></div>` : ''}`);
  },
  'cal-add-del': t => { closeModal(); delForm(null, { clientId: t.dataset.cl, postDate: t.dataset.d, dueDate: ymd(addDays(pd(t.dataset.d), -1)) }); },
  'cal-add-shoot': t => { closeModal(); shootForm(null, { clientId: t.dataset.cl, date: t.dataset.d }); },
  'new-client': () => clientForm(null),
  'edit-client': t => clientForm(S.clients[t.dataset.id]),
  'edit-biz': () => { const b = biz(); form({ title: 'Business details', fields: [{ k: 'name', label: 'Business name', value: b.name || 'The Kinetic Loom', req: true }, { k: 'address', label: 'Address', type: 'textarea', value: b.address }, { k: 'phone', label: 'Phone (optional)', type: 'tel', value: b.phone }, { k: 'upi', label: 'UPI ID (optional, printed on bills)', value: b.upi, hint: 'Leave empty if you send your UPI QR separately on WhatsApp.' }, { k: 'prefix', label: 'Bill number starts with', value: b.prefix || 'TKL', hint: 'Bills are numbered like TKL-2026-001.' }, { k: 'note', label: 'Thank-you line at the bottom of bills', value: b.note }, { k: 'defaultVideoRate', label: 'Default rate per video (₹)', type: 'number', value: b.defaultVideoRate ?? 3500, half: true }, { k: 'taxOn', label: 'GST on new bills', type: 'select', options: [['off', 'Off (not registered)'], ['on', 'On']], value: b.tax && b.tax.enabled ? 'on' : 'off', half: true }, { k: 'taxRate', label: 'GST rate %', type: 'number', value: (b.tax && b.tax.rate) ?? 18, half: true }, { k: 'gstin', label: 'GSTIN (when registered)', value: b.gstin || '', half: true }], save: v => { const body = { ...b, name: v.name, address: v.address, phone: v.phone, upi: v.upi, prefix: v.prefix, note: v.note, defaultVideoRate: num(v.defaultVideoRate) || 3500, tax: { enabled: v.taxOn === 'on', rate: num(v.taxRate) || 18 }, gstin: v.gstin }; put('fin_settings', 'business', body); toast('Saved'); } }); },
  'new-user': () => form({ title: 'Add a login', fields: [{ k: 'uid', label: 'Login code (shown on their screen after first sign-in)', req: true }, { k: 'name', label: 'Name', req: true }, { k: 'email', label: 'Email', type: 'email' }, { k: 'role', label: 'Access', type: 'select', options: [['team', 'Team: views the schedule, updates deliverable status, name and dates (no money)'], ['admin', 'Partner: everything including money']], value: 'team' }], save: v => { if (!/^[A-Za-z0-9]{10,}$/.test(v.uid)) { $('#fErr').textContent = 'That code doesn\'t look right. Copy it exactly from their screen.'; return false; } put('users', v.uid, { name: v.name, email: v.email, role: v.role }); toast('Login added'); } }),
  'edit-user': t => { const u = S.users[t.dataset.id]; form({ title: 'Edit login', fields: [{ k: 'name', label: 'Name', value: u.name, req: true }, { k: 'email', label: 'Email', type: 'email', value: u.email }, { k: 'role', label: 'Access', type: 'select', options: [['team', 'Team: no money'], ['admin', 'Partner: everything']], value: u.role }], save: v => { if (u.id === ME.uid && v.role !== 'admin') { $('#fErr').textContent = 'You can\'t remove your own partner access.'; return false; } put('users', u.id, v); toast('Saved'); }, onDelete: u.id === ME.uid ? null : () => confirmBox(`Remove ${u.name || 'this person'}'s access?`, 'Remove', () => del('users', u.id)) }); },
  'new-bill': t => billForm(null, { t: t.dataset.t, clientId: t.dataset.cl }),
  'edit-bill': t => billForm(S.fin_invoices[t.dataset.id]),
  'credit-note': t => { const i = S.fin_invoices[t.dataset.id]; if (!(invBal(i) > 0)) { toast('Nothing is owed on this bill'); return; } billForm({ billType: 'credit_note', against: i.id, clientId: i.clientId, customer: i.customer, items: [{ desc: 'Credit against ' + i.number, qty: 1, rate: invBal(i), service: 'custom' }] }, { t: 'credit_note', against: i.id }); },
  'del-bill': t => confirmBox('Delete this void bill for good?', 'Delete', () => { del('fin_invoices', t.dataset.id); location.hash = 'billing'; }),
  'void-bill': t => { const i = S.fin_invoices[t.dataset.id]; form({ title: 'Void ' + i.number, fields: [{ k: 'reason', label: 'Why is it void?', req: true, ph: 'e.g. Raised by mistake…' }], saveLabel: 'Void bill', extra: `<p class="small mute">The bill keeps its number and stays in the records, but stops counting as income or money owed. Use Edit instead if only the amount or lines are wrong.${invPaid(i) ? ' Payments on it are kept in the history; record them on the correct bill.' : ''}</p>`, save: v => { saveBill(i.id, { ...i, status: 'void', voidReason: v.reason, voidedAt: nowISO() }, 'Voided: ' + v.reason); list('fin_invoices').forEach(x => { if (x.carry && x.carry.toBill === i.id) patch('fin_invoices', x.id, { carry: { ...x.carry, toBill: '' } }); }); toast('Bill voided'); } }); },
  'unvoid-bill': t => { const i = S.fin_invoices[t.dataset.id]; saveBill(i.id, { ...i, status: 'active', voidReason: '' }, 'Restored'); toast('Bill restored'); },
  'rebuild-bill': t => { const i = S.fin_invoices[t.dataset.id], d = cycleDraft(i.clientId, Dt.makeCycle(cycleKeyOf(i), anchorOf(i.clientId))); if (!d) return; confirmBox(`Update ${i.number} to ${inr(Bl.billTotals({ ...i, items: d.items, adjustments: d.adjustments }).total)}?`, 'Update bill', () => { saveBill(i.id, { ...i, items: d.items, adjustments: d.adjustments }, 'Updated from deliveries'); toast('Bill updated'); }); },
  'make-due': t => { const d = dueCycleBills()[+t.dataset.k]; if (d) { const id = makeCycleBill(d); toast('Bill created'); setTimeout(() => { location.hash = 'bill-' + id; }, 50); } },
  'make-all-due': () => { const ds = dueCycleBills(); ds.forEach(d => makeCycleBill(d)); toast(`${ds.length} bill${ds.length > 1 ? 's' : ''} created. Open each one to send it.`); ui.billFilter = 'open'; render(); },
  carry: t => { const i = S.fin_invoices[t.dataset.id], cy = i.clientId ? Dt.makeCycle(cycleKeyOf(i) || clientCycle(i.clientId, i.issueDate).key, anchorOf(i.clientId)) : Dt.cycleFor(i.issueDate, 1);
    if (t.dataset.m === 'next') { const next = Dt.shiftCycle(cy, 1);
      // If the next cycle's bill already exists, attach the balance to it now (otherwise the next new bill picks it up).
      const nb = i.clientId ? invs().filter(x => x.id !== i.id && x.clientId === i.clientId && !Ac.isVoid(x) && !Ac.isCredit(x) && cycleKeyOf(x) === next.key).sort((a, b) => (isCycleBill(b) - isCycleBill(a)) || (a.issueDate || '').localeCompare(b.issueDate || ''))[0] : null;
      saveBill(i.id, { ...i, carry: { mode: 'next', cycleKey: next.key, at: nowISO(), toBill: nb ? nb.id : '' } }, 'Balance carried to next cycle');
      if (nb && !(nb.carryIn || []).includes(i.id)) saveBill(nb.id, { ...nb, carryIn: [...(nb.carryIn || []), i.id] }, 'Brought forward balance of ' + i.number);
      toast(nb ? 'Balance added to ' + nb.number : 'Balance will move to the next cycle bill'); return; }
    form({ title: 'Settle this cycle', fields: [{ k: 'by', label: 'Collect the balance by', type: 'date', value: i.dueDate > cy.end ? i.dueDate : cy.end, hint: 'Within this billing cycle (ends ' + fdy(cy.end) + ').' }], save: v => { if (!Dt.isDate(v.by)) return false; const x = S.fin_invoices[i.id]; if (x.carry && x.carry.toBill && S.fin_invoices[x.carry.toBill]) { const nb = S.fin_invoices[x.carry.toBill]; saveBill(nb.id, { ...nb, carryIn: (nb.carryIn || []).filter(id => id !== x.id) }, 'Removed carried balance of ' + x.number); } saveBill(x.id, { ...x, carry: { mode: 'settle', settleBy: v.by, at: nowISO() } }, 'Balance to settle by ' + v.by); toast('Saved'); } }); },
  bfilter: t => { ui.billFilter = t.dataset.k; render(); },
  'add-pay': t => { const i = S.fin_invoices[t.dataset.id], due = invDue(i), bf = Ac.broughtForward(i, invs());
    form({ title: 'Record payment', fields: [{ k: 'amount', label: 'Amount received (₹)', type: 'number', value: due || '', req: true }, { k: 'date', label: 'Date received', type: 'date', value: todayS(), req: true }, { k: 'method', label: 'Paid by', type: 'select', options: PAY_MODES, value: 'UPI' }, { k: 'note', label: 'Note (optional)', value: '' }],
      extra: bf.length ? `<p class="small mute">This bill brings forward ${bf.map(x => esc(x.number) + ' (' + inr(x.balance) + ')').join(', ')}. Payments clear the oldest balance first, so nothing is counted twice.</p>` : '',
      save: v => { if (!(v.amount > 0)) { $('#fErr').textContent = 'Enter an amount above zero.'; return false; }
        for (const a of Ac.allocatePayment(i, invs(), v.amount)) { const b = S.fin_invoices[a.billId]; const pay = { id: newId(), ...v, amount: a.amount, ...(a.billId !== i.id ? { viaBill: i.id } : {}) }; saveBill(b.id, { ...b, payments: [...(b.payments || []), pay] }, `Payment ${inr(a.amount)} on ${v.date}`); }
        const left = Ac.amountDue(S.fin_invoices[i.id], invs()); toast(left > 0 ? `Payment recorded. ${inr(left)} still due: choose settle or carry below.` : 'Paid in full'); } }); },
  'del-pay': t => confirmBox('Remove this payment?', 'Remove', () => { const i = S.fin_invoices[t.dataset.id]; saveBill(i.id, { ...i, payments: (i.payments || []).filter(p => p.id !== t.dataset.p) }, 'Payment removed'); }),
  'share-bill': t => { const i = S.fin_invoices[t.dataset.id]; if (!i.sentAt) patch('fin_invoices', i.id, { sentAt: nowISO() }); shareBill(i).catch(e => { console.error(e); toast('Could not make the bill picture'); }); },
  'save-bill': async t => { const i = S.fin_invoices[t.dataset.id]; if (!i.sentAt) patch('fin_invoices', i.id, { sentAt: nowISO() }); downloadBlob(await billPicture(i), `Bill-${i.number}.png`); toast('Bill picture saved'); },
  print: () => window.print(),
  backup: () => { const data = { exportedAt: new Date().toISOString() }; for (const k of Object.keys(S)) data[k] = S[k]; downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), `kinetic-loom-backup-${todayS()}.json`); toast('Backup downloaded'); },
  cycnav: t => { const id = t.dataset.id, d = +t.dataset.d; ui.cyc[id] = d === 0 ? 0 : (ui.cyc[id] || 0) + d; render(); },
  'edit-rate': t => rateForm(t.dataset.cl, t.dataset.from || ''),
  scope: t => scopeForm(t.dataset.cl, t.dataset.k),
  'new-exp': () => expenseForm(null),
  'edit-exp': t => expenseForm(S.fin_expenses[t.dataset.id]),
  accmode: t => { ui.acc = t.dataset.k; render(); },
  accnav: t => { ui.accM = addMonths(ui.accM, +t.dataset.d * (ui.acc === 'fy' ? 12 : 1)); render(); },
  export: () => { const { a, b, label } = accRange(); openModal(`<div class="sec"><h2>Export for CA</h2><button class="iconbtn" data-a="modal-close" aria-label="Close">✕</button></div><p class="small mute">${esc(label)}. CSV files open in Excel or Google Sheets (File → Import), and can be saved from there as .xlsx.</p><div class="grid" style="gap:8px"><button class="btn navy" data-a="exp-file" data-k="ledger">${ico('down')}Full ledger (income + expenses)</button><button class="btn ghost" data-a="exp-file" data-k="items">${ico('down')}Bill lines by service</button><button class="btn ghost" data-a="exp-file" data-k="json">${ico('down')}Everything (JSON)</button></div>`); void a; void b; },
  'exp-file': t => { const { a, b, label } = accRange(), k = t.dataset.k, tag = label.replace(/[^A-Za-z0-9]+/g, '-'), base = { nameOf: invWho, today: todayS(), from: a, to: b };
    if (k === 'ledger') downloadBlob(new Blob([Ac.toCSV(Ac.ledger(invs(), exps(), base), Ac.LEDGER_COLUMNS)], { type: 'text/csv' }), `kinetic-loom-ledger-${tag}.csv`);
    if (k === 'items') downloadBlob(new Blob([Ac.toCSV(Ac.itemRegister(invs(), base), Ac.ITEM_COLUMNS)], { type: 'text/csv' }), `kinetic-loom-bill-lines-${tag}.csv`);
    if (k === 'json') downloadBlob(new Blob([JSON.stringify({ exportedAt: nowISO(), currency: Bl.CURRENCY, range: { from: a, to: b }, summary: Ac.summary(invs(), exps(), a, b), ledger: Ac.ledger(invs(), exps(), base), billLines: Ac.itemRegister(invs(), base), bills: invs().filter(i => inRange(i.issueDate, a, b)), expenses: exps().filter(e => inRange(e.date, a, b)) }, null, 2)], { type: 'application/json' }), `kinetic-loom-accounts-${tag}.json`);
    toast('Downloaded'); },
  'erase-all': () => form({ title: 'Erase all data?', fields: [{ k: 'word', label: 'Type ERASE to confirm', req: true }], saveLabel: 'Erase everything', extra: '<p class="small" style="color:var(--bad)">Deletes every client, deliverable, script, shoot, meeting, bill, expense and contract from every device. Logins and business details stay. Download a backup first.</p>', save: v => { if (v.word !== 'ERASE') { $('#fErr').textContent = 'Type ERASE in capitals.'; return false; } let n = 0; for (const c of ['clients', 'deliverables', 'scripts', 'shoots', 'meetings', 'fin_invoices', 'fin_terms', 'fin_expenses', 'fin_scope']) for (const id of Object.keys(S[c] || {})) { del(c, id); n++; } toast(`Erased ${n} items`); } })
};

document.addEventListener('click', e => {
  const t = e.target.closest('[data-a]'); if (!t) return;
  const a = t.dataset.a; if (!ACT[a]) return;
  e.preventDefault(); if (a !== 'drawer' && a !== 'close-drawer') ACT['close-drawer']();
  ACT[a](t, e);
});
document.addEventListener('change', e => {
  const t = e.target, c = t.dataset && t.dataset.c; if (!c) return;
  if (c === 'dstatus') { const d = S.deliverables[t.dataset.id]; if (d && d.status !== t.value) setDelStatus(d, t.value, () => { t.value = d.status; }); }
  if ((c === 'tick' || c === 'sfield' || c === 'shottext') && !canEditAll()) { toast('View only for your login'); render(); return; }
  if (c === 'tick') { const s = S.scripts[t.dataset.id], shots = (s.shots || []).map(x => ({ ...x })); shots[+t.dataset.i].done = t.checked; patch('scripts', s.id, { shots });
    if (t.checked) afterTick(s.id); else list('shoots').forEach(h => { if (h.status === 'done' && (h.scriptIds || []).includes(s.id)) patch('shoots', h.id, { status: 'planned' }); }); }
  if (c === 'sfield') { const s = S.scripts[t.dataset.id]; if (s && s[t.dataset.f] !== t.value) patch('scripts', s.id, { [t.dataset.f]: t.value }); }
  if (c === 'shottext') { const s = S.scripts[t.dataset.id], shots = (s.shots || []).map(x => ({ ...x })); if (shots[+t.dataset.i] && shots[+t.dataset.i].text !== t.value) { shots[+t.dataset.i].text = t.value; patch('scripts', s.id, { shots }); } }
});
const IMPORTABLE = ['clients', 'deliverables', 'scripts', 'shoots', 'meetings', 'fin_invoices', 'fin_terms', 'fin_settings', 'fin_expenses', 'fin_scope'];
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
  const names = { clients: 'clients', deliverables: 'deliverables', scripts: 'scripts', shoots: 'shoots', meetings: 'meetings', fin_invoices: 'bills', fin_terms: 'contracts', fin_settings: 'business settings', fin_expenses: 'expenses', fin_scope: 'scope changes' };
  openModal(`<h2>Import this file?</h2><ul>${IMPORTABLE.filter(count).map(c => `<li>${count(c)} ${count(c) === 1 ? names[c].replace(/s$/, '') : names[c]}</li>`).join('')}</ul>${exist ? `<p class="small" style="color:var(--warn)">${exist} of these already exist and will be replaced with the file's version.</p>` : ''}${bad ? `<p class="small mute">${bad} unreadable entries will be skipped.</p>` : ''}<div class="row" style="justify-content:flex-end"><button class="btn ghost" data-a="modal-close">Cancel</button><button class="btn navy" id="impGo">Import</button></div>`);
  $('#impGo').onclick = () => { closeModal(); for (const [c, id, body] of plan) put(c, id, body); reconcileSoon(); toast(`Imported ${plan.length} items`); };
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
window.addEventListener('hashchange', () => { ACT['close-drawer'](); closeModal(); ui.day = null; pending = false; if (document.activeElement && $('#main').contains(document.activeElement)) document.activeElement.blur(); render(); window.scrollTo(0, 0); if (ui.focusDay) { const el = document.getElementById('wp-' + ui.focusDay); ui.focusDay = null; if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('focus'); } } });
const net = () => { const n = $('#net'), on = navigator.onLine; n.classList.toggle('off', !on); const m = $('#meBtn'); if (m) { m.classList.toggle('off', !on); m.setAttribute('aria-label', 'Account · ' + (on ? 'online' : 'offline')); } n.lastElementChild.textContent = on ? (LIVE ? 'Synced' : 'Demo') : 'Offline'; n.title = on ? '' : 'No internet: changes are saved on this device and sync later'; };
window.addEventListener('online', net); window.addEventListener('offline', net);

/* ---------- login & start ---------- */
function showLogin(msg = '') {
  ME = null; unsubs.splice(0).forEach(u => { try { u(); } catch { } });
  for (const k of Object.keys(S)) S[k] = {};
  $('#top').hidden = true; $('#bnav').hidden = true; $('#main').hidden = true; $('#demoNote').hidden = true;
  const L = $('#login'); L.hidden = false;
  L.innerHTML = `<div class="lcard"><div class="lhead"><img src="logo.png" alt="The Kinetic Loom" width="420" height="250"><span class="studio">Studio</span></div>
  ${LIVE ? `<form id="loginF" class="lform"><div class="fld"><label for="lE">Email</label><input id="lE" name="email" type="email" autocomplete="username" spellcheck="false" autocapitalize="none" required></div><div class="fld"><label for="lP">Password</label><input id="lP" name="password" type="password" autocomplete="current-password" required></div><p class="err" id="lErr">${esc(msg)}</p><button class="btn lmain" type="submit">Sign in</button><button class="btn lghost" type="button" id="lReset">Forgot Password?</button></form>`
      : `<div class="lform"><p class="small" style="margin:0 0 8px;color:var(--lgInk)">Demo mode: starts empty and saves on this device only. Try both logins to see the difference.</p><button class="btn lmain" data-demo="admin">Enter as a partner (sees money)</button><button class="btn lghost" data-demo="team">Enter as team member (no money)</button><p class="err">${esc(msg)}</p></div>`}</div>`;
  if (LIVE) {
    $('#loginF').onsubmit = async e => { e.preventDefault(); $('#lErr').textContent = 'Signing in…'; try { lsSet(IDLE_KEY, Date.now()); await B.signIn($('#lE').value.trim(), $('#lP').value); } catch (er) { $('#lErr').textContent = /network/.test(er.code || '') ? 'No internet. The first sign-in on a device needs internet.' : 'Wrong email or password.'; } };
    $('#lReset').onclick = async () => { const e = $('#lE').value.trim(); if (!e) { $('#lErr').textContent = 'Type your email first, then tap “Forgot password?”.'; return; } try { await B.reset(e); $('#lErr').textContent = 'Password reset email sent. Check your inbox.'; } catch { $('#lErr').textContent = 'Could not send the reset email. Check the address.'; } };
  } else L.querySelectorAll('[data-demo]').forEach(b => b.onclick = () => { lsSet(IDLE_KEY, Date.now()); B.signIn(b.dataset.demo); });
}
function showNoAccess(u) {
  $('#login').hidden = false; $('#top').hidden = true; $('#main').hidden = true;
  $('#login').innerHTML = `<div class="box"><div class="logo"><img src="logo.png" alt="The Kinetic Loom" width="420" height="250"></div><div class="card"><h2>Almost there</h2><p>Your sign-in works, but a partner still needs to give you access.</p><p class="small mute">Send this code to a partner. They add it in Admin → Team logins:</p><p class="b" style="font-size:18px;word-break:break-all;background:var(--paper2);padding:12px 12px;border-radius:12px">${esc(u.uid)}</p><div class="row"><button class="btn navy" id="cpy">Copy code</button><button class="btn ghost" id="retry">I've been added</button><button class="btn ghost" id="so">Sign out</button></div></div></div>`;
  $('#cpy').onclick = async () => { try { await navigator.clipboard.writeText(u.uid); toast('Copied'); } catch { toast('Select the code and copy it'); } };
  $('#retry').onclick = () => location.reload();
  $('#so').onclick = () => B.signOut();
}
// Auto sign-out after 30 minutes without use. Only happens when online, so nobody gets stuck signed out without internet.
const IDLE_MS = 30 * 60 * 1000, IDLE_KEY = 'tkl-last-active';
let idleTimer = null, lastMark = 0;
function markActive() { const n = Date.now(); if (n - lastMark > 30000) { lastMark = n; lsSet(IDLE_KEY, n); } }
function idleCheck() {
  if (!ME) return;
  const last = Number(lsGet(IDLE_KEY)) || Date.now();
  if (Date.now() - last > IDLE_MS && navigator.onLine) { ME = null; try { localStorage.removeItem(IDLE_KEY); } catch { } toast('Signed out after 30 minutes without use'); B.signOut(); }
}
function startIdleWatch() {
  const last = Number(lsGet(IDLE_KEY));
  if (last && Date.now() - last > IDLE_MS && navigator.onLine) { idleCheck(); return true; }
  lastMark = 0; markActive();
  if (idleTimer) return false;
  ['pointerdown', 'keydown', 'touchstart', 'scroll'].forEach(ev => window.addEventListener(ev, markActive, { passive: true }));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') idleCheck(); });
  window.addEventListener('online', idleCheck);
  idleTimer = setInterval(idleCheck, 60000);
  return false;
}
async function startApp(u) {
  const me = await B.getMe(u);
  if (!me || (me.role !== 'admin' && me.role !== 'team')) { showNoAccess(u); return; }
  unsubs.splice(0).forEach(f => { try { f(); } catch { } });
  ME = { ...me, uid: u.uid, email: me.email || u.email };
  if (startIdleWatch()) return;
  $('#login').hidden = true; $('#top').hidden = false; $('#bnav').hidden = false; $('#main').hidden = false; $('#demoNote').hidden = LIVE;
  $('#meBtn').textContent = (ME.name || ME.email || 'K').trim().charAt(0).toUpperCase();
  net();
  const cols = isAdmin() ? [...BASE_COLS, ...FIN_COLS] : BASE_COLS;
  let first = true; const timer = setTimeout(() => { if (first) toast(navigator.onLine ? 'Still loading — slow connection' : 'Offline — showing what is saved on this device'); }, 10000);
  for (const c of cols) unsubs.push(B.listen(c, o => { S[c] = o; if (first) { first = false; clearTimeout(timer); } schedule(); if (['deliverables', 'fin_terms', 'fin_scope', 'fin_invoices'].includes(c)) reconcileSoon(); }));
  render();
}

(async function boot() {
  try {
    if ('serviceWorker' in navigator && LIVE && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
    B = LIVE ? await liveBackend() : demoBackend();
  } catch (e) {
    console.error(e);
    $('#login').hidden = false; $('#login').innerHTML = `<div class="box card"><h2>Can't start</h2><p>The app couldn't load. If this is the first time on this device, connect to the internet and refresh.</p><button class="btn navy" id="retryStart">Try again</button></div>`; $('#retryStart').onclick = () => location.reload(); return;
  }
  B.onAuth(u => { if (u) startApp(u).catch(e => { console.error(e); showLogin('Something went wrong. Try again.'); }); else showLogin(); });
})();
