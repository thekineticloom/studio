// Deliverables: delivery confirmation and audit trail, quota cycles, week buckets, spillover. Pure functions.
// "Delivered" = approved by the client, whether or not they have posted it yet.
import { cycleFor, weeksIn, quotaWindow, inRange, shiftCycle, makeCycle, isDate } from './dates.js';
import { delService, billableOf, SERVICE_L } from './billing.js';

export const STATUSES = [['planned', 'Planned'], ['shooting', 'To shoot'], ['editing', 'Editing'], ['review', 'Client review'], ['delivered', 'Delivered (approved)'], ['scrapped', 'Scrapped (client rejected)']];
// Scrapped = dropped after the client said no. It is never billed and does not count toward quotas, schedules or overdue.
export const isScrapped = d => d.status === 'scrapped';
export const STATUS_L = Object.fromEntries(STATUSES);
export const TYPES = [['video', 'Video / reel'], ['post', 'Post / carousel'], ['photo', 'Photos'], ['social_media_management', 'Social media management'], ['strategy', 'Strategy'], ['business_management', 'Business management'], ['consultancy', 'Consultancy'], ['custom', 'Other / custom']];
export const TYPE_L = Object.fromEntries(TYPES);

const log = (d, entry) => [...(d.deliveryLog || []), entry].slice(-50);

// Patch for a status change. Moving to Delivered records the delivery date (today unless given) once;
// moving away from Delivered clears it. Every change is written to the deliverable's delivery log.
export function statusPatch(d, status, { date, by = '', at = new Date().toISOString(), cycleOf } = {}) {
  const p = { status, updatedAt: at, updatedBy: by };
  if (status === 'delivered' && d.status !== 'delivered') {
    p.deliveredAt = isDate(date) ? date : at.slice(0, 10);
    p.deliveredBy = by;
    p.deliveryLog = log(d, { at, by, action: 'delivered', date: p.deliveredAt });
    if (cycleOf) { const q = quotaCycleKey(d, cycleOf), got = cycleOf(p.deliveredAt).key; p.spill = q && got !== q ? { from: q, to: got } : null; }
  } else if (status !== 'delivered' && d.status === 'delivered') {
    p.deliveredAt = ''; p.deliveredBy = ''; p.spill = null;
    p.deliveryLog = log(d, { at, by, action: 'undelivered', date: d.deliveredAt || '', to: status });
  }
  if (status === 'scrapped' && d.status !== 'scrapped') p.deliveryLog = log({ deliveryLog: p.deliveryLog || d.deliveryLog }, { at, by, action: 'scrapped', from: d.status || '' });
  return p;
}
// Patch to correct a recorded delivery date (kept auditable).
export function correctDeliveryDate(d, date, { by = '', at = new Date().toISOString(), reason = '', cycleOf } = {}) {
  if (!isDate(date) || d.status !== 'delivered' || date === d.deliveredAt) return null;
  const p = { deliveredAt: date, updatedAt: at, updatedBy: by, deliveryLog: log(d, { at, by, action: 'date-corrected', from: d.deliveredAt || '', date, reason }) };
  if (cycleOf) { const q = quotaCycleKey(d, cycleOf), got = cycleOf(date).key; p.spill = q && got !== q ? { from: q, to: got } : null; }
  return p;
}

// The cycle whose quota a deliverable counts toward: set when planned, else its due date's cycle.
export function quotaCycleKey(d, cycleOf) {
  if (d.quotaCycle) return d.quotaCycle;
  const base = d.dueDate || d.deliveredAt || '';
  return isDate(base) ? cycleOf(base).key : '';
}
export const QTARGET = { videos: 'videos', posts: 'posts', photos: 'photos' };

// Everything the client's cycle view needs.
export function cycleView({ client, cycle, deliverables, basis = 'CALENDAR_CYCLE', scopeLog = [], today, anchorDay = 1 }) {
  const cycleOf = s => cycleFor(s, anchorDay);
  const mine = deliverables.filter(d => d.clientId === client.id && !isScrapped(d));
  const win = quotaWindow(cycle, basis);
  const qKey = d => quotaCycleKey(d, cycleOf);
  const quota = mine.filter(d => qKey(d) === cycle.key && billableOf(d) !== 'extra');
  const deliveredHere = mine.filter(d => d.status === 'delivered' && inRange(d.deliveredAt || d.dueDate, cycle.start, cycle.end));
  const counts = {};
  for (const svc of ['videos', 'posts', 'photos']) {
    const target = Number((client.targets || {})[svc]) || 0;
    const planned = quota.filter(d => delService(d) === svc);
    const inWindow = planned.filter(d => d.status === 'delivered' && inRange(d.deliveredAt || d.dueDate, win.start, win.end));
    if (target || planned.length) counts[svc] = { label: SERVICE_L[svc], target, planned: planned.length, delivered: inWindow.length, short: Math.max(0, target - inWindow.length) };
  }
  const weeks = weeksIn(cycle).map(w => ({
    ...w,
    scheduled: mine.filter(d => d.status !== 'delivered' && inRange(d.dueDate, w.start, w.end)).sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    delivered: mine.filter(d => d.status === 'delivered' && inRange(d.deliveredAt || d.dueDate, w.start, w.end)).sort((a, b) => (a.deliveredAt || '').localeCompare(b.deliveredAt || ''))
  }));
  const prevKey = shiftCycle(cycle, -1).key, nextKey = shiftCycle(cycle, 1).key;
  // Spill in: belongs to an earlier cycle's quota but delivered (or still pending) in this one.
  const spillIn = mine.filter(d => { const q = qKey(d); return q && q < cycle.key && (d.status === 'delivered' ? inRange(d.deliveredAt, cycle.start, cycle.end) : (today >= cycle.start && today <= cycle.end)); });
  // Spill out: this cycle's quota, not delivered inside the quota window (once that window has passed), or delivered after it.
  const spillOut = quota.filter(d => d.status === 'delivered' ? !inRange(d.deliveredAt || d.dueDate, win.start, win.end) : today > win.end);
  const outsideWindow = win.outside ? deliveredHere.filter(d => inRange(d.deliveredAt, win.outside.start, win.outside.end)) : [];
  const logged = scopeLog.filter(l => l.clientId === client.id && (l.cycleKey === cycle.key || l.toCycle === cycle.key)).sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  return { cycle, basis, window: win, counts, weeks, spillIn, spillOut, outsideWindow, logged, prevKey, nextKey, deliveredCount: deliveredHere.length };
}

// New ₹0 deliverables for a "roll over +N to next cycle" decision.
export function rolloverDocs({ clientId, type = 'video', n = 1, cycle, reason = '' }) {
  return Array.from({ length: Math.max(0, Math.round(n)) }, (_, k) => ({ clientId, type, title: `Rollover ${k + 1}${reason ? ': ' + reason : ''}`, status: 'planned', dueDate: cycle.end, quotaCycle: cycle.key, billable: 'free', rollover: true, notes: 'Added at no charge (scope rollover).' }));
}
export { cycleFor, makeCycle, shiftCycle, weeksIn, TYPE_L as DTYPE_L };
