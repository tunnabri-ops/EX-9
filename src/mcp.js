#!/usr/bin/env node
'use strict';

// Minimal MCP stdio server (JSON-RPC 2.0, newline-delimited).
// Tools: search_services, cancel_plan, audit_subscriptions, renewal_calendar.

const readline = require('node:readline');
const { searchServices } = require('./catalog');
const { audit, cancelPlan, buildIcs } = require('./core');

const TOOLS = [
  {
    name: 'search_services',
    description: 'Search the subscription catalog by keyword and optional category. Returns direct cancel links and in-account paths.',
    inputSchema: {
      type: 'object',
      properties: { query: { type: 'string' }, category: { type: 'string' } },
    },
  },
  {
    name: 'cancel_plan',
    description: 'Step-by-step exit plan for a catalog service id, including retention traps, downgrade option and a support script.',
    inputSchema: {
      type: 'object',
      properties: { service: { type: 'string' }, tone: { type: 'string', enum: ['firm', 'polite'] } },
      required: ['service'],
    },
  },
  {
    name: 'audit_subscriptions',
    description: 'Audit a list of subscriptions: normalised monthly/yearly cost, next renewals, unused flags and potential savings.',
    inputSchema: {
      type: 'object',
      properties: { subscriptions: { type: 'array', items: { type: 'object' } } },
      required: ['subscriptions'],
    },
  },
  {
    name: 'renewal_calendar',
    description: 'Build an .ics calendar of renewal reminders (default 3 days before each renewal, next 12 months).',
    inputSchema: {
      type: 'object',
      properties: {
        subscriptions: { type: 'array', items: { type: 'object' } },
        leadDays: { type: 'number' },
      },
      required: ['subscriptions'],
    },
  },
];

function callTool(name, args = {}) {
  switch (name) {
    case 'search_services':
      return JSON.stringify(searchServices(args.query || '', args.category), null, 2);
    case 'cancel_plan':
      return cancelPlan(args.service, { tone: args.tone || 'firm' });
    case 'audit_subscriptions':
      return JSON.stringify(audit(args.subscriptions), null, 2);
    case 'renewal_calendar':
      return buildIcs(args.subscriptions, { leadDays: args.leadDays ?? 3 });
    default:
      throw new Error(`unknown tool: ${name}`);
  }
}

function handle(msg) {
  const { id, method, params } = msg;
  if (method === 'initialize') {
    return {
      jsonrpc: '2.0', id,
      result: {
        protocolVersion: params?.protocolVersion || '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: 'ex-9', version: '1.0.0' },
      },
    };
  }
  if (method === 'tools/list') return { jsonrpc: '2.0', id, result: { tools: TOOLS } };
  if (method === 'tools/call') {
    try {
      const text = callTool(params.name, params.arguments);
      return { jsonrpc: '2.0', id, result: { content: [{ type: 'text', text }] } };
    } catch (err) {
      return { jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: `error: ${err.message}` }], isError: true } };
    }
  }
  if (id === undefined) return null; // notification
  return { jsonrpc: '2.0', id, error: { code: -32601, message: `method not found: ${method}` } };
}

if (require.main === module) {
  const rl = readline.createInterface({ input: process.stdin });
  rl.on('line', (line) => {
    if (!line.trim()) return;
    let msg;
    try { msg = JSON.parse(line); } catch { return; }
    const reply = handle(msg);
    if (reply) process.stdout.write(JSON.stringify(reply) + '\n');
  });
}

module.exports = { TOOLS, callTool, handle };
