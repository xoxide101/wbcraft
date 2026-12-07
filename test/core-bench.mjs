import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { BoardIndex } from '../js/core/index.js';
import { DeltaHistory, captureState, applyDelta } from '../js/core/history.js';
import {
  shapePorts, portPoint, nearestPort, bestPortPair, routeOrthogonal, computeSnapGuides, itemRect,
} from '../js/core/geometry.js';
import { SHAPE_PACKS, ALL_SHAPES, visioFlowPath, shapeLabelInsets } from '../js/core/shapes.js';
import { alignItems, distributeItems, matchSize } from '../js/core/arrange.js';
import { LIST_STYLES, listMarker, listLines, romanNumeral, alphaNumeral } from '../js/core/lists.js';
import {
  normalizeRuns, runsText, runsEqual, hasRich, splitRunsLines, displayRuns, runsToHtml, wrapRuns, cleanRich, trimRuns,
} from '../js/core/rich.js';

// Build a realistic 500-shape + 600-connector Visio-scale diagram
function makeLargeBoard(nShapes = 500, nLinks = 600) {
  const items = [];
  for (let i = 0; i < nShapes; i++) {
    items.push({
      id: `s${i}`,
      type: 'box',
      shape: i % 3 === 0 ? 'decision' : 'process',
      x: (i % 25) * 180,
      y: Math.floor(i / 25) * 120,
      w: 140,
      h: 70,
      label: `Step ${i}`,
      color: 'blue',
    });
  }
  for (let i = 0; i < nLinks; i++) {
    const a = i % nShapes;
    const b = (i + 1 + (i % 7)) % nShapes;
    items.push({
      id: `l${i}`,
      type: 'arrow',
      from: `s${a}`,
      to: `s${b}`,
      line: 'orthogonal',
    });
  }
  return { id: 'b1', name: 'Stress Board', items };
}

// 1. Correctness tests for BoardIndex
{
  const b = makeLargeBoard(100, 150);
  const idx = new BoardIndex();
  assert.equal(idx.get(b, 's42').label, 'Step 42');
  assert.equal(idx.get(b, 'missing'), undefined);

  const attached = idx.linksFor(b, ['s0']);
  const expected = b.items.filter((it) => it.type === 'arrow' && (it.from === 's0' || it.to === 's0'));
  assert.equal(attached.size, expected.length, 'adjacency links match linear scan');

  const newArrow = { id: 'l_new', type: 'arrow', from: 's0', to: 's5', line: 'orthogonal' };
  b.items.push(newArrow);
  idx.onAdd(b, newArrow);
  assert.equal(idx.linksFor(b, ['s0']).size, expected.length + 1, 'incremental onAdd updates adjacency');
  console.log('ok   BoardIndex O(1) lookup & adjacency');
}

// 2. Correctness tests for DeltaHistory
{
  const b = makeLargeBoard(50, 40);
  const hist = new DeltaHistory(80);
  const getB = () => b;

  // Edit 1: move s10
  hist.push(b.id, captureState(b.items));
  b.items[10].x += 120;
  b.items[10].y += 45;
  hist.finalize(getB);

  // Edit 2: add a new shape and delete s5
  hist.push(b.id, captureState(b.items));
  b.items.splice(5, 1);
  b.items.push({ id: 's_extra', type: 'box', x: 10, y: 20, w: 100, h: 50, label: 'New' });
  hist.finalize(getB);

  assert.equal(hist.canUndo, true);
  assert.equal(hist.canRedo, false);

  // Undo Edit 2
  const e2 = hist.popUndo(getB);
  const r2 = applyDelta(b.items, e2.delta, 'undo');
  b.items = r2.items;
  assert.equal(r2.affected.size, 2, 'only 2 items affected on undo of add+delete');
  assert.ok(b.items.some((x) => x.id === 's5'), 'deleted s5 restored');
  assert.ok(!b.items.some((x) => x.id === 's_extra'), 'added s_extra removed');

  // Undo Edit 1
  const e1 = hist.popUndo(getB);
  const r1 = applyDelta(b.items, e1.delta, 'undo');
  b.items = r1.items;
  assert.equal(r1.affected.size, 1, 'only 1 item affected on undo of move');
  assert.equal(b.items.find((x) => x.id === 's10').x, (10 % 25) * 180);

  // Redo Edit 1
  const re1 = hist.popRedo(getB);
  const rr1 = applyDelta(b.items, re1.delta, 'redo');
  b.items = rr1.items;
  assert.equal(b.items.find((x) => x.id === 's10').x, (10 % 25) * 180 + 120);
  console.log('ok   DeltaHistory undo/redo & minimal affected DOM set');
}

