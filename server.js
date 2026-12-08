#!/usr/bin/env node
'use strict';

// WBCraft server: serves the app, keeps the shared boards in one JSON file and
// exposes a small REST API (plus SSE) so the CLI, agents and browsers can work
// on the same boards at the same time.
//
//   node server.js            → http://localhost:8787
//   PORT=3000 node server.js
//
// No dependencies. Node 18+.

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = __dirname;
// Set when the server sits behind a path prefix, e.g. WBCRAFT_BASE=/craft/wbcraft
const BASE = (process.env.WBCRAFT_BASE || '').replace(/\/+$/, '');
// Plain HTTP on port 80 by default. PORT or PORTS (comma separated) override it;
// ports below 1024 need root (sudo node server.js).
const PORT_ARG = process.env.PORTS || process.env.PORT || '';
const PORTS = (PORT_ARG ? PORT_ARG.split(',') : ['80'])
  .map((value) => Number(String(value).trim()))
  .filter((value) => Number.isInteger(value) && value > 0 && value < 65536);
const IMPLICIT_PORT = !PORT_ARG;
const DATA_FILE = process.env.WBCRAFT_DATA
  ? path.resolve(process.env.WBCRAFT_DATA)
  : path.join(ROOT, 'data', 'boards.json');
const MAX_BODY = 16 * 1024 * 1024;
const MAX_HISTORY = 40;

// Rolling snapshots of whole states, so a wrong drag or a bad merge can be
// undone after the fact, not just with Ctrl/Cmd+Z in the same browser. They sit
// beside the data file so they survive a restart, and the newest 40 are kept.
const HISTORY_FILE = `${DATA_FILE}.history.json`;
const MAX_SNAPSHOTS = 40;
let snapshots = [];

function loadSnapshots() {
  try {
    const raw = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8'));
    if (Array.isArray(raw?.snapshots)) {
      snapshots = raw.snapshots.filter((s) => Number.isFinite(Number(s.rev)) && Array.isArray(s.boards));
    }
  } catch (err) {
    if (err.code !== 'ENOENT') console.warn('wbcraft: could not read', HISTORY_FILE, err.message);
  }
}
const NOTE_W = 190;
const NOTE_H = 150;

// What restoring a snapshot would change, counted against the live boards, so
// the history list can preview a save instead of restoring blind. The counts
// are also broken down per board, which is what a multi-board document needs.
function boardMeta(b) {
  return JSON.stringify({
    name: b?.name || '',
    surface: b?.surface || '',
    views: b?.views || [],
    sheets: (b?.sheets || []).map((s) => ({ id: s.id, name: s.name, kind: s.kind, shown: Boolean(s.shown) })),
  });
}

function historyDiff(snapBoards, nowBoards) {
  const out = {
    add: 0, remove: 0, changed: 0,
    commentsAdd: 0, commentsRemove: 0, commentsChanged: 0,
    boardsAdd: 0, boardsRemove: 0, metaChanged: 0,
    byBoard: [],
  };
  const snap = new Map((snapBoards || []).map((b) => [b.id, b]));
  const now = new Map((nowBoards || []).map((b) => [b.id, b]));
  const rows = [];
  const rowFor = (id, name) => {
    const row = {
      id, name: name || 'Untitled board', board: false, meta: false,
      add: 0, remove: 0, changed: 0,
      commentsAdd: 0, commentsRemove: 0, commentsChanged: 0,
    };
    rows.push(row);
    return row;
  };
  const compareList = (before, after, row, addKey, removeKey, changedKey) => {
    const a = new Map((before || []).map((x) => [x.id, x]));
    const b = new Map((after || []).map((x) => [x.id, x]));
    for (const [id, x] of a) {
      const other = b.get(id);
      if (!other) {
        row[addKey] += 1;
        out[addKey] += 1;
      } else if (JSON.stringify(x) !== JSON.stringify(other)) {
        row[changedKey] += 1;
        out[changedKey] += 1;
      }
    }
    for (const id of b.keys()) {
      if (a.has(id)) continue;
      row[removeKey] += 1;
      out[removeKey] += 1;
    }
  };
  for (const [id, b] of snap) {
    const other = now.get(id);
    const row = rowFor(id, other?.name || b.name);
    if (!other) {
      // The whole board is gone, so restoring brings it back.
      row.board = true;
      out.boardsAdd += 1;
      row.add = (b.items || []).length;
      row.commentsAdd = (b.comments || []).length;
      out.add += row.add;
      out.commentsAdd += row.commentsAdd;
      continue;
    }
    compareList(b.items, other.items, row, 'add', 'remove', 'changed');
    compareList(b.comments, other.comments, row, 'commentsAdd', 'commentsRemove', 'commentsChanged');
    // A rename, a surface change, a saved view or a sheet toggled on/off is a
    // real restore too — it used to be silently invisible in this diff.
    if (boardMeta(b) !== boardMeta(other)) {
      row.meta = true;
      out.metaChanged += 1;
    }
  }
  for (const [id, b] of now) {
    if (snap.has(id)) continue;
    const row = rowFor(id, b.name);
    row.board = true;
    out.boardsRemove += 1;
    row.remove = (b.items || []).length;
    row.commentsRemove = (b.comments || []).length;
    out.remove += row.remove;
    out.commentsRemove += row.commentsRemove;
  }
  out.byBoard = rows
    .filter((row) => row.board || row.meta || row.add || row.remove || row.changed
      || row.commentsAdd || row.commentsRemove || row.commentsChanged)
    .sort((a, b) => (
      (b.add + b.remove + b.changed + b.commentsAdd + b.commentsRemove + b.commentsChanged)
      - (a.add + a.remove + a.changed + a.commentsAdd + a.commentsRemove + a.commentsChanged)
    ));
  return out;
}

