'use strict';

const { getService } = require('./catalog');

// Billing cycles expressed in months for normalisation.
const CYCLES = { weekly: 12 / 52, monthly: 1, quarterly: 3, semiannual: 6, yearly: 12, biennial: 24 };

function round2(n) { return Math.round(n * 100) / 100; }

function monthlyCost(sub) {
  const months = CYCLES[sub.cycle || 'monthly'];
  if (!months) throw new Error(`unknown cycle: ${sub.cycle}`);
  const amount = Number(sub.amount);
  if (!Number.isFinite(amount) || amount < 0) throw new Error(`bad amount for ${sub.name || 'subscription'}`);
  return amount / months;
}

function addMonths(date, months) {
  const d = new Date(date.getTime());
  const day = d.getUTCDate();
  d.setUTCMonth(d.getUTCMonth() + months);
  if (d.getUTCDate() < day) d.setUTCDate(0); // clamp Jan 31 -> Feb 28
  return d;
}

function addCycle(date, cycle) {
  if (cycle === 'weekly') return new Date(date.getTime() + 7 * 86400000);
  const months = CYCLES[cycle || 'monthly'];
  if (!months) throw new Error(`unknown cycle: ${cycle}`);
  return addMonths(date, months);
}

// Next renewal strictly after `from`, given an anchor start/renewal date.
function nextRenewal(sub, from = new Date()) {
  if (!sub.start && !sub.renewal) return null;
  let d = new Date(sub.renewal || sub.start);
  if (Number.isNaN(d.getTime())) throw new Error(`bad date for ${sub.name || 'subscription'}`);
  const cycle = sub.cycle || 'monthly';
  let guard = 0;
  while (d <= from && guard++ < 10000) d = addCycle(d, cycle);
  return d;
}

function daysUntil(date, from = new Date()) {
  return Math.ceil((date.getTime() - from.getTime()) / 86400000);
}

// Audit a list of subscriptions:
// [{ name, service?, amount, cycle, start|renewal, usedDaysAgo?, keep? }]
function audit(subs, from = new Date()) {
  if (!Array.isArray(subs)) throw new Error('subscriptions must be an array');
  const rows = subs.map((sub) => {
    const monthly = monthlyCost(sub);
    const renewal = nextRenewal(sub, from);
    const unused = Number.isFinite(sub.usedDaysAgo) && sub.usedDaysAgo >= 30;
    return {
      name: sub.name || sub.service || 'unnamed',
      service: sub.service || null,
      amount: Number(sub.amount),
      cycle: sub.cycle || 'monthly',
      monthly: round2(monthly),
      yearly: round2(monthly * 12),
      nextRenewal: renewal ? renewal.toISOString().slice(0, 10) : null,
      daysLeft: renewal ? daysUntil(renewal, from) : null,
      unused,
      keep: sub.keep === true,
      verdict: sub.keep ? 'keep' : unused ? 'cancel candidate: unused 30+ days' : 'review',
    };
  }).sort((a, b) => b.monthly - a.monthly);

  const monthlyTotal = round2(rows.reduce((s, r) => s + r.monthly, 0));
  const candidates = rows.filter((r) => r.verdict.startsWith('cancel candidate'));
  return {
    count: rows.length,
    monthlyTotal,
    yearlyTotal: round2(monthlyTotal * 12),
    cancelCandidates: candidates.map((r) => r.name),
    potentialMonthlySaving: round2(candidates.reduce((s, r) => s + r.monthly, 0)),
    potentialYearlySaving: round2(candidates.reduce((s, r) => s + r.yearly, 0)),
    renewingWithin7Days: rows.filter((r) => r.daysLeft !== null && r.daysLeft <= 7).map((r) => r.name),
    rows,
  };
}

