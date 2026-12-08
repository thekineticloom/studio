// Billing engine: services, rate periods (revisions), bill builders and bill totals. Pure functions.
import { addDays, inRange, isDate, cycleFor, fmtLong } from './dates.js';

export const CURRENCY = 'INR';
export const round2 = n => Math.round((Number(n) || 0) * 100) / 100;
export const num = v => { const n = Number(String(v ?? '').replace(/[^0-9.\-]/g, '')); return isFinite(n) ? n : 0; };
export const inr = n => { const v = round2(n), neg = v < 0; const s = Math.abs(v).toLocaleString('en-IN', { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 }); return (neg ? '−₹' : '₹') + s; };

// ---------- Services / deliverable types ----------
export const SERVICES = [
  ['videos', 'Videos'], ['photos', 'Photos'], ['posts', 'Posts'],
  ['social_media_management', 'Social media management'], ['strategy', 'Strategy'],
  ['business_management', 'Business management'], ['consultancy', 'Consultancy'], ['custom', 'Other / custom']
];
export const SERVICE_L = Object.fromEntries(SERVICES);
export const MEDIA_SERVICES = ['videos', 'photos', 'posts'];
const LEGACY_SERVICE = { social: 'social_media_management', video: 'videos', photo: 'photos', managed: 'business_management', other: 'custom', post: 'posts' };
export const normService = s => SERVICE_L[s] ? s : (LEGACY_SERVICE[s] || 'custom');

// Deliverable `type` → service. Old data uses 'video' / 'post'.
const TYPE_TO_SERVICE = { video: 'videos', post: 'posts', photo: 'photos' };
export const delService = d => normService(TYPE_TO_SERVICE[d.type] || d.type || 'custom');

// How a deliverable is billed: quota = in scope (covered by retainer / counted at the unit rate),
// extra = out of scope, charged separately, free = ₹0 (rollover, goodwill, package-covered).
export const BILLABLE = [['quota', 'In scope'], ['extra', 'Charge extra'], ['free', 'No charge (₹0)']];
export const billableOf = d => (d.billable === 'extra' || d.billable === 'free' || d.billable === 'quota') ? d.billable : (d.billing === 'package' ? 'free' : 'quota');

// ---------- Rate periods (revisions with effective dates) ----------
// terms.rates = [{ id, from, to, model, retainerAmount, retainerService, inScope[], unitRates{}, minUnits{}, chargeMinimum, description }]
// Old single-rate terms are read as one open-ended period, so historical data keeps working.
export function legacyPeriod(t) {
  const model = t.model === 'retainer' ? 'retainer' : t.model === 'flex' ? 'flex' : 'per_unit';
  return {
    id: 'legacy', from: t.startMonth ? `${t.startMonth}-01` : '2000-01-01', to: '',
    model, retainerAmount: num(t.amount), retainerService: normService(t.retainerService || 'social'),
    inScope: ['videos', 'posts'],
    unitRates: { videos: num(t.unitRate), photos: num(t.photoRate) }, minUnits: {}, chargeMinimum: false,
    description: t.description || ''
  };
}
export function periodsOf(t) {
  if (!t) return [];
  const list = Array.isArray(t.rates) ? t.rates.map(p => ({ ...p })) : t.model ? [legacyPeriod(t)] : [];
  return list.sort((a, b) => (a.from || '').localeCompare(b.from || ''));
}
export function periodAt(t, date) {
  const ps = periodsOf(t); let hit = null;
  for (const p of ps) if ((p.from || '') <= date && (!p.to || date <= p.to)) hit = p;
  return hit;
}
// Adds or replaces a revision; closes the previous period the day before. Returns a new rates array.
// replaceFrom: the start date of the period being edited (so moving its start date doesn't leave a copy behind).
export function addRevision(t, period, replaceFrom) {
  const ps = periodsOf(t).filter(p => p.from !== period.from && p.from !== replaceFrom);
  ps.push({ ...period });
  ps.sort((a, b) => a.from.localeCompare(b.from));
  // Each period runs until the day before the next one starts; the last one keeps its own end date (blank = open-ended).
  for (let i = 0; i < ps.length - 1; i++) ps[i].to = addDays(ps[i + 1].from, -1);
  const last = ps[ps.length - 1]; if (!(isDate(last.to) && last.to >= last.from)) last.to = '';
  return ps.map(p => ({ ...p, id: (!p.id || p.id === 'legacy') ? 'p-' + p.from : p.id }));
}
export function removeRevision(t, from) {
  const ps = periodsOf(t).filter(p => p.from !== from);
  if (!ps.length) return [];
  for (let i = 0; i < ps.length - 1; i++) ps[i].to = addDays(ps[i + 1].from, -1);
  ps[ps.length - 1].to = '';
  return ps.map(p => ({ ...p, id: (!p.id || p.id === 'legacy') ? 'p-' + p.from : p.id }));
}
export const unitRate = (period, service) => period ? num((period.unitRates || {})[service]) : 0;