const TYPES = new Set(['note', 'text', 'box', 'image', 'stroke', 'arrow', 'trace']);
const PALETTE = new Set([
  'yellow', 'pink', 'blue', 'green', 'orange', 'white', 'mint',
  'lavender', 'peach', 'sky', 'rose', 'lemon', 'sage', 'grey',
]);
const SHEET_KINDS = new Set(['board', 'tracing', 'film']);

// Sheets are objects with stable ids; an old board's { tracing: { shown } }
// shape is migrated on load, and the three original ids are kept.
function normSheets(raw) {
  if (!Array.isArray(raw)) {
    const old = raw && typeof raw === 'object' ? raw : {};
    return [
      { id: 'base', name: 'Board', kind: 'board' },
      { id: 'tracing', name: 'Tracing paper', kind: 'tracing', shown: Boolean(old.tracing?.shown) },
      { id: 'film', name: 'Clear film', kind: 'film', shown: Boolean(old.film?.shown) },
    ];
  }
  const out = [];
  const seen = new Set();
  for (const s of raw) {
    if (!s || typeof s !== 'object') continue;
    const kind = SHEET_KINDS.has(s.kind) ? s.kind : 'tracing';
    const id = kind === 'board' ? 'base' : (typeof s.id === 'string' && s.id ? s.id.slice(0, 80) : newId('s'));
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({
      id,
      name: str(s.name, kind === 'board' ? 'Board' : 'Sheet').slice(0, 40),
      kind,
      ...(kind === 'board' ? {} : { shown: Boolean(s.shown) }),
    });
  }
  if (!out.some((s) => s.kind === 'board')) out.unshift({ id: 'base', name: 'Board', kind: 'board' });
  return out;
}
const SURFACES = new Set(['white', 'black', 'cork']);
const PEN_KINDS = new Set(['pen', 'marker', 'finetip', 'highlighter']);

const clone = (value) => JSON.parse(JSON.stringify(value));
const newId = (prefix = 'i') => `${prefix}-${crypto.randomBytes(6).toString('hex')}`;
const num = (value, fallback = 0) => (Number.isFinite(Number(value)) ? Number(value) : fallback);
const clampNum = (value, min, max, fallback) => Math.min(max, Math.max(min, num(value, fallback)));
const str = (value, fallback = '') => (typeof value === 'string' ? value : fallback);

// Rich text is a short run list beside the plain label; reject anything that
// does not spell exactly the same words.
function cleanRichRuns(runs, label) {
  if (!Array.isArray(runs) || !runs.length || runs.length > 400) return [];
  const out = [];
  for (const run of runs) {
    if (!run || typeof run.t !== 'string' || !run.t || run.t.length > 4000) return [];
    const item = { t: run.t };
    if (run.b === 1 || run.b === 0) item.b = run.b;
    if (run.i === 1 || run.i === 0) item.i = run.i;
    if (run.u === 1 || run.u === 0) item.u = run.u;
    if (typeof run.c === 'string' && run.c) item.c = run.c.slice(0, 80);
    out.push(item);
  }
  if (out.map((run) => run.t).join('') !== label) return [];
  return out.some((run) => run.b !== undefined || run.i !== undefined || run.u !== undefined || run.c !== undefined) ? out : [];
}

// Text formatting shared by notes, writing and shape labels.
function copyTextStyle(raw, it) {
  if (typeof raw.ink === 'string' && raw.ink) it.ink = raw.ink.slice(0, 80);
  if (raw.fontSize !== undefined) it.fontSize = clampNum(raw.fontSize, 7, 96, it.fontSize || 17);
  if (raw.fontWeight !== undefined) it.fontWeight = Number(raw.fontWeight) >= 600 ? 700 : 400;
  if (raw.fontStyle === 'italic') it.fontStyle = 'italic';
  if (raw.underline === true) it.underline = true;
  if (['left', 'center', 'right'].includes(raw.align)) it.align = raw.align;
}

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

