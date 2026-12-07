// Accounting engine: bill status, receivables, carry-over, period summaries and the CA ledger. Pure functions.
// Income is counted once, on the bill that earned it. Payments live on exactly one bill each,
// so carrying a balance into a later bill never counts income or cash twice.
import { num, round2, billTotals, lineAmount, normService, SERVICE_L, legacyBillType, BILL_TYPE_L } from './billing.js';
import { inRange, addDays } from './dates.js';

export const isVoid = i => i.status === 'void';
export const isCredit = i => i.billType === 'credit_note';
export const billTotal = i => isVoid(i) ? 0 : (i.items ? billTotals(i).total : num(i.total));
export const paidOn = (i, upTo) => (i.payments || []).filter(p => !upTo || p.date <= upTo).reduce((s, p) => s + num(p.amount), 0);
export const creditsOn = (i, invs, upTo) => invs.filter(c => isCredit(c) && !isVoid(c) && c.against === i.id && (!upTo || c.issueDate <= upTo)).reduce((s, c) => s + Math.abs(billTotal(c)), 0);
export function balanceOf(i, invs = [], upTo) {
  if (isVoid(i) || isCredit(i)) return 0;
  if (upTo && i.issueDate > upTo) return 0;
  return round2(Math.max(0, billTotal(i) - paidOn(i, upTo) - creditsOn(i, invs, upTo)));
}

export const STATUS_L = { paid: 'Paid in Full', partial: 'Partially Paid', unpaid: 'Unpaid', overdue: 'Overdue', void: 'Void', credit: 'Credit Note', carried: 'Carried Forward' };
export function statusOf(i, invs, today) {
  if (isVoid(i)) return 'void';
  if (isCredit(i)) return 'credit';
  const bal = balanceOf(i, invs), paid = paidOn(i);
  if (bal <= 0) return 'paid';
  if (i.carry && i.carry.mode === 'next' && i.carry.toBill) return 'carried';
  const due = i.carry && i.carry.mode === 'settle' && i.carry.settleBy > (i.dueDate || '') ? i.carry.settleBy : i.dueDate;
  if (due && due < today) return 'overdue';
  return paid > 0 ? 'partial' : 'unpaid';
}

// Bills whose balance this bill brings forward (oldest first) and what is due in total.
export function broughtForward(i, invs) {
  const ids = i.carryIn || [];
  return ids.map(id => invs.find(x => x.id === id)).filter(Boolean).filter(x => !isVoid(x)).sort((a, b) => (a.issueDate || '').localeCompare(b.issueDate || ''))
    .map(x => ({ id: x.id, number: x.number, issueDate: x.issueDate, balance: balanceOf(x, invs) }));
}
export const amountDue = (i, invs) => round2(balanceOf(i, invs) + broughtForward(i, invs).reduce((s, x) => s + x.balance, 0));

// Splits one payment over brought-forward bills (oldest first) and then this bill. Returns [{billId, amount}].
export function allocatePayment(i, invs, amount) {
  let left = round2(num(amount)); const out = [];
  for (const x of broughtForward(i, invs)) { if (left <= 0) break; const a = Math.min(left, x.balance); if (a > 0) { out.push({ billId: x.id, amount: round2(a) }); left = round2(left - a); } }
  if (left > 0) out.push({ billId: i.id, amount: left });
  return out;
}

// Open balances marked "carry to next cycle" that are waiting for a client's next bill.
export const pendingCarry = (invs, clientId, cycleKey) => invs.filter(x => x.clientId === clientId && !isVoid(x) && !isCredit(x) && x.carry && x.carry.mode === 'next' && !x.carry.toBill && (!cycleKey || !x.carry.cycleKey || x.carry.cycleKey <= cycleKey) && balanceOf(x, invs) > 0);

