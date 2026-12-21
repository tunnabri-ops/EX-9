'use strict';

const assert = require('node:assert');
const { SERVICES, CATEGORIES, getService, searchServices } = require('../src/catalog');
const { monthlyCost, nextRenewal, audit, cancelPlan, supportScript, buildIcs } = require('../src/core');
const { handle, TOOLS } = require('../src/mcp');

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log(`ok - ${name}`); }
  catch (err) { console.error(`FAIL - ${name}: ${err.message}`); process.exitCode = 1; }
}

test('catalog has at least 35 services with unique ids', () => {
  assert.ok(SERVICES.length >= 35, `only ${SERVICES.length}`);
  assert.strictEqual(new Set(SERVICES.map((s) => s.id)).size, SERVICES.length);
});

test('every catalog entry is complete and links to https', () => {
  for (const s of SERVICES) {
    assert.ok(s.name && s.category && s.path && s.downgrade && s.trap, s.id);
    assert.ok(s.url.startsWith('https://'), s.id);
    assert.ok([1, 2, 3].includes(s.difficulty), s.id);
  }
});

test('categories are derived and sorted', () => {
  assert.deepStrictEqual(CATEGORIES, [...CATEGORIES].sort());
  assert.ok(CATEGORIES.includes('streaming') && CATEGORIES.includes('ai'));
});

test('getService is case-insensitive and returns null for unknown', () => {
  assert.strictEqual(getService('NETFLIX').name, 'Netflix');
  assert.strictEqual(getService('nope'), null);
});

test('search matches name, keyword and category filter', () => {
  assert.ok(searchServices('netflix').some((s) => s.id === 'netflix'));
  assert.ok(searchServices('credits').some((s) => s.id === 'audible'));
  assert.ok(searchServices('', 'ai').every((s) => s.category === 'ai'));
  assert.strictEqual(searchServices('zzz-no-match').length, 0);
});

test('monthlyCost normalises cycles', () => {
  assert.strictEqual(monthlyCost({ amount: 12, cycle: 'monthly' }), 12);
  assert.strictEqual(monthlyCost({ amount: 120, cycle: 'yearly' }), 10);
  assert.strictEqual(monthlyCost({ amount: 30, cycle: 'quarterly' }), 10);
  assert.ok(Math.abs(monthlyCost({ amount: 10, cycle: 'weekly' }) - 43.333) < 0.01);
});

test('monthlyCost rejects bad input', () => {
  assert.throws(() => monthlyCost({ amount: 5, cycle: 'daily' }), /unknown cycle/);
  assert.throws(() => monthlyCost({ amount: -1, cycle: 'monthly' }), /bad amount/);
});

test('nextRenewal rolls forward past today', () => {
  const from = new Date('2026-12-21T00:00:00Z');
  const d = nextRenewal({ start: '2026-01-15', cycle: 'monthly' }, from);
  assert.strictEqual(d.toISOString().slice(0, 10), '2027-01-15');
});

test('nextRenewal clamps month-end dates', () => {
  const from = new Date('2026-02-01T00:00:00Z');
  const d = nextRenewal({ start: '2026-01-31', cycle: 'monthly' }, from);
  assert.strictEqual(d.toISOString().slice(0, 10), '2026-02-28');
});

test('nextRenewal handles weekly and missing dates', () => {
  const from = new Date('2026-12-21T00:00:00Z');
  assert.strictEqual(
    nextRenewal({ start: '2026-12-01', cycle: 'weekly' }, from).toISOString().slice(0, 10),
    '2026-12-22');
  assert.strictEqual(nextRenewal({ cycle: 'monthly' }, from), null);
});

const FROM = new Date('2026-12-21T00:00:00Z');
const SUBS = [
  { name: 'Netflix', service: 'netflix', amount: 15.49, cycle: 'monthly', start: '2026-12-25', usedDaysAgo: 2 },
  { name: 'Gym app', amount: 120, cycle: 'yearly', start: '2026-06-01', usedDaysAgo: 90 },
  { name: 'Cloud', amount: 30, cycle: 'quarterly', start: '2026-12-23', keep: true },
];