// --------------------------------------------------------------------- state

let state = { rev: 0, boards: [] };
const history = new Map();
const clients = new Set();
let writeTimer = 0;

const BOX_MATERIALS = new Set([
  'tracing', 'film', 'indexCard', 'punched2', 'punched3', 'legalPad', 'graph',
  'binder', 'spiralNotebook', 'tablet', 'paperStack', 'notepadStack', 'binderStack',
]);

function normItem(raw, layerOverride) {
  if (!raw || typeof raw !== 'object' || !TYPES.has(raw.type)) {
    throw httpError(400, `item.type must be one of ${[...TYPES].join(', ')}`);
  }
  const it = { type: raw.type };
  it.id = typeof raw.id === 'string' && raw.id ? raw.id.slice(0, 80) : newId();
  const layer = layerOverride || raw.layer;
  if (typeof layer === 'string' && layer && layer !== 'base') it.layer = layer.slice(0, 80);

  switch (raw.type) {
    case 'note':
      it.x = num(raw.x, 0);
      it.y = num(raw.y, 0);
      it.w = clampNum(raw.w, 100, 4000, NOTE_W);
      it.h = clampNum(raw.h, 70, 4000, NOTE_H);
      it.text = str(raw.text, '');
      it.color = PALETTE.has(raw.color) ? raw.color : 'yellow';
      it.rot = clampNum(raw.rot, -30, 30, 0);
      if (raw.boxId) it.boxId = String(raw.boxId).slice(0, 80);
      copyTextStyle(raw, it);
      break;
    case 'text':
      it.x = num(raw.x, 0);
      it.y = num(raw.y, 0);
      it.text = str(raw.text, '');
      it.size = clampNum(raw.size, 8, 160, 26);
      it.w = clampNum(raw.w, 0, 20000, 0);
      it.h = clampNum(raw.h, 0, 20000, 0);
      copyTextStyle(raw, it);
      break;
    case 'box':
      it.x = num(raw.x, 0);
      it.y = num(raw.y, 0);
      it.w = clampNum(raw.w, 20, 20000, 320);
      it.h = clampNum(raw.h, 20, 20000, 240);
      it.label = str(raw.label, 'group');
      const rich = cleanRichRuns(raw.rich, it.label);
      if (rich.length) it.rich = rich;
      // Any registered shape key is allowed; the catalogue lives in the client
      // so new packs work without teaching the server about each one.
      if (typeof raw.shape === 'string' && /^[a-z][A-Za-z0-9]{0,23}$/.test(raw.shape)) it.shape = raw.shape;
      if (['bullet', 'decimal', 'lower-alpha', 'upper-alpha', 'lower-roman', 'upper-roman', 'padded'].includes(raw.list)) {
        it.list = raw.list;
      }
      if (typeof raw.color === 'string' && raw.color) it.color = raw.color.slice(0, 40);
      // Styling and rotation that come back from Visio or an SVG round trip.
      if (raw.angle !== undefined) it.angle = clampNum(raw.angle, -360, 360, 0);
      for (const key of ['fill', 'stroke', 'ink']) {
        if (typeof raw[key] === 'string' && raw[key]) it[key] = raw[key].slice(0, 80);
      }
      if (raw.strokeWidth !== undefined) it.strokeWidth = clampNum(raw.strokeWidth, 0.2, 24, 2.4);
      if (raw.fillOpacity !== undefined) it.fillOpacity = clampNum(raw.fillOpacity, 0.05, 1, 1);
      if (raw.fontSize !== undefined) it.fontSize = clampNum(raw.fontSize, 7, 80, 16);
      if (raw.fontWeight !== undefined) it.fontWeight = raw.fontWeight === 700 ? 700 : 400;
      if (raw.fontStyle === 'italic') it.fontStyle = 'italic';
      if (raw.underline === true) it.underline = true;
      if (['left', 'center', 'right'].includes(raw.align)) it.align = raw.align;
      if (raw.container === true) it.container = true;
      // A frame is a titled container: the title bar is drawn by the client and
      // dragging the frame carries what sits inside it.
      if (raw.frame === true) it.frame = true;
      // Detached Group Frames and File Folders stay detached across a save, a
      // reload and a sync; without this they re-attached on the next round trip.
      if (raw.holdInside === false) it.holdInside = false;
      if (BOX_MATERIALS.has(raw.material)) it.material = raw.material;
      // A picture can sit behind a shape's label, with the usual fit modes.
      if (typeof raw.img === 'string' && /^(data:image\/|https?:\/\/)/.test(raw.img)) {
        it.img = raw.img.slice(0, 4000000);
        it.imgW = clampNum(raw.imgW, 1, 20000, 100);
        it.imgH = clampNum(raw.imgH, 1, 20000, 100);
        it.imgFit = ['stretch', 'fill', 'whole', 'tile', 'centre'].includes(raw.imgFit) ? raw.imgFit : 'fill';
      }
      break;
    case 'trace': {
      const of = raw.of && typeof raw.of === 'object' ? raw.of : {};
      if (!of.item) throw httpError(400, 'trace.of.item is required');
      it.x = num(raw.x, 0);
      it.y = num(raw.y, 0);
      it.w = clampNum(raw.w, 80, 4000, 190);
      it.h = clampNum(raw.h, 70, 4000, 150);
      it.of = { board: str(of.board, '').slice(0, 80), item: String(of.item).slice(0, 80) };
      break;
    }
    case 'image':
      if (typeof raw.src !== 'string' || !raw.src) throw httpError(400, 'image.src is required');
      it.src = raw.src.slice(0, 4000000);
      it.x = num(raw.x, 0);
      it.y = num(raw.y, 0);
      it.w = clampNum(raw.w, 40, 8000, 420);
      it.h = clampNum(raw.h, 40, 8000, 310);
      break;
    case 'stroke': {
      const points = Array.isArray(raw.points)
        ? raw.points
          .filter((p) => Array.isArray(p) && p.length >= 2)
          .map(([x, y]) => [num(x, 0), num(y, 0)])
        : [];
      if (points.length < 2) throw httpError(400, 'stroke.points needs at least two [x, y] points');
      it.points = points;
      it.color = str(raw.color, '#23262d').slice(0, 40);
      it.width = clampNum(raw.width, 0.5, 80, 3);
      it.opacity = clampNum(raw.opacity, 0.05, 1, 0.9);
      if (PEN_KINDS.has(raw.kind)) it.kind = raw.kind;
      if (raw.kind === 'line') {
        it.kind = 'line';
        it.line = ['straight', 'squiggle', 'round', 'elbow'].includes(raw.line) ? raw.line : 'straight';
        it.ends = ['none', 'one', 'both', 'dot'].includes(raw.ends) ? raw.ends : 'none';
        it.dash = ['solid', 'dashed', 'dotted'].includes(raw.dash) ? raw.dash : 'solid';
      }
      break;
    }
    case 'arrow':
      if (raw.from) it.from = String(raw.from).slice(0, 80);
      if (raw.to) it.to = String(raw.to).slice(0, 80);
      for (const key of ['x1', 'y1', 'x2', 'y2']) {
        if (raw[key] !== undefined) it[key] = num(raw[key], 0);
      }
      if (!it.from && !Number.isFinite(it.x1)) {
        throw httpError(400, 'arrow needs from/to, or x1,y1,x2,y2');
      }
      if (raw.color) it.color = String(raw.color).slice(0, 40);
      it.line = ['straight', 'curve', 'routed', 'orthogonal'].includes(raw.line) ? raw.line : 'curve';
      it.ends = ['none', 'one', 'both', 'dot'].includes(raw.ends) ? raw.ends : 'one';
      // "none" is a connector with no visible line: only its label is drawn.
      it.dash = ['solid', 'dashed', 'dotted', 'none'].includes(raw.dash) ? raw.dash : 'solid';
      it.width = clampNum(raw.width, 1, 12, 2.4);
      if (raw.label !== undefined) {
        const label = str(raw.label, '').trim().slice(0, 80);
        if (label) it.label = label;
      }
      if (raw.labelSize !== undefined) it.labelSize = clampNum(raw.labelSize, 6, 72, 11);
      if (Array.isArray(raw.points)) {
        it.points = raw.points
          .filter((p) => p && Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.y)))
          .slice(0, 200)
          .map((p) => ({ x: num(p.x, 0), y: num(p.y, 0) }));
      }
      break;
    default:
      break;
  }
  if (raw.origin && typeof raw.origin === 'object') {
    const o = raw.origin;
    it.origin = {
      board: typeof o.board === 'string' ? o.board.slice(0, 80) : null,
      at: typeof o.at === 'string' ? o.at.slice(0, 40) : null,
      by: typeof o.by === 'string' ? o.by.slice(0, 40) : null,
    };
  }
  return it;
}