// Next rate-review date: every N days from the current period start, or the next custom review date.
export function nextReview(t, today) {
  if (!t) return '';
  const r = t.review || {};
  const dates = (r.dates || []).filter(isDate).sort();
  const custom = dates.find(d => d >= today) || '';
  let every = '';
  if (num(r.everyDays) > 0) {
    const p = periodAt(t, today) || periodsOf(t).slice(-1)[0];
    if (p && isDate(p.from)) { every = addDays(p.from, num(r.everyDays)); }
  }
  if (!every && !custom && t.reviewMonth) return `${t.reviewMonth}-01`;
  if (every && custom) return every < custom ? every : custom;
  return every || custom;
}

// ---------- Lines and totals ----------
// line: { desc, service, qty, rate, included (₹0), refRate (standard value), scope: 'in'|'out', kind: 'item'|'carry', fromId }
export const lineAmount = x => (x.kind === 'carry' || x.included) ? 0 : round2(num(x.qty || 0) * num(x.rate));
export const lineRef = x => x.kind === 'carry' ? 0 : round2(num(x.qty || 0) * num(x.refRate != null && x.refRate !== '' ? x.refRate : x.rate));

// adjustment: { label, kind: 'discount'|'adjustment'|'credit', amount } (discounts and credits are negative)
export function billTotals(inv, carriedBalances = 0) {
  const items = (inv.items || []).filter(x => x.kind !== 'carry');
  const subtotal = round2(items.reduce((s, x) => s + lineAmount(x), 0));
  const reference = round2(items.reduce((s, x) => s + lineRef(x), 0));
  const adjustments = round2((inv.adjustments || []).reduce((s, a) => s + num(a.amount), 0));
  let goodwill = 0;
  // Agreed total: a goodwill bill, or a cycle bill sold as a bundle price. The gap to the listed lines is shown as one adjustment.
  if ((inv.billType === 'goodwill' || inv.billType === 'retainer' || inv.billType === 'per_unit') && inv.promised !== '' && inv.promised != null) goodwill = round2(num(inv.promised) - (subtotal + adjustments));
  const taxable = round2(subtotal + adjustments + goodwill);
  const tax = inv.tax && inv.tax.enabled ? round2(taxable * num(inv.tax.rate) / 100) : 0;
  const total = round2(taxable + tax);
  return { subtotal, reference, adjustments, goodwill, taxable, tax, total, broughtForward: round2(carriedBalances), amountDue: round2(total + carriedBalances) };
}

// ---------- Bill builders (return a draft; the person can edit every line before saving) ----------
const deliveredIn = (d, cycle) => d.status === 'delivered' && inRange(d.deliveredAt || d.dueDate, cycle.start, cycle.end);

// Retainer: one line for the retainer (in-scope media work) + a separate line for each out-of-scope extra.
export function buildRetainerBill({ client, terms, cycle, deliverables = [], itemRates = {}, adjustments = [] }) {
  const p = periodAt(terms, cycle.start) || periodAt(terms, cycle.end);
  const items = [];
  if (p && p.model === 'retainer' && num(p.retainerAmount) > 0) {
    items.push({ desc: `${p.description || 'Monthly retainer'} (${cycle.label})`, service: normService(p.retainerService || 'social_media_management'), qty: 1, rate: num(p.retainerAmount), scope: 'in', kind: 'item' });
  }
  for (const d of deliverables.filter(d => d.clientId === client.id && deliveredIn(d, cycle))) {
    const b = billableOf(d), svc = delService(d);
    const outOfScope = b === 'extra' || (b === 'quota' && p && Array.isArray(p.inScope) && !p.inScope.includes(svc));
    if (!outOfScope) continue;
    const ov = itemRates[d.id];
    items.push({ desc: d.title || SERVICE_L[svc], service: svc, qty: 1, rate: ov && ov.rate !== '' && ov.rate != null ? num(ov.rate) : unitRate(p, svc), refRate: unitRate(p, svc), scope: 'out', kind: 'item', deliverableId: d.id });
  }
  return { billType: 'retainer', kind: 'retainer', clientId: client.id, period: cycle.start.slice(0, 7), cycleKey: cycle.key, items, adjustments: adjustments.map(a => ({ label: a.reason || 'Scope adjustment', kind: 'adjustment', amount: num(a.amount), sourceId: a.id })) };
}

