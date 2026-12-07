// The sample board that ships with the engine.
//
// It holds one of everything — notes in several sizes and colours, a box with
// notes inside, loose writing, ink, an arrow, marks on the tracing paper and a
// hidden note on the film — so new shapes, styles and item types have a home to
// be tried against. "Load sample board" in the ⋯ menu builds a fresh copy.
//
// The same JSON, without the export wrapper, is what "Save board as JSON…"
// writes; see docs/FORMAT.md.

const BOARD = {
  name: 'Sample — shapes and styles',
  surface: 'white',
  sheet: 'base',
  sheets: { tracing: { shown: false }, film: { shown: false } },
  view: { x: 60, y: 40, scale: 0.95, fitted: false },
  items: [
    // ---------------------------------------------------------------- board
    { id: 'title', type: 'text', x: 80, y: 52, w: 700, h: 48, size: 34, text: 'WBcraft sample board' },
    { id: 'subtitle', type: 'text', x: 82, y: 112, w: 800, h: 30, size: 18, text: 'a note, a box, ink, a link and two sheets' },
    { id: 'underline', type: 'stroke', kind: 'pen', width: 3, opacity: 0.9, color: '#1f5fbf', points: [[82, 152], [220, 146], [380, 154], [520, 147], [660, 152]] },

    { id: 'box1', type: 'box', x: 80, y: 190, w: 520, h: 370, label: 'Ideas' },

    { id: 'n1', type: 'note', x: 108, y: 250, w: 190, h: 150, color: 'yellow', rot: -1.2, boxId: 'box1', text: 'Every item keeps its own size.' },
    { id: 'n2', type: 'note', x: 328, y: 232, w: 240, h: 210, color: 'mint', rot: 0.8, boxId: 'box1', text: 'Notes, boxes and pictures resize from the hatched corner.' },
    { id: 'n3', type: 'note', x: 140, y: 432, w: 150, h: 118, color: 'lavender', rot: 1.4, boxId: 'box1', text: 'Small note' },

    { id: 'n4', type: 'note', x: 648, y: 206, w: 250, h: 190, color: 'pink', rot: -0.6, boxId: null, text: 'Links, sheets, snapshots and board files.' },
    { id: 'a1', type: 'arrow', from: 'n2', to: 'n4' },

    { id: 'scratch', type: 'text', x: 648, y: 560, w: 260, h: 34, size: 24, text: 'write straight on the board' },
    { id: 's2', type: 'stroke', kind: 'marker', width: 5, opacity: 0.95, color: '#2f7a3e', points: [[648, 604], [720, 596], [800, 606], [900, 598]] },

    // ----------------------------------------------------------- flowchart
    { id: 'fc-title', type: 'text', x: 80, y: 700, w: 520, h: 34, size: 26, text: 'A little flowchart' },
    { id: 'fc-note', type: 'text', x: 82, y: 744, w: 720, h: 26, size: 15, text: 'Shapes from the Shapes menu; the arrows leave each outline at its own edge.' },

    { id: 'fc-start', type: 'box', shape: 'terminator', label: 'Start', color: 'mint', x: 80, y: 820, w: 170, h: 70 },
    { id: 'fc-write', type: 'box', shape: 'process', label: 'Write it down', color: 'yellow', x: 310, y: 810, w: 190, h: 90 },
    { id: 'fc-clear', type: 'box', shape: 'decision', label: 'Clear?', color: 'lemon', x: 560, y: 790, w: 230, h: 130 },
    { id: 'fc-rewrite', type: 'box', shape: 'document', label: 'Rewrite', color: 'peach', x: 860, y: 790, w: 190, h: 100 },
    { id: 'fc-file', type: 'box', shape: 'database', label: 'File it', color: 'sky', x: 860, y: 940, w: 190, h: 100 },
    { id: 'fc-share', type: 'box', shape: 'cloud', label: 'Share the idea', color: 'lavender', x: 860, y: 1090, w: 200, h: 110 },
    { id: 'fc-data', type: 'box', shape: 'data', label: 'Notes in', color: 'rose', x: 540, y: 1010, w: 200, h: 90 },

    { id: 'fc-a1', type: 'arrow', from: 'fc-start', to: 'fc-write' },
    { id: 'fc-a2', type: 'arrow', from: 'fc-write', to: 'fc-clear' },
    { id: 'fc-a3', type: 'arrow', from: 'fc-clear', to: 'fc-rewrite' },
    { id: 'fc-a4', type: 'arrow', from: 'fc-rewrite', to: 'fc-write' },
    { id: 'fc-a5', type: 'arrow', from: 'fc-clear', to: 'fc-file' },
    { id: 'fc-a6', type: 'arrow', from: 'fc-file', to: 'fc-share' },
    { id: 'fc-a7', type: 'arrow', from: 'fc-data', to: 'fc-write' },

    // ------------------------------------------------------- tracing paper
    { id: 't-trace', type: 'text', layer: 'tracing', x: 108, y: 596, w: 240, h: 28, size: 18, text: 'traced on tracing paper' },
    { id: 'trace1', type: 'stroke', layer: 'tracing', kind: 'pen', width: 2.5, opacity: 0.9, color: '#b23a2f', points: [[110, 646], [190, 620], [270, 648], [350, 620]] },
    { id: 'trace2', type: 'note', layer: 'tracing', x: 380, y: 614, w: 200, h: 104, color: 'sky', rot: 2, boxId: null, text: 'traced note' },

    // ---------------------------------------------------------- clear film
    { id: 'film1', type: 'note', layer: 'film', x: 648, y: 420, w: 230, h: 120, color: 'peach', rot: -2, boxId: null, text: 'On the film — hidden by default.' },
    { id: 'film2', type: 'stroke', layer: 'film', kind: 'fine', width: 2, opacity: 0.8, color: '#c2680f', points: [[648, 552], [720, 540], [820, 556], [900, 544]] },
  ],
};

const clone = (value) => JSON.parse(JSON.stringify(value));

// A fresh copy with new item ids, so a loaded sample never collides with a
// board that already carries the same ids.
export function sampleBoard() {
  const board = clone(BOARD);
  const map = new Map();
  for (const it of board.items) {
    map.set(it.id, `${it.id}-${Math.random().toString(36).slice(2, 7)}`);
  }
  for (const it of board.items) {
    it.id = map.get(it.id);
    if (it.boxId && map.has(it.boxId)) it.boxId = map.get(it.boxId);
    if (it.from && map.has(it.from)) it.from = map.get(it.from);
    if (it.to && map.has(it.to)) it.to = map.get(it.to);
  }
  return board;
}

export const SAMPLE_NAME = BOARD.name;