// Saved cameras travel with the board so a walk-through survives a reload.
function normViews(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((v) => v && Number.isFinite(Number(v.x)) && Number.isFinite(Number(v.y)))
    .slice(0, 30)
    .map((v, i) => ({
      id: typeof v.id === 'string' && v.id ? v.id.slice(0, 80) : `v${i + 1}`,
      name: str(v.name, `View ${i + 1}`).slice(0, 60),
      x: num(v.x, 0),
      y: num(v.y, 0),
      scale: clampNum(v.scale, 0.15, 4, 1),
    }));
}

function normComments(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((c) => c && Number.isFinite(Number(c.x)) && Number.isFinite(Number(c.y)) && String(c.text || '').trim())
    .slice(0, 200)
    .map((c, i) => ({
      id: typeof c.id === 'string' && c.id ? c.id.slice(0, 80) : `c${i + 1}`,
      itemId: typeof c.itemId === 'string' && c.itemId ? c.itemId.slice(0, 80) : null,
      x: num(c.x, 0),
      y: num(c.y, 0),
      text: String(c.text).trim().slice(0, 500),
      resolved: c.resolved === true,
      at: typeof c.at === 'string' ? c.at.slice(0, 40) : '',
      by: typeof c.by === 'string' ? c.by.slice(0, 40) : '',
      replies: (Array.isArray(c.replies) ? c.replies : [])
        .filter((r) => r && String(r.text || '').trim())
        .slice(0, 50)
        .map((r, j) => ({
          id: typeof r.id === 'string' && r.id ? r.id.slice(0, 80) : `r${i + 1}-${j + 1}`,
          text: String(r.text).trim().slice(0, 500),
          at: typeof r.at === 'string' ? r.at.slice(0, 40) : '',
          by: typeof r.by === 'string' ? r.by.slice(0, 40) : '',
        })),
    }));
}

