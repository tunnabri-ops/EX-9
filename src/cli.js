#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const { SERVICES, CATEGORIES, getService, searchServices } = require('./catalog');
const { audit, cancelPlan, supportScript, buildIcs } = require('./core');

const HELP = `EX-9 — subscription exit planner

Usage:
  ex9 list [--category <name>]        List catalog services (${SERVICES.length} entries)
  ex9 search <words...>               Search by name, category or keyword
  ex9 show <service-id>               Direct cancel link, path, trap, downgrade
  ex9 plan <service-id> [--polite]    Full step-by-step exit plan (markdown)
  ex9 script <service-id> [--polite]  Support-chat cancellation script
  ex9 audit <subs.json>               Monthly/yearly totals, unused flags, savings
  ex9 ics <subs.json> [--lead <days>] Renewal reminder calendar (.ics to stdout)

Categories: ${CATEGORIES.join(', ')}
Subscriptions file: JSON array of { name, service?, amount, cycle, start, usedDaysAgo?, keep? }
Cycles: weekly, monthly, quarterly, semiannual, yearly, biennial`;

function loadSubs(file) {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  return Array.isArray(data) ? data : data.subscriptions;
}

function printService(s) {
  console.log(`${s.id.padEnd(20)} ${s.name} [${s.category}] difficulty ${s.difficulty}/3`);
  console.log(`  ${s.url}`);
  console.log(`  path: ${s.path}`);
}

function main(argv) {
  const [cmd, ...rest] = argv;
  const polite = rest.includes('--polite');
  const args = rest.filter((a) => a !== '--polite');

  switch (cmd) {
    case 'list': {
      const i = args.indexOf('--category');
      const cat = i >= 0 ? args[i + 1] : null;
      searchServices('', cat).forEach(printService);
      break;
    }
    case 'search':
      searchServices(args.join(' ')).forEach(printService);
      break;
    case 'show': {
      const s = getService(args[0]);
      if (!s) throw new Error(`unknown service: ${args[0]} (try: ex9 search ${args[0] || ''})`);
      printService(s);
      console.log(`  watch out: ${s.trap}`);
      console.log(`  cheaper:   ${s.downgrade}`);
      break;
    }
    case 'plan':
      console.log(cancelPlan(args[0], { tone: polite ? 'polite' : 'firm' }));
      break;
    case 'script': {
      const s = getService(args[0]);
      if (!s) throw new Error(`unknown service: ${args[0]}`);
      console.log(supportScript(s, polite ? 'polite' : 'firm'));
      break;
    }
    case 'audit': {
      const report = audit(loadSubs(args[0]));
      console.log(`${report.count} subscriptions — ${report.monthlyTotal}/month, ${report.yearlyTotal}/year`);
      for (const r of report.rows) {
        const when = r.nextRenewal ? ` renews ${r.nextRenewal} (${r.daysLeft}d)` : '';
        console.log(`  ${r.name}: ${r.monthly}/mo (${r.amount}/${r.cycle})${when} — ${r.verdict}`);
      }
      if (report.cancelCandidates.length) {
        console.log(`Cancel candidates: ${report.cancelCandidates.join(', ')}`);
        console.log(`Potential saving: ${report.potentialMonthlySaving}/month, ${report.potentialYearlySaving}/year`);
      }
      if (report.renewingWithin7Days.length) {
        console.log(`Renewing within 7 days: ${report.renewingWithin7Days.join(', ')}`);
      }
      break;
    }
    case 'ics': {
      const i = args.indexOf('--lead');
      const leadDays = i >= 0 ? Number(args[i + 1]) : 3;
      process.stdout.write(buildIcs(loadSubs(args[0]), { leadDays }));
      break;
    }
    default:
      console.log(HELP);
      if (cmd && cmd !== 'help' && cmd !== '--help') process.exitCode = 1;
  }
}

if (require.main === module) {
  try { main(process.argv.slice(2)); }
  catch (err) { console.error(`error: ${err.message}`); process.exitCode = 1; }
}

module.exports = { main };
