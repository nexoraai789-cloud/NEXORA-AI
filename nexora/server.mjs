/*
  NEXORA AI — local dev server (zero dependencies)
  ---------------------------------------------------------------------------
  Serves the static site from ./nexora-ai and runs the same secure AI test
  endpoint as Netlify Functions at /api/chat.

  Usage:
    npm run dev            (http://localhost:3000)

  Live AI is off until you set server variables. Copy .env.example to .env,
  add your provider key and restart. Never put the key in the browser code.

  The key is read on the server only. In production (Netlify) set the same
  variables in Site configuration -> Environment variables.
*/

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import chatHandler from './netlify/functions/chat.mjs';

const HERE = resolve(fileURLToPath(new URL('.', import.meta.url)));
const SITE_ROOT = resolve(join(HERE, 'nexora-ai'));
const PORT = Number(process.env.PORT || 3000);

function loadEnvFile() {
  const file = join(HERE, '.env');
  if (!existsSync(file)) return;
  let text = '';
  try { text = readFileSync(file, 'utf8'); } catch (error) { return; }
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq < 1) continue;
    const name = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!(name in process.env)) process.env[name] = value;
  }
}
loadEnvFile();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json'
};

async function serveApi(req, res, url) {
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    if (typeof value === 'string') headers.set(name, value);
  }
  if (!headers.has('x-forwarded-for')) headers.set('x-forwarded-for', req.socket.remoteAddress || 'local');
  // Request drops or rewrites the Host header, so keep the original host for the origin check.
  if (!headers.has('x-forwarded-host') && req.headers.host) headers.set('x-forwarded-host', req.headers.host);
  let body;
  if (req.method === 'POST') {
    const chunks = [];
    let size = 0;
    let tooLarge = false;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 256 * 1024) { tooLarge = true; break; }
      chunks.push(chunk);
    }
    if (tooLarge) {
      req.resume();
      res.writeHead(413, { 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: 'bad_request', message: 'The request is too large.' }));
      return;
    }
    body = Buffer.concat(chunks);
  }
  const request = new Request(url, { method: req.method, headers, body });
  const response = await chatHandler(request, { env: process.env });
  const outHeaders = {};
  response.headers.forEach((value, name) => { outHeaders[name] = value; });
  res.writeHead(response.status, outHeaders);
  res.end(Buffer.from(await response.arrayBuffer()));
}

async function serveStatic(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'content-type': 'text/plain; charset=utf-8', allow: 'GET, HEAD' });
    res.end('Method not allowed');
    return;
  }
  let pathname;
  try { pathname = decodeURIComponent(url.pathname); } catch (error) { pathname = '/'; }
  if (pathname === '/') pathname = '/index.html';
  let filePath = resolve(join(SITE_ROOT, normalize(pathname)));
  if (filePath !== SITE_ROOT && !filePath.startsWith(SITE_ROOT + sep)) {
    res.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }
  let info = null;
  try { info = await stat(filePath); } catch (error) { info = null; }
  if (info && info.isDirectory()) {
    filePath = join(filePath, 'index.html');
    try { info = await stat(filePath); } catch (error) { info = null; }
  }
  if (!info || !info.isFile()) {
    try {
      const page = await readFile(join(SITE_ROOT, 'pages', '404.html'));
      res.writeHead(404, { 'content-type': MIME['.html'], 'cache-control': 'no-cache' });
      res.end(page);
    } catch (error) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('Not found');
    }
    return;
  }
  try {
    const data = await readFile(filePath);
    res.writeHead(200, {
      'content-type': MIME[extname(filePath).toLowerCase()] || 'application/octet-stream',
      'cache-control': 'no-cache',
      'x-content-type-options': 'nosniff'
    });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch (error) {
    res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Server error');
  }
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://' + (req.headers.host || 'localhost'));
    if (url.pathname === '/api/chat' || url.pathname === '/api/chat/') {
      await serveApi(req, res, url);
      return;
    }
    await serveStatic(req, res, url);
  } catch (error) {
    console.error('dev server error:', error && error.message ? error.message : error);
    if (!res.headersSent) res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Server error');
  }
});

server.listen(PORT, '0.0.0.0', () => {
  const live = !!(process.env.AI_API_KEY && String(process.env.AI_API_KEY).trim());
  console.log('NEXORA AI dev server: http://localhost:' + PORT);
  console.log('Live AI test endpoint: ' + (live ? 'ON (' + (process.env.AI_MODEL || 'gpt-4o-mini') + ')' : 'OFF — local demo mode (set AI_API_KEY in .env to turn it on)'));
});
