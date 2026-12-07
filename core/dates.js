// Date and billing-cycle maths. Pure functions, no DOM.
// Every date is a 'YYYY-MM-DD' string. Maths runs on UTC day numbers, so there are no
// time-zone or daylight-saving off-by-one bugs, and leap years come from the calendar itself.

export const pad = n => String(n).padStart(2, '0');
const DAY = 86400000;
export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
export const parts = s => s.split('-').map(Number);
export const toDN = s => { const [y, m, d] = parts(s); return Date.UTC(y, m - 1, d) / DAY; };
export const fromDN = n => { const t = new Date(n * DAY); return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`; };
export const addDays = (s, n) => fromDN(toDN(s) + n);
export const diffDays = (a, b) => toDN(b) - toDN(a); // b - a
export const daysInMonth = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate(); // m is 1-12
export const isLeapYear = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
export const weekday = s => (new Date(toDN(s) * DAY).getUTCDay() + 6) % 7; // 0 = Monday … 6 = Sunday
export const mondayOf = s => addDays(s, -weekday(s));
export const sundayOf = s => addDays(s, 6 - weekday(s));
export const inRange = (s, a, b) => isDate(s) && s >= a && s <= b;
export const minDate = (a, b) => (a < b ? a : b);
export const maxDate = (a, b) => (a > b ? a : b);
// Today in the device's local calendar (India for this firm), never UTC.
export const today = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const nowISO = () => new Date().toISOString();

export const fmtShort = s => { if (!isDate(s)) return '—'; const [, m, d] = parts(s); return `${d} ${MON[m - 1]}`; };
export const fmtLong = s => { if (!isDate(s)) return '—'; const [y, m, d] = parts(s); return `${d} ${MON[m - 1]} ${y}`; };

// Adds n calendar months to (y, m), returning [y, m] with m 1-12.
export const shiftMonth = (y, m, n) => { const t = (y * 12 + (m - 1)) + n; return [Math.floor(t / 12), (t % 12) + 1]; };

// ---------- Billing cycles ----------
// anchorDay 1 = calendar month (1st to last day). anchorDay 2-28 = that day to the day before the
// same day next month (e.g. 15th to 14th). Kept at 28 or less so every month has the anchor day.
export const clampAnchor = a => Math.min(28, Math.max(1, Math.round(Number(a) || 1)));

export function cycleStartFor(s, anchorDay = 1) {
  const a = clampAnchor(anchorDay), [y, m, d] = parts(s);
  if (d >= a) return `${y}-${pad(m)}-${pad(a)}`;
  const [py, pm] = shiftMonth(y, m, -1);
  return `${py}-${pad(pm)}-${pad(a)}`;
}

export function makeCycle(start, anchorDay = 1) {
  const a = clampAnchor(anchorDay), [y, m] = parts(start);
  const [ny, nm] = shiftMonth(y, m, 1);
  const nextStart = `${ny}-${pad(nm)}-${pad(a)}`;
  const end = addDays(nextStart, -1);
  const label = a === 1 ? `${MONL[m - 1]} ${y}` : `${fmtShort(start)} – ${fmtLong(end)}`;
  return { key: start, start, end, anchorDay: a, label, days: diffDays(start, end) + 1, nextStart };
}

export const cycleFor = (s, anchorDay = 1) => makeCycle(cycleStartFor(s, anchorDay), anchorDay);

export function shiftCycle(cycle, n) {
  const [y, m] = parts(cycle.start), [ny, nm] = shiftMonth(y, m, n);
  return makeCycle(`${ny}-${pad(nm)}-${pad(cycle.anchorDay)}`, cycle.anchorDay);
}

export const cycleByKey = (key, anchorDay) => makeCycle(key, anchorDay ?? parts(key)[2]);

// Monday–Sunday week buckets inside a cycle; the first and last can be partial.
export function weeksIn(cycle) {
  const out = []; let s = cycle.start, i = 1;
  while (s <= cycle.end) {
    const e = minDate(sundayOf(s), cycle.end);
    const len = diffDays(s, e) + 1;
    out.push({ index: i++, start: s, end: e, days: len, partial: len < 7, label: `${fmtShort(s)} – ${fmtShort(e)}` });
    s = addDays(e, 1);
  }
  return out;
}

// The window a "monthly" quota covers. CALENDAR_CYCLE: the whole cycle.
// FOUR_WEEK_BLOCK: 28 days from the cycle start; any days left in the cycle after that are outside the quota window.
export const QUOTA_BASIS = { CALENDAR_CYCLE: 'CALENDAR_CYCLE', FOUR_WEEK_BLOCK: 'FOUR_WEEK_BLOCK' };
export function quotaWindow(cycle, basis = 'CALENDAR_CYCLE') {
  if (basis !== 'FOUR_WEEK_BLOCK') return { basis: 'CALENDAR_CYCLE', start: cycle.start, end: cycle.end, outside: null };
  const end = minDate(addDays(cycle.start, 27), cycle.end);
  const outside = end < cycle.end ? { start: addDays(end, 1), end: cycle.end, days: diffDays(end, cycle.end) } : null;
  return { basis, start: cycle.start, end, outside };
}

// Indian financial year (1 April – 31 March) containing a date.
export function financialYear(s) {
  const [y, m] = parts(s), startY = m >= 4 ? y : y - 1;
  return { start: `${startY}-04-01`, end: `${startY + 1}-03-31`, label: `FY ${startY}-${String(startY + 1).slice(2)}` };
}
