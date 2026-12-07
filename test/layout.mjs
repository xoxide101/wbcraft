// Checks for js/core/layout.js — the layered flowchart auto-layout.
// Plain Node, no deps: `node test/layout.mjs`.
import { layoutLayered, layoutBounds } from '../js/core/layout.js';

let failures = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`ok   ${name}`);
  } catch (err) {
    failures += 1;
    console.log(`FAIL ${name}\n     ${err.message}`);
  }
}

function check(condition, message) {
  if (!condition) throw new Error(message);
}

const box = (id, w = 160, h = 80) => ({ id, w, h });
const rects = (items, positions) => items.map((it) => ({
  id: it.id, x: positions[it.id].x, y: positions[it.id].y, w: it.w, h: it.h,
}));
function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
function assertNoOverlap(items, positions) {
  const list = rects(items, positions);
  for (let i = 0; i < list.length; i += 1) {
    for (let j = i + 1; j < list.length; j += 1) {
      check(!overlaps(list[i], list[j]), `${list[i].id} overlaps ${list[j].id}`);
    }
  }
}

test('linear chain ranks top to bottom in one column', () => {
  const items = ['a', 'b', 'c', 'd', 'e'].map((id) => box(id));
  const arrows = [['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'e']].map(([from, to]) => ({ from, to }));
  const pos = layoutLayered(items, arrows);
  const ys = items.map((it) => pos[it.id].y);
  const xs = items.map((it) => pos[it.id].x);
  check(new Set(xs).size === 1, `expected one column, got x ${xs.join(',')}`);
  for (let i = 1; i < ys.length; i += 1) check(ys[i] > ys[i - 1], `y not increasing at ${i}: ${ys.join(',')}`);
  for (let i = 1; i < ys.length; i += 1) {
    check(ys[i] - ys[i - 1] >= 80, `ranks closer than the shape height at ${i}`);
  }
  assertNoOverlap(items, pos);
});

test('diamond puts the two branches on the same rank', () => {
  const items = ['a', 'b', 'c', 'd'].map((id) => box(id));
  const arrows = [['a', 'b'], ['a', 'c'], ['b', 'd'], ['c', 'd']].map(([from, to]) => ({ from, to }));
  const pos = layoutLayered(items, arrows);
  check(pos.b.y === pos.c.y, `branches not level: ${pos.b.y} vs ${pos.c.y}`);
  check(pos.b.x !== pos.c.x, 'branches stacked on each other');
  check(pos.a.y < pos.b.y, 'source not above the branches');
  check(pos.d.y > pos.b.y, 'join not below the branches');
  check(pos.d.x > Math.min(pos.b.x, pos.c.x) && pos.d.x < Math.max(pos.b.x, pos.c.x) + 160, 'join not between the branches');
  assertNoOverlap(items, pos);
});

test('a cycle still places every shape without overlapping', () => {
  const items = ['a', 'b', 'c'].map((id) => box(id));
  const arrows = [['a', 'b'], ['b', 'c'], ['c', 'a']].map(([from, to]) => ({ from, to }));
  const pos = layoutLayered(items, arrows);
  check(Object.keys(pos).length === 3, `expected 3 positions, got ${Object.keys(pos).length}`);
  for (const it of items) {
    check(Number.isFinite(pos[it.id].x) && Number.isFinite(pos[it.id].y), `${it.id} has no finite position`);
  }
  assertNoOverlap(items, pos);
});

test('unconnected shapes sit in their own band past the flow', () => {
  const items = [box('a'), box('b'), box('z')];
  const arrows = [{ from: 'a', to: 'b' }];
  const pos = layoutLayered(items, arrows);
  check(pos.z.y > pos.b.y, `loose shape not below the flow: ${pos.z.y} vs ${pos.b.y}`);
  check(pos.z.x !== pos.b.x || pos.z.y !== pos.b.y, 'loose shape placed on top of the flow');
  assertNoOverlap(items, pos);
});

test('a board with no links lays its shapes out in one row', () => {
  const items = [box('a'), box('b'), box('c')];
  const pos = layoutLayered(items, []);
  const ys = items.map((it) => pos[it.id].y);
  check(new Set(ys).size === 1, `expected one row, got y ${ys.join(',')}`);
  check(pos.b.x > pos.a.x && pos.c.x > pos.b.x, 'shapes not side by side');
  assertNoOverlap(items, pos);

  const single = layoutLayered([box('solo', 100, 60)], []);
  check(single.solo.x === 0 && single.solo.y === 0, `single shape not at the origin: ${JSON.stringify(single)}`);
});

test('LR lays the same chain out left to right', () => {
  const items = ['a', 'b', 'c'].map((id) => box(id));
  const arrows = [['a', 'b'], ['b', 'c']].map(([from, to]) => ({ from, to }));
  const pos = layoutLayered(items, arrows, { direction: 'LR' });
  const xs = items.map((it) => pos[it.id].x);
  const ys = items.map((it) => pos[it.id].y);
  check(new Set(ys).size === 1, `expected one row, got y ${ys.join(',')}`);
  for (let i = 1; i < xs.length; i += 1) check(xs[i] > xs[i - 1], `x not increasing: ${xs.join(',')}`);
  assertNoOverlap(items, pos);
});

test('mixed sizes never overlap', () => {
  const items = [box('a', 200, 60), box('b', 120, 160), box('c', 300, 90), box('d', 140, 140), box('e', 90, 90)];
  const arrows = [['a', 'b'], ['a', 'c'], ['b', 'd'], ['c', 'd'], ['d', 'e']].map(([from, to]) => ({ from, to }));
  const pos = layoutLayered(items, arrows, { gapX: 40, gapY: 50 });
  assertNoOverlap(items, pos);
});

test('repeat runs are identical and inputs are untouched', () => {
  const items = [box('a'), box('b'), box('c'), box('d')];
  const arrows = [{ from: 'a', to: 'b' }, { from: 'a', to: 'c' }, { from: 'b', to: 'd' }];
  const itemsBefore = JSON.stringify(items);
  const arrowsBefore = JSON.stringify(arrows);
  const first = layoutLayered(items, arrows);
  const second = layoutLayered(items, arrows);
  check(JSON.stringify(first) === JSON.stringify(second), 'two runs differ');
  check(JSON.stringify(items) === itemsBefore, 'items were mutated');
  check(JSON.stringify(arrows) === arrowsBefore, 'arrows were mutated');
});

test('origin, gaps and bounds are honoured', () => {
  const items = [box('a', 100, 40), box('b', 200, 60)];
  const arrows = [{ from: 'a', to: 'b' }];
  const pos = layoutLayered(items, arrows, { originX: 500, originY: 300, gapY: 20 });
  check(Math.min(pos.a.x, pos.b.x) >= 500, 'originX not applied');
  check(Math.min(pos.a.y, pos.b.y) >= 300, 'originY not applied');
  check(pos.b.y - (pos.a.y + 40) >= 20 - 1, `gapY too small: ${pos.b.y - (pos.a.y + 40)}`);
  const bounds = layoutBounds(pos, items);
  check(bounds.w >= 200 && bounds.h >= 120, `bounds too small: ${JSON.stringify(bounds)}`);
  check(bounds.x === Math.min(pos.a.x, pos.b.x), 'bounds.x is not the left edge');
});

test('self loops and unknown ids are ignored', () => {
  const items = [box('a'), box('b')];
  const pos = layoutLayered(items, [{ from: 'a', to: 'a' }, { from: 'a', to: 'b' }, { from: 'a', to: 'nope' }]);
  check(pos.a && pos.b, 'shapes not placed');
  check(pos.b.y > pos.a.y, 'self loop disturbed the ranking');
  check(!pos.nope, 'unknown id was placed');
  assertNoOverlap(items, pos);
});

test('empty input returns an empty map', () => {
  check(Object.keys(layoutLayered([], [])).length === 0, 'expected no positions');
});

if (failures) {
  console.log(`\n${failures} test${failures === 1 ? '' : 's'} failed`);
  process.exitCode = 1;
} else {
  console.log('\nall layout tests passed');
}
