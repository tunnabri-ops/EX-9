# EX-9 — subscription exit planner (agent skill)

Use when a user wants to cancel a subscription, audit recurring costs, or
set renewal reminders.

## Commands

- `node src/cli.js search <words>` — find a service in the 40-entry catalog.
- `node src/cli.js plan <service-id>` — full exit checklist (markdown).
- `node src/cli.js script <service-id> [--polite]` — support-chat script.
- `node src/cli.js audit <subs.json>` — monthly/yearly totals, unused
  flags, cancel candidates, potential savings.
- `node src/cli.js ics <subs.json> --lead 3` — renewal reminder calendar.
- `node src/mcp.js` — MCP stdio server with the same four capabilities.

## Rules

- Never ask for the user's passwords or payment details; EX-9 only points
  to the provider's own account pages.
- Warn that providers move pages: give the written in-account path along
  with the link.
- Check who actually bills (provider vs Apple/Google/PayPal) before
  telling the user where to cancel.