// ---------- Period summary (any date range: a month, a client cycle, a financial year) ----------
export function summary(invs, expenses, a, b) {
  let billed = 0, credits = 0, received = 0, opening = 0, closing = 0, bills = 0;
  const byService = {}, adjustments = { discount: 0, goodwill: 0, tax: 0 };
  for (const i of invs) {
    if (isVoid(i)) continue;
    if (isCredit(i)) { if (inRange(i.issueDate, a, b)) credits -= Math.abs(billTotal(i)); continue; }
    if (inRange(i.issueDate, a, b)) {
      bills++; const t = billTotals(i); billed += t.total;
      for (const x of i.items || []) if (x.kind !== 'carry') { const s = normService(x.service); byService[s] = round2((byService[s] || 0) + lineAmount(x)); }
      adjustments.discount += t.adjustments; adjustments.goodwill += t.goodwill; adjustments.tax += t.tax;
    }
    received += (i.payments || []).filter(p => inRange(p.date, a, b)).reduce((s, p) => s + num(p.amount), 0);
  }
  const before = addDays(a, -1);
  for (const i of invs) { opening += balanceOf(i, invs, before); closing += balanceOf(i, invs, b); }
  const exp = expenses.filter(e => !e.void && inRange(e.date, a, b));
  const spent = exp.reduce((s, e) => s + num(e.amount), 0);
  const byHead = {}; for (const e of exp) byHead[e.head || 'Other'] = round2((byHead[e.head || 'Other'] || 0) + num(e.amount));
  const income = round2(billed + credits);
  return {
    range: { start: a, end: b }, bills,
    opening: round2(opening), billed: round2(billed), credits: round2(credits), income, received: round2(received), closing: round2(closing),
    expenses: round2(spent), netCash: round2(received - spent), netAccrual: round2(income - spent),
    collectionRate: opening + income > 0 ? round2(received / (opening + income) * 100) : 0,
    byService, byHead, adjustments: { discount: round2(adjustments.discount), goodwill: round2(adjustments.goodwill), tax: round2(adjustments.tax) }
  };
}

// Receivables ageing as of a date.
export function receivables(invs, today, nameOf = () => '') {
  return invs.filter(i => balanceOf(i, invs) > 0).map(i => {
    const days = i.dueDate ? Math.round((Date.parse(today) - Date.parse(i.dueDate)) / 86400000) : 0;
    return { id: i.id, number: i.number, party: nameOf(i), issueDate: i.issueDate, dueDate: i.dueDate, balance: balanceOf(i, invs), overdueDays: Math.max(0, days), status: statusOf(i, invs, today) };
  }).sort((x, y) => (x.dueDate || '').localeCompare(y.dueDate || ''));
}