test('audit totals normalise to monthly and yearly', () => {
  const r = audit(SUBS, FROM);
  assert.strictEqual(r.count, 3);
  assert.strictEqual(r.monthlyTotal, 35.49); // 15.49 + 10 + 10
  assert.strictEqual(r.yearlyTotal, 425.88);
});

test('audit flags unused subscriptions as cancel candidates', () => {
  const r = audit(SUBS, FROM);
  assert.deepStrictEqual(r.cancelCandidates, ['Gym app']);
  assert.strictEqual(r.potentialYearlySaving, 120);
});

test('audit respects keep flag and sorts by monthly cost', () => {
  const r = audit(SUBS, FROM);
  assert.strictEqual(r.rows[0].name, 'Netflix');
  assert.strictEqual(r.rows.find((x) => x.name === 'Cloud').verdict, 'keep');
});

test('audit lists renewals within 7 days', () => {
  const r = audit(SUBS, FROM);
  assert.ok(r.renewingWithin7Days.includes('Cloud')); // 2026-12-23
  assert.ok(r.renewingWithin7Days.includes('Netflix')); // 2026-12-25
});

test('audit rejects non-array input', () => {
  assert.throws(() => audit('nope'), /must be an array/);
});

test('cancelPlan contains link, trap, downgrade and proof checklist', () => {
  const plan = cancelPlan('adobe-cc');
  assert.match(plan, /account\.adobe\.com/);
  assert.match(plan, /early-termination fee/);
  assert.match(plan, /Photography/);
  assert.match(plan, /Screenshot of the confirmation/);
});

test('cancelPlan throws for unknown service', () => {
  assert.throws(() => cancelPlan('nope'), /unknown service/);
});

test('supportScript differs by tone and names the service', () => {
  assert.match(supportScript(getService('nyt'), 'firm'), /New York Times/);
  assert.match(supportScript(getService('nyt'), 'firm'), /decision is final/);
  assert.match(supportScript(getService('nyt'), 'polite'), /Thank you/);
});

test('buildIcs emits valid calendar with reminders before renewals', () => {
  const ics = buildIcs(SUBS, { from: FROM, leadDays: 3 });
  assert.ok(ics.startsWith('BEGIN:VCALENDAR'));
  assert.ok(ics.trimEnd().endsWith('END:VCALENDAR'));
  assert.match(ics, /SUMMARY:Renewal soon: Netflix/);
  assert.match(ics, /DTSTART:20261222/); // 3 days before 2026-12-25
  assert.match(ics, /netflix\.com\/account/);
});

test('buildIcs covers 12 months of monthly renewals', () => {
  const ics = buildIcs([SUBS[0]], { from: FROM, leadDays: 3 });
  assert.strictEqual((ics.match(/BEGIN:VEVENT/g) || []).length, 12);
});

test('MCP lists 4 tools and answers initialize', () => {
  assert.strictEqual(TOOLS.length, 4);
  const reply = handle({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} });
  assert.strictEqual(reply.result.serverInfo.name, 'ex-9');
});

test('MCP tools/call runs audit and search', () => {
  const search = handle({ jsonrpc: '2.0', id: 2, method: 'tools/call',
    params: { name: 'search_services', arguments: { query: 'spotify' } } });
  assert.match(search.result.content[0].text, /Spotify/);
  const auditReply = handle({ jsonrpc: '2.0', id: 3, method: 'tools/call',
    params: { name: 'audit_subscriptions', arguments: { subscriptions: SUBS } } });
  assert.match(auditReply.result.content[0].text, /monthlyTotal/);
});

test('MCP reports tool errors without crashing', () => {
  const reply = handle({ jsonrpc: '2.0', id: 4, method: 'tools/call',
    params: { name: 'cancel_plan', arguments: { service: 'nope' } } });
  assert.strictEqual(reply.result.isError, true);
});

console.log(`\n${passed} tests passed`);
if (process.exitCode) console.error('some tests FAILED');