function supportScript(service, tone = 'firm') {
  const name = service ? service.name : 'your service';
  if (tone === 'polite') {
    return [
      `Hello, I would like to cancel my ${name} subscription, please.`,
      'Please confirm the cancellation, the final date of access, and that no further charges will be made.',
      'A confirmation email or reference number would be appreciated. Thank you.',
    ].join(' ');
  }
  return [
    `I am cancelling my ${name} subscription effective at the end of the current billing period.`,
    'Please do not offer discounts or pauses — my decision is final.',
    'Confirm in writing: (1) cancellation recorded, (2) last date of access, (3) no further charges to my payment method.',
    'If a retention offer is required by your script, note that I have declined it in advance.',
  ].join(' ');
}

// A step-by-step exit plan for one catalog service.
function cancelPlan(serviceId, opts = {}) {
  const service = typeof serviceId === 'string' ? getService(serviceId) : serviceId;
  if (!service) throw new Error(`unknown service: ${serviceId}`);
  const lines = [
    `# Cancel ${service.name}`,
    '',
    `Direct link: ${service.url}`,
    `In-account path: ${service.path}`,
    `Difficulty: ${'●'.repeat(service.difficulty)}${'○'.repeat(3 - service.difficulty)} (${service.difficulty}/3)`,
    '',
    '## Before you click',
    '- [ ] Check who actually bills you (provider, Apple, Google, PayPal). Cancel with the biller.',
    '- [ ] Export or download anything you would lose (files, playlists, credits, vault).',
    '- [ ] Note the renewal date and whether an early-termination fee applies.',
    '',
    '## Steps',
    `1. Open ${service.url} and sign in.`,
    `2. Follow: ${service.path}.`,
    '3. Decline pause/discount screens unless you genuinely want them.',
    '4. Reach the final confirmation screen — a survey or offer is not confirmation.',
    '',
    '## Watch out',
    service.trap,
    '',
    '## Cheaper alternative',
    service.downgrade,
    '',
    '## If support contact is required',
    supportScript(service, opts.tone || 'firm'),
    '',
    '## Proof to keep',
    '- [ ] Screenshot of the confirmation screen with the date visible.',
    '- [ ] Confirmation email saved outside the service mailbox.',
    '- [ ] Reference/case number, if given.',
    '- [ ] Calendar reminder on the renewal date to verify no charge appears.',
  ];
  return lines.join('\n');
}

function icsEscape(text) {
  return String(text).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

function icsDate(date) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

// Calendar reminders `leadDays` before each upcoming renewal (next 12 months,
// one event per subscription per renewal within that window).
function buildIcs(subs, opts = {}) {
  const from = opts.from || new Date();
  const leadDays = opts.leadDays ?? 3;
  const horizon = addMonths(from, 12);
  const events = [];
  for (const sub of subs) {
    let renewal = nextRenewal(sub, from);
    let guard = 0;
    while (renewal && renewal <= horizon && guard++ < 60) {
      const remind = new Date(renewal.getTime() - leadDays * 86400000);
      const service = sub.service ? getService(sub.service) : null;
      const desc = [
        `${sub.name || sub.service} renews ${renewal.toISOString().slice(0, 10)} for ${sub.amount} (${sub.cycle || 'monthly'}).`,
        service ? `Cancel: ${service.url} — ${service.path}` : 'Decide: keep, downgrade, or cancel before this date.',
      ].join('\n');
      events.push([
        'BEGIN:VEVENT',
        `UID:${icsEscape((sub.name || sub.service || 'sub').toLowerCase().replace(/[^a-z0-9]+/g, '-'))}-${renewal.toISOString().slice(0, 10)}@ex-9`,
        `DTSTAMP:${icsDate(from)}`,
        `DTSTART:${icsDate(remind)}`,
        `SUMMARY:${icsEscape(`Renewal soon: ${sub.name || sub.service}`)}`,
        `DESCRIPTION:${icsEscape(desc)}`,
        'END:VEVENT',
      ].join('\r\n'));
      renewal = addCycle(renewal, sub.cycle || 'monthly');
    }
  }
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//EX-9//Subscription Exit Planner//EN',
    ...events, 'END:VCALENDAR'].join('\r\n') + '\r\n';
}

module.exports = {
  CYCLES, monthlyCost, addMonths, addCycle, nextRenewal, daysUntil,
  audit, supportScript, cancelPlan, buildIcs,
};