function normBoard(raw) {
  const b = raw && typeof raw === 'object' ? raw : {};
  const sheets = normSheets(b.sheets);
  return {
    id: typeof b.id === 'string' && b.id ? b.id.slice(0, 80) : newId('b'),
    name: str(b.name, 'Untitled board').slice(0, 120),
    surface: SURFACES.has(b.surface) ? b.surface : 'white',
    views: normViews(b.views),
    comments: normComments(b.comments),
    sheets,
    sheet: sheets.some((s) => s.id === b.sheet) ? b.sheet : 'base',
    items: Array.isArray(b.items) ? b.items.map((it) => normItem(it, null)) : [],
  };
}

function load() {
  try {
    const raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    if (Array.isArray(raw?.boards)) {
      state = { rev: num(raw.rev, 0), boards: raw.boards.map(normBoard) };
      history.set(state.rev, clone(state));
      return;
    }
  } catch (err) {
    if (err.code !== 'ENOENT') console.warn('wbcraft: could not read', DATA_FILE, err.message);
  }
  state = { rev: 0, boards: [] };
  history.set(0, clone(state));
}

function persist() {
  clearTimeout(writeTimer);
  writeTimer = setTimeout(flush, 120);
}

async function flush() {
  clearTimeout(writeTimer);
  try {
    await fs.promises.mkdir(path.dirname(DATA_FILE), { recursive: true });
    const tmp = `${DATA_FILE}.${process.pid}.tmp`;
    await fs.promises.writeFile(tmp, JSON.stringify({ rev: state.rev, boards: state.boards }, null, 2));
    await fs.promises.rename(tmp, DATA_FILE);
    if (snapshots.length) {
      const histTmp = `${HISTORY_FILE}.${process.pid}.tmp`;
      await fs.promises.writeFile(histTmp, JSON.stringify({ snapshots }));
      await fs.promises.rename(histTmp, HISTORY_FILE);
    }
  } catch (err) {
    console.error('wbcraft: could not save', DATA_FILE, err.message);
  }
}

function broadcast(rev) {
  for (const res of clients) {
    try {
      res.write(`event: rev\ndata: ${JSON.stringify({ rev })}\n\n`);
    } catch {
      clients.delete(res);
    }
  }
}

function commit(boards) {
  state = { rev: state.rev + 1, boards };
  history.set(state.rev, clone(state));
  while (history.size > MAX_HISTORY) history.delete(history.keys().next().value);
  // A snapshot is the whole state, so very large boards (big images) would
  // multiply the disk use by forty; skip those rather than fill the volume.
  if (JSON.stringify(boards).length < 4_000_000) {
    snapshots.push({ rev: state.rev, at: new Date().toISOString(), boards: clone(boards) });
    while (snapshots.length > MAX_SNAPSHOTS) snapshots.shift();
  }
  persist();
  broadcast(state.rev);
  return state;
}

// -------------------------------------------------------------- 3-way merge

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const byId = (list) => new Map((list || []).map((it) => [it.id, it]));

function mergeItems(base, incoming, current) {
  const b0 = byId(base);
  const b1 = byId(incoming);
  const b2 = byId(current);
  // The client's order wins (that is how restacking persists); anything the
  // server has that the client never saw is kept at the end.
  const order = [...b1.keys(), ...[...b2.keys()].filter((id) => !b1.has(id))];
  const out = [];
  for (const id of order) {
    const i0 = b0.get(id);
    const i1 = b1.get(id);
    const i2 = b2.get(id);
    if (!i0) {
      // both sides may have added items since this base: keep every addition
      if (i1 && i2) out.push(same(i1, i2) ? i2 : i1);
      else out.push(i1 || i2);
      continue;
    }
    if (i1) {
      if (!i2) out.push(i1); // deleted on the server, edited by the client
      else out.push(same(i1, i0) ? i2 : i1); // untouched by the client → take the server's
      continue;
    }
    // the client removed it: delete unless the server changed it meanwhile
    if (i2 && !same(i2, i0)) out.push(i2);
  }
  return out;
}