// 2b. Correctness tests for Visio Geometry Core (ports, orthogonal router, alignment guides)
{
  const a = { id: 'a', type: 'box', shape: 'process', x: 0, y: 0, w: 120, h: 60 };
  const b = { id: 'b', type: 'box', shape: 'decision', x: 260, y: 120, w: 120, h: 60 };

  const portsA = shapePorts(a);
  assert.equal(portsA.length, 4);
  assert.deepEqual({ x: portPoint(a, 'e').x, y: portPoint(a, 'e').y }, { x: 120, y: 30 });
  assert.equal(nearestPort(a, { x: 118, y: 28 }).id, 'e');

  // Rotated 90 deg shape: East port rotates to bottom (60, 90)
  const rot = { id: 'r', type: 'box', x: 0, y: 0, w: 120, h: 60, angle: 90 };
  const pe = portPoint(rot, 'e');
  assert.ok(Math.abs(pe.x - 60) < 0.01 && Math.abs(pe.y - 90) < 0.01, 'rotated east port coordinates exact');

  // Best port pair picks E -> W for horizontal flow
  const pair = bestPortPair(a, b);
  assert.equal(pair.p1.id, 'e');
  assert.equal(pair.p2.id, 'w');

  // Every segment of orthogonal routes must be strictly horizontal or vertical
  const checkOrtho = (p1, p2, r1, r2, label) => {
    const mid = routeOrthogonal(p1, p2, r1, r2);
    const pts = [p1, ...mid, p2];
    for (let i = 1; i < pts.length; i++) {
      const dx = Math.abs(pts[i].x - pts[i - 1].x);
      const dy = Math.abs(pts[i].y - pts[i - 1].y);
      assert.ok(dx < 0.5 || dy < 0.5, `${label}: segment ${i} is orthogonal`);
    }
  };
  checkOrtho(pair.p1, pair.p2, itemRect(a), itemRect(b), 'Z-route');
  checkOrtho(portPoint(a, 'e'), portPoint(b, 'e'), itemRect(a), itemRect(b), 'C-route');
  checkOrtho(portPoint(a, 'e'), portPoint(b, 'n'), itemRect(a), itemRect(b), 'L-route');
  checkOrtho(portPoint(a, 'w'), portPoint(b, 'e'), itemRect(a), itemRect(b), 'Detour-route');

  // Obstacle avoidance: route between left & right boxes should detour around a blocking note in between
  const left = { id: 'l', type: 'box', x: 0, y: 100, w: 100, h: 60 };
  const right = { id: 'r', type: 'box', x: 400, y: 100, w: 100, h: 60 };
  const blocker = { x: 190, y: 80, w: 120, h: 100 };
  const avoided = routeOrthogonal(portPoint(left, 'e'), portPoint(right, 'w'), itemRect(left), itemRect(right), 22, [blocker]);
  const avoidPts = [portPoint(left, 'e'), ...avoided, portPoint(right, 'w')];
  assert.ok(avoided.some((pt) => pt.y < blocker.y || pt.y > blocker.y + blocker.h), 'orthogonal router detours around blocking note');
  for (let i = 1; i < avoidPts.length; i++) {
    assert.ok(Math.abs(avoidPts[i].x - avoidPts[i - 1].x) < 0.5 || Math.abs(avoidPts[i].y - avoidPts[i - 1].y) < 0.5, 'detour stays strictly orthogonal');
  }

  // Tight gap: shapes a few pixels apart must elbow inside the gap, not loop
  // up and over the source (the old stub check reversed direction here).
  const nearL = { id: 'nl', type: 'box', x: 0, y: 0, w: 120, h: 60 };
  const nearR = { id: 'nr', type: 'box', x: 130, y: 18, w: 120, h: 60 };
  const tight = routeOrthogonal(portPoint(nearL, 'e'), portPoint(nearR, 'w'), itemRect(nearL), itemRect(nearR));
  const tightPts = [portPoint(nearL, 'e'), ...tight, portPoint(nearR, 'w')];
  for (const pt of tightPts) {
    assert.ok(pt.x >= 119.5 && pt.x <= 130.5, 'tight gap route stays between the facing ports');
  }
  assert.ok(tight.length <= 2, 'tight gap route uses at most one elbow');

  const nearT = { id: 'nt', type: 'box', x: 0, y: 0, w: 120, h: 60 };
  const nearB = { id: 'nb', type: 'box', x: 18, y: 70, w: 120, h: 60 };
  const tightV = routeOrthogonal(portPoint(nearT, 's'), portPoint(nearB, 'n'), itemRect(nearT), itemRect(nearB));
  for (const pt of [portPoint(nearT, 's'), ...tightV, portPoint(nearB, 'n')]) {
    assert.ok(pt.y >= 59.5 && pt.y <= 70.5, 'tight vertical gap route stays between the facing ports');
  }

  // Smart alignment guides snap moving shape's left edge to neighbor's left edge
  const origin = new Map([['a', { x: 0, y: 0, w: 120, h: 60 }]]);
  const snap = computeSnapGuides(['a'], origin, 257, 10, [a, b], () => 'base', 'base', 8);
  assert.equal(snap.snappedX, true, 'snaps X to neighbor left edge');
  assert.equal(snap.dx, 260, 'exact aligned delta X');
  assert.equal(snap.guides.length, 1, 'emits vertical alignment guide');
  console.log('ok   Visio Geometry Core (ports, rotation, orthogonal router, alignment guides)');
}

