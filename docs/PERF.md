# Performance: measured baseline and concepts

This is the 0.7.2.4 baseline, measured on the real server in this workspace
(Node v24.22.1, Linux VM) with `node test/perf.mjs`. It is one run per scenario,
not a p95; the point is the shape of the curve, not the last millisecond.

The bench starts a throwaway server (`WBCRAFT_DATA` in a temp folder), saves a
document, makes 40 small edits (the 40 snapshots the history keeps), then times
`GET /api/state` and `GET /api/history` — the latter computes one diff per
snapshot against the live boards.

## Numbers

| Scenario | Save (seed) | Save (small edit) | `GET /api/state` | `GET /api/history` (40 snapshots) | per snapshot diff |
| --- | --- | --- | --- | --- | --- |
| 1 board × 10 items | 8.3 ms / 1 KB | 1.9 ms | 2.0 ms / 2 KB | 6.6 ms / 15 KB | 0.2 ms |
| 1 board × 1,000 items | 17.0 ms / 150 KB | 17.3 ms | 2.6 ms / 158 KB | **127.2 ms** / 15 KB | 3.2 ms |
| 8 boards × 125 items | 10.5 ms / 147 KB | 10.7 ms | 2.8 ms / 156 KB | 97.5 ms / 60 KB | 2.4 ms |

Reading it:

- **Saving is linear in the document.** Every client edit sends the whole
  document; the server normalises it, clones it for history, stringifies it for
  the 4 MB snapshot guard, and rewrites `boards.json`. 17 ms at 1,000 items.
- **Loading is cheap** because it is one `JSON.stringify` of already-normalised
  state (2.6 ms for 158 KB).
- **History is quadratic-ish: snapshots × items.** The response is only 15 KB,
  but 40,000 item comparisons (`JSON.stringify` per pair) cost 127 ms. Extrapolate
  the 150 KB → 4 MB cap (about 26,000 notes): roughly 85 ms per snapshot, so
  about **3.4 s of blocked event loop** for one history request at the cap.
- **Small boards are free.** 0.2 ms per snapshot means the feature costs nothing
  until a document is large, so this is a scaling problem, not a constant one.
- **Not measured here:** DOM render/paint cost, drag frames, export rasterising.
  Those are browser costs; the numbers above are the server half.

## Concepts, ranked by gain per unit of risk

1. **Per-board content hash at snapshot time.** Store a hash of each board's
   normalised JSON with the snapshot. `historyDiff` becomes
   `hash(snapshot board) !== hash(live board)` → only changed boards are walked
   in detail. At 1,000 items / 40 snapshots the request goes from 127 ms to a
   few milliseconds, because unchanged boards are O(1). Hashes are computed once
   per commit (already stringifying for the size guard), not per history request.
2. **Item revision counters.** Give each item a `rev` bumped on change and
   compare numbers instead of `JSON.stringify`. Removes the per-pair stringify
   from the remaining changed boards, and makes "what changed on this board"
   answerable without a full scan.
3. **Per-board delta snapshots.** The history currently clones the whole
   document 40 times. Storing the first full snapshot plus per-board changes
   shrinks the history file and lines up with the per-board diff. The restore
   path rebuilds a full state, so nothing downstream changes.
4. **Debounce the save path.** The client saves after every gesture; the server
   rewrites the boards file and the whole history array each time. Coalescing
   edits (leading save + trailing 400 ms) keeps the felt latency and removes the
   repeated 17 ms and full-file writes on large documents.
5. **Viewport culling and a spatial index for the board.** `render()` rebuilds
   and repositions every item; at a few thousand items the browser's layout and
   paint dominate. The documented approach in diagram editors is to keep a
   spatial index (quadtree/R-tree) and mount only what is in or near the
   viewport — tldraw hides off-screen shapes with `display: none`, JointJS
   unmounts them with virtual rendering. Target: 1,000 items panning at 55+ fps.
6. **Dirty-layer caching for canvas exports.** PNG/PDF paint every item on every
   export. Splitting the scene into layers (paper, boxes, notes, ink) and
   reusing an offscreen canvas for untouched layers is the pattern AG Grid
   reports for large canvases; it also makes ink a natural separate layer.
7. **Off-main-thread export.** `toDataURL`/`imagesToPdf` are synchronous on the
   main thread. An `OffscreenCanvas` in a worker (or chunked `await` between
   layers) keeps the board responsive while a large PNG or PDF is built.
8. **Vector PDF.** PDF pages are raster images today. Reusing the SVG geometry
   in the PDF writer removes the 48-megapixel ceiling and makes print output
   sharp; the PDF core already takes a list of pictures, so this is a second
   painter, not a new pipeline.

## Suggested acceptance targets

- `GET /api/history` at 1,000 items × 40 snapshots: **< 25 ms** (concept 1),
  **< 10 ms** with item revisions (concept 2).
- Same request at the 4 MB cap: **< 100 ms**.
- A 1,000-item board: pan/zoom at **55+ fps**, first paint after load **< 300 ms**
  (concept 5).
- Save path at 1,000 items: **< 10 ms** average with debounce (concept 4).

## Sources worth reading

- tldraw, *Performance* — viewport culling and a spatial index for thousands of
  shapes: https://tldraw.dev/sdk-features/performance
- JointJS, *Performance* — virtual rendering, spatial index, async rendering:
  https://docs.jointjs.com/react/features/performance
- MDN, *Optimizing canvas* — pre-rendering layers on offscreen canvases:
  https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas
- AG Grid, *Optimising HTML5 canvas rendering* — dirty flags and per-layer
  offscreen cache: https://www.ag-grid.com/blog/optimising-html5-canvas-rendering-best-practices-and-techniques