function mergeBoard(b0, b1, b2) {
  const out = { ...b2 };
  for (const key of ['name', 'surface']) {
    if (b1[key] !== undefined && (!b0 || b1[key] !== b0[key])) out[key] = b1[key];
  }
  if (b1.sheets && (!b0 || !same(b1.sheets, b0.sheets))) out.sheets = b1.sheets;
  if (b1.views && (!b0 || !same(b1.views, b0.views))) out.views = b1.views;
  if (b1.comments && (!b0 || !same(b1.comments, b0.comments))) out.comments = b1.comments;
  out.items = mergeItems(b0?.items, b1.items || [], b2.items || []);
  return out;
}

function mergeBoards(baseBoards, incomingBoards, currentBoards) {
  const b0 = byId(baseBoards);
  const b1 = byId(incomingBoards);
  const b2 = byId(currentBoards);
  const out = [];
  const seen = new Set();
  for (const id of [...b2.keys(), ...[...b1.keys()].filter((x) => !b2.has(x))]) {
    if (seen.has(id)) continue;
    seen.add(id);
    const base = b0.get(id);
    const inc = b1.get(id);
    const cur = b2.get(id);
    if (!inc) {
      if (!cur) continue;
      if (!base || same(base, cur)) continue; // deliberate delete
      out.push(cur); // changed elsewhere, keep it
      continue;
    }
    if (!cur) {
      out.push(inc);
      continue;
    }
    out.push(mergeBoard(base, inc, cur));
  }
  return out;
}

// --------------------------------------------------------------------- HTTP

function sendJson(res, status, body, extra = {}) {
  const data = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'access-control-allow-origin': '*',
    ...extra,
  });
  res.end(data);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(httpError(413, 'body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(httpError(400, 'body must be JSON'));
      }
    });
    req.on('error', reject);
  });
}

function boardById(id) {
  const board = state.boards.find((b) => b.id === id);
  if (!board) throw httpError(404, `no board ${id}`);
  return board;
}

function boardSummary(b) {
  return {
    id: b.id,
    name: b.name,
    surface: b.surface,
    sheet: b.sheet,
    sheets: b.sheets,
    views: b.views.length,
    comments: b.comments.length,
    items: b.items.length,
    notes: b.items.filter((i) => i.type === 'note').length,
    ink: b.items.filter((i) => i.type === 'stroke').length,
    sheetItems: b.items.filter((i) => i.layer).length,
  };
}

function replaceBoard(next) {
  return state.boards.map((b) => (b.id === next.id ? next : b));
}

const API_MAP = {
  name: 'wbcraft',
  version: 1,
  docs: 'docs/API.md',
  collaboration: 'Every change bumps rev and is pushed to all connected browsers over /api/events.',
  endpoints: {
    'GET /api/health': 'server status and current rev',
    'GET /api/state': 'the whole document: { rev, boards }',
    'PUT /api/state': 'merge a client document in: { baseRev, boards }',
    'GET /api/events': 'server-sent events: event "rev" on every change',
    'GET /api/boards': 'board summaries',
    'POST /api/boards': '{ name?, surface? } -> new board',
    'GET /api/boards/:id': 'one board with its items',
    'PATCH /api/boards/:id': '{ name?, surface?, sheet?, sheets? }',
    'DELETE /api/boards/:id': 'remove a board',
    'POST /api/boards/:id/items': '{ items: [...] } or one item -> created items',
    'PATCH /api/boards/:id/items/:itemId': 'change fields on one item',
    'DELETE /api/boards/:id/items/:itemId': 'remove one item',
    'GET /api/history': 'rolling snapshots of the last saves',
    'POST /api/history/restore': '{ rev } -> put the server back to that save',
    'POST /api/boards/:id/clear': 'empty a board',
  },
  itemTypes: [...TYPES],
  sheetKinds: [...SHEET_KINDS],
  palette: [...PALETTE],
};

