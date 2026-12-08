// Measures the server paths that grow with the document: saving a board, the
// state read, and the history diff `GET /api/history` computes for every
// snapshot. It talks to a throwaway server, so the numbers are the real code,
// not a copy of it. Run with: node test/perf.mjs
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wbcraft-perf-'));
const port = 3960 + Math.floor(Math.random() * 30);
const base = `http://127.0.0.1:${port}`;
const child = spawn(process.execPath, ['server.js'], {
  cwd: app,
  env: { ...process.env, PORT: String(port), PORTS: '', WBCRAFT_DATA: path.join(tmp, 'boards.json') },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let log = '';
child.stdout.on('data', (d) => { log += d; });
child.stderr.on('data', (d) => { log += d; });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForServer() {
  for (let i = 0; i < 100; i += 1) {
    try {
      const res = await fetch(`${base}/api/state`);
      if (res.ok) return;
    } catch {
      // not listening yet
    }
    await sleep(100);
  }
  throw new Error(`server did not start: ${log}`);
}

function notes(count, prefix) {
  return Array.from({ length: count }, (_, i) => ({
    id: `${prefix}-${i}`,
    type: 'note',
    text: `Item ${i} — a line of writing that makes the payload realistic`,
    color: 'yellow',
    x: (i % 40) * 220,
    y: Math.floor(i / 40) * 180,
    w: 190,
    h: 150,
  }));
}

async function put(boards, baseRev) {
  const body = JSON.stringify({ boards, baseRev });
  const started = performance.now();
  const res = await fetch(`${base}/api/state`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body,
  });
  if (!res.ok) throw new Error(`PUT failed: ${res.status} ${await res.text()}`);
  const data = await res.json();
  return { ms: performance.now() - started, bytes: Buffer.byteLength(body), rev: data.rev };
}

async function get(url) {
  const started = performance.now();
  const res = await fetch(`${base}${url}`, { headers: { 'cache-control': 'no-cache' } });
  const text = await res.text();
  if (!res.ok) throw new Error(`GET ${url} failed: ${res.status}`);
  return { ms: performance.now() - started, bytes: Buffer.byteLength(text), text };
}

function report(label, ms, extra = '') {
  console.log(`${label.padEnd(44)}${ms.toFixed(1).padStart(8)} ms${extra}`);
}

async function scenario(name, boardCount, perBoard) {
  console.log(`\n--- ${name}: ${boardCount} board${boardCount === 1 ? '' : 's'} × ${perBoard} items ---`);
  const boards = Array.from({ length: boardCount }, (_, b) => ({
    id: `b${b}`,
    name: `Board ${b + 1}`,
    items: notes(perBoard, `b${b}`),
  }));
  const seed = await put(boards, -1);
  report('PUT state (seed)', seed.ms, `  ${(seed.bytes / 1024).toFixed(0)} KB`);
  let rev = seed.rev;
  const edits = [];
  for (let i = 0; i < 40; i += 1) {
    // Forty small edits leave the forty snapshots the history keeps.
    const target = boards[i % boards.length];
    target.items[0].text = `edit ${i}`;
    const out = await put(boards, rev);
    rev = out.rev;
    if (i >= 10) edits.push(out.ms);
  }
  report('PUT state (small edit, after warm-up)', edits.reduce((a, b) => a + b, 0) / edits.length);
  const state = await get('/api/state');
  report('GET state', state.ms, `  ${(state.bytes / 1024).toFixed(0)} KB`);
  const history = await get('/api/history');
  const snapshots = JSON.parse(history.text).snapshots?.length || 0;
  report(`GET history (${snapshots} snapshots, diff each)`, history.ms, `  ${(history.bytes / 1024).toFixed(0)} KB`);
  if (snapshots) report('  per snapshot diff', history.ms / snapshots);
}

try {
  await waitForServer();
  await scenario('one small board', 1, 10);
  await scenario('one large board', 1, 1000);
  await scenario('many boards', 8, 125);
  console.log('\nperf: done');
} finally {
  child.kill('SIGTERM');
  await sleep(300);
  fs.rmSync(tmp, { recursive: true, force: true });
}