// ---------- CA ledger: flat, one row per bill, receipt and expense ----------
export const LEDGER_COLUMNS = ['date', 'segment', 'entry_type', 'reference', 'party', 'head', 'description', 'cycle', 'bill_date', 'due_date', 'gross_amount', 'tax_amount', 'amount_received_or_paid', 'balance', 'status', 'payment_mode', 'payment_date', 'linked_reference', 'notes'];
export function ledger(invs, expenses, { nameOf = () => '', today = '', from = '', to = '' } = {}) {
  const rows = [], inR = d => (!from || d >= from) && (!to || d <= to);
  const byId = Object.fromEntries(invs.map(i => [i.id, i]));
  for (const i of invs) {
    const t = i.items ? billTotals(i) : { total: num(i.total), tax: 0 };
    const services = [...new Set((i.items || []).filter(x => x.kind !== 'carry').map(x => SERVICE_L[normService(x.service)]))].join(' + ');
    if (inR(i.issueDate)) rows.push({
      date: i.issueDate, segment: 'INCOME', entry_type: isCredit(i) ? 'CREDIT_NOTE' : 'BILL', reference: i.number || '', party: nameOf(i),
      head: isCredit(i) ? 'Credit note' : (BILL_TYPE_L[legacyBillType(i)] || 'Bill'), description: services || (i.items || []).map(x => x.desc).join('; '),
      cycle: i.cycleKey || i.period || '', bill_date: i.issueDate, due_date: i.dueDate || '',
      gross_amount: isVoid(i) ? 0 : (isCredit(i) ? -Math.abs(t.total) : t.total), tax_amount: isVoid(i) ? 0 : t.tax, amount_received_or_paid: isVoid(i) ? 0 : round2(paidOn(i)), balance: balanceOf(i, invs),
      status: STATUS_L[statusOf(i, invs, today)] || '', payment_mode: '', payment_date: '',
      linked_reference: isCredit(i) ? ((byId[i.against] || {}).number || '') : (i.carry && i.carry.toBill ? 'Carried to ' + ((byId[i.carry.toBill] || {}).number || '') : ''),
      notes: isVoid(i) ? `VOID: ${i.voidReason || ''}` : (i.notes || '')
    });
    if (isVoid(i)) continue;
    for (const p of i.payments || []) if (inR(p.date)) rows.push({
      date: p.date, segment: 'INCOME', entry_type: 'RECEIPT', reference: i.number || '', party: nameOf(i), head: 'Payment received', description: p.note || '',
      cycle: i.cycleKey || i.period || '', bill_date: i.issueDate, due_date: i.dueDate || '', gross_amount: 0, tax_amount: 0, amount_received_or_paid: round2(num(p.amount)),
      balance: '', status: '', payment_mode: p.method || '', payment_date: p.date, linked_reference: p.viaBill ? 'Paid via ' + ((byId[p.viaBill] || {}).number || '') : '', notes: ''
    });
  }
  for (const e of expenses) if (inR(e.date)) rows.push({
    date: e.date, segment: 'EXPENSE', entry_type: 'EXPENSE', reference: e.ref || '', party: e.vendor || '', head: e.head || 'Other', description: e.description || '',
    cycle: e.cycleKey || '', bill_date: '', due_date: '', gross_amount: e.void ? 0 : round2(num(e.amount)), tax_amount: 0, amount_received_or_paid: e.void ? 0 : round2(num(e.amount)),
    balance: 0, status: e.void ? 'Void' : 'Paid', payment_mode: e.mode || '', payment_date: e.date, linked_reference: e.clientName || '', notes: e.notes || ''
  });
  return rows.sort((a, b) => a.date.localeCompare(b.date) || a.segment.localeCompare(b.segment) || String(a.reference).localeCompare(String(b.reference)));
}

// Line-item register (one row per bill line), useful for a CA to split income by service.
export const ITEM_COLUMNS = ['bill_date', 'reference', 'party', 'bill_type', 'service', 'description', 'scope', 'qty', 'rate', 'standard_rate', 'amount', 'bill_status'];
export function itemRegister(invs, { nameOf = () => '', today = '', from = '', to = '' } = {}) {
  const rows = [];
  for (const i of invs) {
    if (isCredit(i) || (from && i.issueDate < from) || (to && i.issueDate > to)) continue;
    for (const x of i.items || []) if (x.kind !== 'carry') rows.push({
      bill_date: i.issueDate, reference: i.number || '', party: nameOf(i), bill_type: BILL_TYPE_L[legacyBillType(i)] || '', service: SERVICE_L[normService(x.service)],
      description: x.desc || '', scope: x.included ? 'Included (₹0)' : x.scope === 'out' ? 'Extra (out of scope)' : 'In scope', qty: num(x.qty || 0), rate: num(x.rate),
      standard_rate: x.refRate != null && x.refRate !== '' ? num(x.refRate) : num(x.rate), amount: isVoid(i) ? 0 : lineAmount(x), bill_status: STATUS_L[statusOf(i, invs, today)] || ''
    });
  }
  return rows.sort((a, b) => a.bill_date.localeCompare(b.bill_date));
}

// CSV that opens cleanly in Excel / Google Sheets (UTF-8 BOM, quoted text, plain numbers, ISO dates).
export function toCSV(rows, columns) {
  const q = v => { if (v == null) return ''; if (typeof v === 'number') return String(v); const s = String(v); return /[",\n\r]/.test(s) || /^[=+\-@]/.test(s) ? '"' + (/^[=+\-@]/.test(s) ? "'" : '') + s.replace(/"/g, '""') + '"' : s; };
  return '﻿' + [columns.join(','), ...rows.map(r => columns.map(c => q(r[c])).join(','))].join('\r\n');
}