async function api(req, res, url) {
  const { pathname } = url;
  const method = req.method || 'GET';

  if (method === 'OPTIONS') {
    res.writeHead(204, {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
      'access-control-allow-headers': 'content-type',
      'access-control-max-age': '600',
    });
    return res.end();
  }

  if (pathname === '/api' || pathname === '/api/') return sendJson(res, 200, API_MAP);
  if (pathname === '/api/health') {
    return sendJson(res, 200, {
      ok: true, name: 'wbcraft', rev: state.rev, boards: state.boards.length, clients: clients.size,
    });
  }
  if (pathname === '/api/events') return events(req, res);

  if (pathname === '/api/state') {
    if (method === 'GET') return sendJson(res, 200, { rev: state.rev, boards: state.boards });
    if (method === 'PUT') {
      const body = await readBody(req);
      if (!Array.isArray(body.boards)) throw httpError(400, 'boards must be an array');
      const incoming = body.boards.map(normBoard);
      const baseRev = num(body.baseRev, -1);
      const base = history.get(baseRev) || clone(state);
      const merged = mergeBoards(base.boards, incoming, state.boards);
      const next = commit(merged);
      return sendJson(res, 200, { rev: next.rev, boards: next.boards });
    }
    throw httpError(405, 'GET or PUT /api/state');
  }

  if (pathname === '/api/boards') {
    if (method === 'GET') return sendJson(res, 200, { rev: state.rev, boards: state.boards.map(boardSummary) });
    if (method === 'POST') {
      const body = await readBody(req);
      const board = normBoard({ ...body, items: [] });
      board.id = newId('b');
      const next = commit([...state.boards, board]);
      return sendJson(res, 201, { rev: next.rev, board });
    }
    throw httpError(405, 'GET or POST /api/boards');
  }

  if (pathname === '/api/history') {
    if (method !== 'GET') throw httpError(405, 'GET /api/history');
    return sendJson(res, 200, {
      rev: state.rev,
      snapshots: snapshots.map((s) => ({
        rev: s.rev,
        at: s.at,
        boards: s.boards.map((b) => ({ id: b.id, name: b.name, items: (b.items || []).length })),
        diff: historyDiff(s.boards, state.boards),
      })),
    });
  }

  if (pathname === '/api/history/restore') {
    if (method !== 'POST') throw httpError(405, 'POST /api/history/restore');
    const body = await readBody(req);
    const wanted = num(body.rev, -1);
    const snap = snapshots.find((s) => s.rev === wanted);
    if (!snap) throw httpError(404, `no snapshot at rev ${wanted}`);
    const next = commit(snap.boards.map(normBoard));
    return sendJson(res, 200, { rev: next.rev, restored: wanted });
  }

  const match = pathname.match(/^\/api\/boards\/([^/]+)(?:\/(items|clear)(?:\/([^/]+))?)?$/);
  if (!match) throw httpError(404, `no route ${method} ${pathname}`);
  const board = boardById(decodeURIComponent(match[1]));
  const action = match[2];
  const itemId = match[3] ? decodeURIComponent(match[3]) : null;

  if (!action) {
    if (method === 'GET') return sendJson(res, 200, { rev: state.rev, board });
    if (method === 'PATCH') {
      const body = await readBody(req);
      const next = { ...board };
      if (typeof body.name === 'string' && body.name.trim()) next.name = body.name.trim().slice(0, 120);
      if (SURFACES.has(body.surface)) next.surface = body.surface;
      if (Array.isArray(body.sheets)) next.sheets = normSheets(body.sheets);
      else if (body.sheets && typeof body.sheets === 'object') {
        next.sheets = next.sheets.map((s) => (
          body.sheets[s.id] && typeof body.sheets[s.id].shown === 'boolean'
            ? { ...s, shown: body.sheets[s.id].shown }
            : s
        ));
      }
      if (body.sheet && next.sheets.some((s) => s.id === body.sheet)) next.sheet = body.sheet;
      const result = commit(replaceBoard(next));
      return sendJson(res, 200, { rev: result.rev, board: next });
    }
    if (method === 'DELETE') {
      let boards = state.boards.filter((b) => b.id !== board.id);
      if (!boards.length) boards = [normBoard({ name: 'Board 1', items: [] })];
      const result = commit(boards);
      return sendJson(res, 200, { rev: result.rev, boards: boards.map(boardSummary) });
    }
    throw httpError(405, 'GET, PATCH or DELETE a board');
  }

  if (action === 'clear') {
    if (method !== 'POST') throw httpError(405, 'POST /api/boards/:id/clear');
    const result = commit(replaceBoard({ ...board, items: [] }));
    return sendJson(res, 200, { rev: result.rev, board: { ...board, items: [] } });
  }

  if (action === 'items' && !itemId) {
    if (method !== 'POST') throw httpError(405, 'POST /api/boards/:id/items');
    const body = await readBody(req);
    const list = Array.isArray(body.items) ? body.items : Array.isArray(body) ? body : [body];
    if (!list.length) throw httpError(400, 'send { items: [...] } or one item');
    const layer = body.layer && board.sheets.some((s) => s.id === body.layer) ? body.layer : board.sheet;
    const created = list.map((raw) => normItem(raw, layer));
    const result = commit(replaceBoard({ ...board, items: [...board.items, ...created] }));
    return sendJson(res, 201, { rev: result.rev, board: board.id, items: created });
  }

  if (action === 'items' && itemId) {
    const existing = board.items.find((i) => i.id === itemId);
    if (!existing) throw httpError(404, `no item ${itemId}`);
    if (method === 'PATCH') {
      const body = await readBody(req);
      const merged = normItem({ ...existing, ...body, id: existing.id, type: existing.type }, existing.layer);
      const result = commit(replaceBoard({ ...board, items: board.items.map((i) => (i.id === itemId ? merged : i)) }));
      return sendJson(res, 200, { rev: result.rev, item: merged });
    }
    if (method === 'DELETE') {
      const result = commit(replaceBoard({ ...board, items: board.items.filter((i) => i.id !== itemId) }));
      return sendJson(res, 200, { rev: result.rev, board: board.id, item: itemId });
    }
    throw httpError(405, 'PATCH or DELETE an item');
  }

  throw httpError(404, `no route ${method} ${pathname}`);
}