// Per unit (per video etc.): one line per delivered item at its rate, with per-item overrides; optional minimum top-up.
export function buildPerUnitBill({ client, terms, cycle, deliverables = [], itemRates = {}, adjustments = [] }) {
  const p = periodAt(terms, cycle.start) || periodAt(terms, cycle.end);
  const items = [], count = {};
  for (const d of deliverables.filter(d => d.clientId === client.id && deliveredIn(d, cycle)).sort((a, b) => (a.deliveredAt || a.dueDate || '').localeCompare(b.deliveredAt || b.dueDate || ''))) {
    const b = billableOf(d), svc = delService(d);
    if (b === 'free') continue;
    const std = unitRate(p, svc), ov = itemRates[d.id];
    const rate = ov && ov.rate !== '' && ov.rate != null ? num(ov.rate) : std;
    items.push({ desc: d.title || SERVICE_L[svc], service: svc, qty: 1, rate, refRate: std, scope: b === 'extra' ? 'out' : 'in', kind: 'item', deliverableId: d.id });
    count[svc] = (count[svc] || 0) + 1;
  }
  if (p && p.chargeMinimum) for (const [svc, min] of Object.entries(p.minUnits || {})) {
    const short = num(min) - (count[svc] || 0);
    if (short > 0) items.push({ desc: `Minimum commitment: ${short} more ${SERVICE_L[svc] ? SERVICE_L[svc].toLowerCase() : svc}`, service: svc, qty: short, rate: unitRate(p, svc), scope: 'in', kind: 'item' });
  }
  return { billType: 'per_unit', kind: 'project', clientId: client.id, period: cycle.start.slice(0, 7), cycleKey: cycle.key, items, adjustments: adjustments.map(a => ({ label: a.reason || 'Scope adjustment', kind: 'adjustment', amount: num(a.amount), sourceId: a.id })) };
}

// Shoot package: one priced line plus the bundled deliverables listed at ₹0.
export function buildPackageBill({ label, amount, inclusions = [] }) {
  return { billType: 'package', items: [
    { desc: label || 'Shoot package', service: 'custom', qty: 1, rate: num(amount), scope: 'in', kind: 'item' },
    ...inclusions.filter(x => num(x.qty) > 0).map(x => ({ desc: x.desc || SERVICE_L[x.service], service: normService(x.service), qty: num(x.qty), rate: 0, included: true, scope: 'in', kind: 'item' }))
  ] };
}

// Lump sum: one consolidated head; bill date = due date = payment date; paid in full on save.
export function buildLumpSum({ head, amount, date, mode }) {
  return { billType: 'lumpsum', items: [{ desc: head || 'Consolidated services', service: 'custom', qty: 1, rate: num(amount), scope: 'in', kind: 'item' }], issueDate: date, dueDate: date, lumpPayment: { date, amount: num(amount), method: mode || 'UPI' } };
}

export const BILL_TYPES = [
  ['retainer', 'Retainer (billing cycle)'], ['per_unit', 'Per video / per item (billing cycle)'], ['package', 'Shoot package (day rate + bundle)'],
  ['flat', 'Flat-rate job'], ['goodwill', 'Goodwill (promised amount)'], ['lumpsum', 'Lump sum, paid now'], ['custom', 'Custom bill']
];
export const BILL_TYPE_L = Object.fromEntries(BILL_TYPES);
export const legacyBillType = inv => inv.billType || (inv.kind === 'retainer' ? 'retainer' : inv.kind === 'onetime' ? 'custom' : 'custom');

// Next bill number: PREFIX-YYYY-NNN, one sequence per calendar year.
export function nextBillNo(invoices, prefix, dateS) {
  const pre = String(prefix || 'TKL').replace(/[^A-Za-z0-9]/g, '') || 'TKL', head = `${pre}-${(dateS || '').slice(0, 4)}-`;
  let max = 0; for (const i of invoices) if ((i.number || '').startsWith(head)) max = Math.max(max, parseInt(i.number.slice(head.length), 10) || 0);
  return head + String(max + 1).padStart(3, '0');
}

export const cycleOfClient = (terms, date) => cycleFor(date, terms && terms.cycle ? terms.cycle.anchorDay : 1);
export const quotaBasisOf = terms => (terms && terms.cycle && terms.cycle.quotaBasis === 'FOUR_WEEK_BLOCK') ? 'FOUR_WEEK_BLOCK' : 'CALENDAR_CYCLE';
export { fmtLong };
