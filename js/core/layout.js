// FlowCraft Core: layered (Sugiyama-style) auto-layout for a flowchart.
// Pure and deterministic: it takes sizes and connections, returns top-left
// positions, and never moves or mutates the items it is given. The board wires
// this to "Lay out flowchart", so a graph drawn in any order can be squared up
// into ranks in one go.

const DEFAULT_W = 160;
const DEFAULT_H = 80;

function num(value, fallback) {
  return Number.isFinite(value) ? value : fallback;
}

// Only the sizes matter here: where a shape happens to sit today says nothing
// about where it belongs once the graph is ranked.
function prepare(items) {
  const list = [];
  const byId = new Map();
  for (const raw of items || []) {
    if (!raw || !raw.id || byId.has(raw.id)) continue;
    const entry = {
      id: raw.id,
      w: Math.max(20, num(raw.w, DEFAULT_W)),
      h: Math.max(20, num(raw.h, DEFAULT_H)),
      index: list.length,
    };
    list.push(entry);
    byId.set(entry.id, entry);
  }
  return { list, byId };
}

// Duplicate connectors, and connectors to ids that are not on the board, would
// otherwise weight the ranking twice, so they are dropped up front. A link to
// itself says nothing about order either.
function edgesFor(arrows, byId) {
  const seen = new Set();
  const edges = [];
  for (const raw of arrows || []) {
    if (!raw) continue;
    const from = byId.get(raw.from);
    const to = byId.get(raw.to);
    if (!from || !to || from === to) continue;
    const key = `${from.id}->${to.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    edges.push([from, to]);
  }
  return edges;
}

// A depth-first walk marks the edges that close a cycle. Dropping just those
// leaves a DAG while keeping every other edge, which is what the ranking needs;
// the loop itself still draws on the board, it just does not drive the order.
function backEdges(list, edges) {
  const out = new Map(list.map((it) => [it.id, []]));
  for (const [from, to] of edges) out.get(from.id).push(to);
  const state = new Map(); // 1 while on the stack, 2 once finished
  const back = new Set();
  for (const root of list) {
    if (state.get(root.id)) continue;
    state.set(root.id, 1);
    const stack = [{ node: root, next: 0 }];
    while (stack.length) {
      const frame = stack[stack.length - 1];
      const children = out.get(frame.node.id);
      if (frame.next >= children.length) {
        state.set(frame.node.id, 2);
        stack.pop();
        continue;
      }
      const child = children[frame.next];
      frame.next += 1;
      const mark = state.get(child.id) || 0;
      if (mark === 1) back.add(`${frame.node.id}->${child.id}`);
      else if (mark === 0) {
        state.set(child.id, 1);
        stack.push({ node: child, next: 0 });
      }
    }
  }
  return back;
}

function successorMap(list, edges) {
  const map = new Map(list.map((it) => [it.id, []]));
  for (const [from, to] of edges) map.get(from.id).push(to);
  return map;
}

function predecessorMap(list, edges) {
  const map = new Map(list.map((it) => [it.id, []]));
  for (const [from, to] of edges) map.get(to.id).push(from);
  return map;
}

// Longest-path ranking: every node sits one rank past its deepest predecessor,
// so a chain reads top to bottom and a branch shares the rank of its siblings.
function rankNodes(list, forward, succ) {
  const indeg = new Map(list.map((it) => [it.id, 0]));
  for (const [from, to] of forward) indeg.set(to.id, indeg.get(to.id) + 1);
  const rank = new Map(list.map((it) => [it.id, 0]));
  const queue = list.filter((it) => indeg.get(it.id) === 0).map((it) => it.id);
  const ordered = [];
  for (let head = 0; head < queue.length; head += 1) {
    const id = queue[head];
    ordered.push(id);
    for (const to of succ.get(id) || []) {
      rank.set(to.id, Math.max(rank.get(to.id), rank.get(id) + 1));
      indeg.set(to.id, indeg.get(to.id) - 1);
      if (indeg.get(to.id) === 0) queue.push(to.id);
    }
  }
  // Defensive: if a cycle survived the back-edge split, park the leftovers one
  // rank past everything that was ordered rather than dropping them.
  if (ordered.length < list.length) {
    const top = Math.max(0, ...ordered.map((id) => rank.get(id)));
    const seen = new Set(ordered);
    for (const it of list) if (!seen.has(it.id)) rank.set(it.id, top + 1);
  }
  return rank;
}

// Barycentre ordering: each shape is pulled toward the average position of the
// shapes it connects to in the neighbouring rank, twice downward and twice
// upward. Sorts are stable, so ties keep the order they already had and the
// result depends only on input order.
function orderRanks(list, rank, preds, succs) {
  const levels = [];
  for (const it of list) {
    const r = rank.get(it.id) || 0;
    if (!levels[r]) levels[r] = [];
    levels[r].push(it);
  }
  const bands = levels.filter(Boolean);
  for (const band of bands) band.sort((a, b) => a.index - b.index);

  const at = new Map();
  const sync = () => {
    for (const band of bands) band.forEach((it, i) => at.set(it.id, i));
  };
  sync();

  const reorder = (band, near) => {
    const score = new Map();
    for (const it of band) {
      const links = near.get(it.id) || [];
      let total = 0;
      let count = 0;
      for (const other of links) {
        const pos = at.get(other.id);
        if (pos !== undefined) {
          total += pos;
          count += 1;
        }
      }
      score.set(it.id, count ? total / count : at.get(it.id));
    }
    band.sort((a, b) => score.get(a.id) - score.get(b.id));
    sync();
  };

  for (let sweep = 0; sweep < 2; sweep += 1) {
    for (let r = 1; r < bands.length; r += 1) reorder(bands[r], preds);
    for (let r = bands.length - 2; r >= 0; r -= 1) reorder(bands[r], succs);
  }
  return bands;
}

export function layoutLayered(items, arrows, opts = {}) {
  const { list, byId } = prepare(items);
  if (!list.length) return {};
  const isTB = opts.direction !== 'LR';
  const gapX = Math.max(0, num(opts.gapX, 60));
  const gapY = Math.max(0, num(opts.gapY, 90));
  const originX = num(opts.originX, 0);
  const originY = num(opts.originY, 0);

  const allEdges = edgesFor(arrows, byId);
  const back = backEdges(list, allEdges);
  const forward = allEdges.filter(([from, to]) => !back.has(`${from.id}->${to.id}`));
  const succ = successorMap(list, forward);
  const preds = predecessorMap(list, forward);

  const linked = new Set();
  for (const [from, to] of allEdges) {
    linked.add(from.id);
    linked.add(to.id);
  }
  const flow = list.filter((it) => linked.has(it.id));
  // With no links at all every shape is a band of its own; the loose-shape band
  // below only exists to keep the unconnected ones out of a connected flow.
  const lonely = flow.length ? list.filter((it) => !linked.has(it.id)) : [];

  // Only connected shapes are ranked; unconnected ones would all pile into rank
  // zero and stretch whatever band they landed in.
  const ranked = flow.length ? flow : list;
  const rank = rankNodes(ranked, forward, succ);
  const bands = orderRanks(ranked, rank, preds, succ);

  // A band is one row (TB) or column (LR), as deep as its tallest/widest member
  // and as long as its members plus gaps. Bands are centred on the widest one so
  // the flow reads as a single column of ranks. Each shape is centred in the
  // band, which keeps mixed sizes looking deliberate.
  const along = (it) => (isTB ? it.w : it.h);
  const depthOf = (it) => (isTB ? it.h : it.w);
  const bandDepth = (band) => Math.max(...band.map(depthOf));
  const bandSpan = (band) => band.reduce((sum, it) => sum + along(it), 0) + gapX * (band.length - 1);
  const widest = Math.max(0, ...bands.map(bandSpan), ...(lonely.length ? [bandSpan(lonely)] : []));

  const positions = {};
  let cursor = 0;
  const placeBand = (band) => {
    const depth = bandDepth(band);
    let cross = (widest - bandSpan(band)) / 2;
    for (const it of band) {
      const across = cross;
      const down = cursor + (depth - depthOf(it)) / 2;
      positions[it.id] = isTB
        ? { x: Math.round(originX + across), y: Math.round(originY + down) }
        : { x: Math.round(originX + down), y: Math.round(originY + across) };
      cross += along(it) + gapX;
    }
    cursor += depth + (isTB ? gapY : gapX);
  };

  for (const band of bands) placeBand(band);

  // Shapes with no connections keep out of the flow: they sit in their own band
  // past the last rank rather than widening whichever rank they fell into.
  if (lonely.length) placeBand(lonely);

  return positions;
}

// Handy for centring a laid-out graph: the bounding box of the placed items.
export function layoutBounds(positions, items) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const it of items || []) {
    const at = it && positions ? positions[it.id] : null;
    if (!at) continue;
    const w = Math.max(0, Number(it.w) || 0);
    const h = Math.max(0, Number(it.h) || 0);
    minX = Math.min(minX, at.x);
    minY = Math.min(minY, at.y);
    maxX = Math.max(maxX, at.x + w);
    maxY = Math.max(maxY, at.y + h);
  }
  if (!Number.isFinite(minX)) return { x: 0, y: 0, w: 0, h: 0 };
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}