// 2c. Correctness tests for Visio Shape Packs & Arrange (Align/Distribute/Match Size)
{
  assert.ok(Object.keys(ALL_SHAPES).length >= 30, '30+ Visio shapes across packs');
  for (const pack of SHAPE_PACKS) {
    for (const [id] of pack.shapes) {
      const d = visioFlowPath(id, 120, 60);
      assert.ok(d && d.startsWith('M '), `shape ${id} generates valid SVG path`);
    }
  }
  const s1 = { x: 10, y: 20, w: 100, h: 50 };
  const s2 = { x: 80, y: 120, w: 140, h: 70 };
  const s3 = { x: 310, y: 60, w: 100, h: 50 };
  assert.equal(alignItems([s1, s2, s3], 'top'), true);
  assert.equal(s2.y, 20);
  assert.equal(s3.y, 20);
  assert.equal(distributeItems([s1, s2, s3], 'h'), true);
  const gap1 = s2.x - (s1.x + s1.w);
  const gap2 = s3.x - (s2.x + s2.w);
  assert.ok(Math.abs(gap1 - gap2) <= 1, 'distribute H makes equal gaps');
  assert.equal(matchSize([s1, s2, s3], 'both'), true);
  assert.equal(s2.w, 100);
  assert.equal(s2.h, 50);
  console.log(`ok   Visio Shape Packs (${Object.keys(ALL_SHAPES).length} shapes: flowchart, network, UML, mind map, things) & Arrange (Align, Distribute, Match Size)`);
}

// 2c-2. Every shape leaves usable inner space at every size
{
  for (const id of Object.keys(ALL_SHAPES)) {
    for (const [w, h] of [[40, 40], [90, 45], [180, 90], [90, 180], [400, 220]]) {
      const p = shapeLabelInsets(id, w, h);
      assert.ok(p.left >= 0 && p.right >= 0 && p.top >= 0 && p.bottom >= 0, `${id} insets are positive`);
      assert.ok(p.left + p.right < w, `${id} keeps width at ${w}x${h}`);
      assert.ok(p.top + p.bottom < h, `${id} keeps height at ${w}x${h}`);
    }
  }
  console.log('ok   Shape label insets leave inside space at every size');
}

// 2d. List markers for box text
{
  assert.equal(LIST_STYLES.length, 8, 'seven list styles plus none');
  assert.equal(listMarker('bullet', 0), '\u2022 ');
  assert.equal(listMarker('decimal', 2), '3. ');
  assert.equal(listMarker('padded', 0), '01. ');
  assert.equal(listMarker('lower-alpha', 0), 'a. ');
  assert.equal(listMarker('lower-alpha', 26), 'aa. ');
  assert.equal(listMarker('upper-alpha', 27), 'AB. ');
  assert.equal(listMarker('lower-roman', 3), 'iv. ');
  assert.equal(listMarker('upper-roman', 8), 'IX. ');
  assert.equal(romanNumeral(1994), 'mcmxciv');
  assert.equal(alphaNumeral(52), 'az');
  assert.equal(listMarker('', 0), '', 'no style means no marker');
  assert.deepEqual(listLines('one\ntwo', 'decimal'), ['1. one', '2. two']);
  assert.deepEqual(listLines('one\r\ntwo', ''), ['one', 'two']);
  assert.deepEqual(listLines('', 'bullet'), ['\u2022 ']);
  console.log('ok   Box lists (bullets, decimal, a\u2013z, Roman, 01\u201399)');
}