function events(req, res) {
  res.writeHead(200, {
    'content-type': 'text/event-stream; charset=utf-8',
    'cache-control': 'no-cache, no-transform',
    connection: 'keep-alive',
    'access-control-allow-origin': '*',
  });
  res.write('retry: 1500\n\n');
  res.write(`event: rev\ndata: ${JSON.stringify({ rev: state.rev })}\n\n`);
  clients.add(res);
  const heartbeat = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clients.delete(res);
    }
  }, 20000);
  req.on('close', () => {
    clearInterval(heartbeat);
    clients.delete(res);
  });
}

// ------------------------------------------------------------------- static

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};

function serveStatic(req, res, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return sendJson(res, 405, { error: 'method not allowed' });
  let file;
  try {
    file = decodeURIComponent(pathname);
  } catch {
    return sendJson(res, 400, { error: 'bad path' });
  }
  if (file === '/' || file === '') file = '/index.html';
  const abs = path.resolve(ROOT, `.${file}`);
  const inside = abs === ROOT || abs.startsWith(ROOT + path.sep);
  const privatePath = /(^|[\\/])(data|node_modules|\.git)([\\/]|$)/.test(abs.slice(ROOT.length));
  if (!inside || privatePath) return sendJson(res, 404, { error: 'not found' });

  fs.stat(abs, (err, stat) => {
    if (err || !stat.isFile()) return sendJson(res, 404, { error: 'not found' });
    const type = MIME[path.extname(abs).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'content-type': type, 'cache-control': 'no-cache', 'content-length': stat.size });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(abs).on('error', () => res.destroy()).pipe(res);
  });
}

// --------------------------------------------------------------------- boot

async function handleRequest(req, res) {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    // Behind a reverse proxy that keeps its prefix (e.g. /craft/wbcraft/), strip
    // WBCRAFT_BASE so the app and its API are served as if they were at the root.
    if (BASE) {
      if (url.pathname === BASE) url.pathname = '/';
      else if (url.pathname.startsWith(`${BASE}/`)) url.pathname = url.pathname.slice(BASE.length);
    }
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    return serveStatic(req, res, url.pathname);
  } catch (err) {
    if (res.headersSent) return res.destroy();
    sendJson(res, err.status || 500, { error: err.message || 'server error' });
  }
}

const servers = [];

function startOn(port) {
  return new Promise((resolve) => {
    const server = http.createServer(handleRequest);
    const fail = (err) => {
      server.removeListener('listening', ok);
      if (err.code === 'EACCES' && port < 1024) {
        console.error(`WBCraft: port ${port} needs root — run "sudo node server.js", or set PORT=8080.`);
        if (IMPLICIT_PORT && port === 80) {
          console.error('WBCraft: starting on http://localhost:8080 instead.');
          resolve(startOn(8080));
          return;
        }
      } else if (err.code === 'EADDRINUSE') {
        console.error(`WBCraft: port ${port} is already in use — stop the other process or set PORT.`);
      } else {
        console.error(`WBCraft: could not listen on ${port}: ${err.message}`);
      }
      resolve(false);
    };
    const ok = () => {
      server.removeListener('error', fail);
      servers.push(server);
      console.log(`WBCraft on http://localhost:${port}${BASE}  (plain HTTP, data: ${DATA_FILE})`);
      resolve(true);
    };
    server.once('error', fail);
    server.once('listening', ok);
    server.listen(port, '0.0.0.0');
  });
}

process.on('SIGINT', async () => {
  await flush();
  process.exit(0);
});
process.on('SIGTERM', async () => {
  await flush();
  process.exit(0);
});

load();
loadSnapshots();
(async () => {
  for (const port of PORTS) await startOn(port);
  if (!servers.length) {
    console.error('WBCraft: no port could be opened.');
    process.exit(1);
  }
})();
