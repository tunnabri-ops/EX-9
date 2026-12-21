#!/usr/bin/env node
'use strict';

// Local studio server: serves studio/index.html plus a small JSON API.
// Binds to 127.0.0.1 only; subscription data never leaves the machine.

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { SERVICES, CATEGORIES, searchServices } = require('./catalog');
const { audit, cancelPlan, buildIcs } = require('./core');

const STUDIO = path.join(__dirname, '..', 'studio', 'index.html');
const PORT = Number(process.env.PORT || 4179);

function send(res, status, type, body) {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(body);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => { data += chunk; if (data.length > 1e6) req.destroy(); });
    req.on('end', () => { try { resolve(JSON.parse(data || '{}')); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  try {
    if (url.pathname === '/' || url.pathname === '/index.html') {
      return send(res, 200, 'text/html; charset=utf-8', fs.readFileSync(STUDIO, 'utf8'));
    }
    if (url.pathname === '/api/catalog') {
      const q = url.searchParams.get('q') || '';
      const cat = url.searchParams.get('category') || undefined;
      return send(res, 200, 'application/json',
        JSON.stringify({ categories: CATEGORIES, services: searchServices(q, cat) }));
    }
    if (url.pathname === '/api/plan') {
      const id = url.searchParams.get('service');
      return send(res, 200, 'text/plain; charset=utf-8', cancelPlan(id));
    }
    if (url.pathname === '/api/audit' && req.method === 'POST') {
      const body = await readJson(req);
      return send(res, 200, 'application/json', JSON.stringify(audit(body.subscriptions || [])));
    }
    if (url.pathname === '/api/ics' && req.method === 'POST') {
      const body = await readJson(req);
      return send(res, 200, 'text/calendar; charset=utf-8',
        buildIcs(body.subscriptions || [], { leadDays: body.leadDays ?? 3 }));
    }
    return send(res, 404, 'text/plain', 'not found');
  } catch (err) {
    return send(res, 400, 'application/json', JSON.stringify({ error: err.message }));
  }
});

if (require.main === module) {
  server.listen(PORT, '127.0.0.1', () => {
    console.log(`EX-9 studio: http://127.0.0.1:${PORT} (${SERVICES.length} services in catalog)`);
  });
}

module.exports = { server };