// 2e. Rich text runs for boxes
{
  const runs = normalizeRuns([{ t: 'Hi ', b: 1 }, { t: 'there', b: 1 }, { t: '!' }]);
  assert.equal(runs.length, 2, 'equal-style runs merge');
  assert.equal(runs[0].t, 'Hi there');
  assert.equal(runsText(runs), 'Hi there!');
  assert.equal(hasRich(runs), true);
  assert.equal(hasRich([{ t: 'plain' }]), false);
  assert.equal(runsEqual(runs, normalizeRuns(runs.slice())), true);
  assert.equal(splitRunsLines([{ t: 'a\nb\nc', i: 1 }]).length, 3, 'newlines split runs');
  assert.equal(runsToHtml([{ t: '<b>&' }], {}), '&lt;b&gt;&amp;', 'HTML is escaped');
  assert.ok(runsToHtml([{ t: 'x', b: 1 }], { bold: false }).includes('font-weight:700'));
  assert.ok(runsToHtml([{ t: 'x', b: 0 }], { bold: true }).includes('font-weight:400'));
  assert.equal(runsToHtml([{ t: 'x', c: '#f00' }], { ink: '#f00' }), 'x', 'base ink adds no span');
  assert.deepEqual(displayRuns('one\ntwo', [], 'decimal'), [
    { t: '1. ' }, { t: 'one' }, { t: '\n' }, { t: '2. ' }, { t: 'two' },
  ]);
  const lines = wrapRuns([{ t: 'alpha beta gamma', i: 1 }], 8);
  assert.ok(lines.length >= 2, 'long runs wrap');
  assert.ok(lines.every((line) => line.every((run) => run.i === 1)), 'wrap keeps run style');
  assert.deepEqual(cleanRich([{ t: 'Hi', b: 1 }], 'Hi'), [{ t: 'Hi', b: 1 }]);
  assert.deepEqual(cleanRich([{ t: 'Hi', b: 1 }], 'No'), [], 'mismatched rich is rejected');
  assert.deepEqual(cleanRich([{ t: 'Hi' }], 'Hi'), [], 'plain runs are not rich');
  assert.deepEqual(trimRuns([{ t: '  hi  ', b: 1 }]), [{ t: 'hi', b: 1 }]);
  console.log('ok   Rich runs (styles, lists, wrapping, validation)');
}

// 3. Real Performance Benchmarks (500 shapes + 600 connectors)
{
  const b = makeLargeBoard(500, 600);
  const idx = new BoardIndex();
  idx.get(b, 's0'); // warm index

  // Benchmark A: 10,000 itemById lookups
  const t0 = performance.now();
  let sumOld = 0;
  for (let i = 0; i < 10000; i++) {
    const it = b.items.find((x) => x.id === `s${i % 500}`);
    sumOld += it.x;
  }
  const oldLookupMs = performance.now() - t0;

  const t1 = performance.now();
  let sumNew = 0;
  for (let i = 0; i < 10000; i++) {
    const it = idx.get(b, `s${i % 500}`);
    sumNew += it.x;
  }
  const newLookupMs = performance.now() - t1;
  assert.equal(sumOld, sumNew);

  // Benchmark B: 1,000 drag frames moving 1 shape (connector refresh sweep)
  const moved = new Set(['s123']);
  const t2 = performance.now();
  let visitsOld = 0;
  for (let f = 0; f < 1000; f++) {
    for (const it of b.items) {
      if (it.type !== 'arrow') continue;
      const from = b.items.find((x) => x.id === it.from);
      const to = b.items.find((x) => x.id === it.to);
      if (from && to) visitsOld++;
    }
  }
  const oldDragMs = performance.now() - t2;

  const t3 = performance.now();
  let visitsNew = 0;
  for (let f = 0; f < 1000; f++) {
    for (const it of idx.linksFor(b, moved)) {
      const from = idx.get(b, it.from);
      const to = idx.get(b, it.to);
      if (from && to) visitsNew++;
    }
  }
  const newDragMs = performance.now() - t3;

  // Benchmark C: Undo memory footprint across 50 edits on 500-shape diagram
  let fullSnapBytes = 0;
  const hist = new DeltaHistory(80);
  const getB = () => b;
  for (let step = 0; step < 50; step++) {
    fullSnapBytes += JSON.stringify(b.items).length;
    hist.push(b.id, captureState(b.items));
    b.items[step % 500].x += 10;
    hist.finalize(getB);
  }
  const deltaBytes = JSON.stringify(hist.undoStack).length;

  console.log('\n--- FlowCraft Core Benchmark (500 shapes + 600 connectors) ---');
  console.log(`itemById (10,000 lookups):   ${oldLookupMs.toFixed(2)} ms  ->  ${newLookupMs.toFixed(2)} ms  (${(oldLookupMs / Math.max(0.01, newLookupMs)).toFixed(1)}x faster)`);
  console.log(`Drag link sweep (1k frames): ${oldDragMs.toFixed(2)} ms (${visitsOld} visits)  ->  ${newDragMs.toFixed(2)} ms (${visitsNew} visits)  (${(oldDragMs / Math.max(0.01, newDragMs)).toFixed(1)}x faster)`);
  console.log(`Undo RAM (50 edits):         ${(fullSnapBytes / 1024).toFixed(1)} KB  ->  ${(deltaBytes / 1024).toFixed(1)} KB  (${(fullSnapBytes / Math.max(1, deltaBytes)).toFixed(1)}x smaller)`);
}
