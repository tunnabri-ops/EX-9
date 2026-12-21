# EX-9 — Subscription Exit Planner

Find the real cancel page, see what your subscriptions actually cost per
year, and get reminded before they renew. Zero dependencies, runs entirely
on your own machine — no account, no tracking, no "we cancel for you"
service taking a cut.

Inspired by [hitxueliang/cancel-without-pain](https://github.com/hitxueliang/cancel-without-pain).

## What it does

- **Cancel directory** — 40 widely used services (streaming, software, AI
  tools, cloud, news, fitness, app stores) with the direct account-page
  link, the in-account path in words, a 1–3 difficulty rating, the
  retention trap to expect, and a cheaper downgrade worth considering
  before you cancel outright.
- **Exit plans** — a step-by-step markdown checklist per service: who
  actually bills you, what to export first, the exact screens, a
  support-chat script (firm or polite) for services that force contact,
  and the proof to keep afterwards.
- **Cost audit** — feed it your subscriptions as JSON; it normalises every
  billing cycle (weekly → biennial) to monthly/yearly totals, computes
  next renewal dates, flags anything unused for 30+ days as a cancel
  candidate, and totals the potential saving.
- **Renewal reminders** — generates a standard `.ics` calendar with an
  event a few days before each renewal for the next 12 months, including
  the cancel link in the event notes.
- **Local web studio** — search the directory, track your subscriptions in
  the browser, see totals and verdicts, download the reminder calendar.
- **MCP server** — four tools (`search_services`, `cancel_plan`,
  `audit_subscriptions`, `renewal_calendar`) so an AI agent can plan an
  exit with you.

## Quick start

Requires Node.js 18+. No install step.

```bash
node src/cli.js list --category streaming
node src/cli.js search adobe
node src/cli.js show adobe-cc
node src/cli.js plan audible
node src/cli.js script nyt --polite
node src/cli.js audit examples/subscriptions.json
node src/cli.js ics examples/subscriptions.json --lead 3 > renewals.ics
node src/server.js        # studio at http://127.0.0.1:4179
node src/mcp.js           # MCP stdio server
npm test                  # 23 tests
```

## Subscriptions file format

```json
[
  { "name": "Netflix", "service": "netflix", "amount": 15.49,
    "cycle": "monthly", "start": "2026-12-25", "usedDaysAgo": 2 },
  { "name": "Gym app", "amount": 120, "cycle": "yearly",
    "start": "2026-06-01", "usedDaysAgo": 90 }
]
```

- `cycle`: `weekly`, `monthly`, `quarterly`, `semiannual`, `yearly`, `biennial`
- `start`: start date or last renewal date (`YYYY-MM-DD`); the next renewal
  is computed from it. `renewal` is also accepted.
- `usedDaysAgo` (optional): 30 or more flags a cancel candidate.
- `keep: true` (optional): never flag this one.
- `service` (optional): catalog id, used to attach the cancel link to
  calendar reminders.

## Honest limits

- Providers move their account pages and change flows without notice. The
  links point at each provider's own account area and every entry includes
  the in-account path in words, but a page may have moved since this list
  was written. If a link lands somewhere unexpected, follow the written
  path from the provider's account home.
- EX-9 cannot cancel anything for you and never asks for your passwords.
  It tells you where to click and what to watch for; you do the clicking.
- Prices are whatever you enter — the catalog deliberately does not claim
  current pricing, which varies by country and changes often.
- Renewal dates are computed from the start date and cycle you provide;
  if a provider bills on a fixed calendar day instead, adjust `start`.

## Layout

```
src/catalog.js   the 40-service cancel directory
src/core.js      audit, renewal maths, exit plans, scripts, .ics builder
src/cli.js       command line interface
src/server.js    local studio server (127.0.0.1 only)
src/mcp.js       MCP stdio server (4 tools)
studio/          single-file web studio
examples/        sample subscriptions file
tests/           23 automated tests, no framework
```

## License

MIT
