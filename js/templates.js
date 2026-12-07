// Starter boards: the small, real layouts people begin from.
//
// Each one is a complete board in the same shape as js/samples.js, so it can be
// loaded straight through normaliseBoard, exported as JSON and diffed like any
// other board file (see docs/FORMAT.md). They are deliberately small — a title,
// the shapes that structure the work, and the connections between them — and
// every one fits on a laptop screen at the view below.
//
// "New from template…" in the ⋯ menu calls templateBoard(id), which mints fresh
// item ids so a template never collides with a board already carrying them.

const CANVAS_VIEW = { x: 24, y: 24, scale: 0.82, fitted: false };

// A title strip shared by every template: one text item, 700 wide, at the top.
const title = (id, text) => ({ id, type: 'text', x: 40, y: 24, w: 900, h: 44, size: 30, text });

export const TEMPLATES = [
  {
    id: 'flowchart',
    name: 'Flowchart',
    hint: 'Start → draft → review → publish, with Yes / No branches',
    surface: 'white',
    view: CANVAS_VIEW,
    items: [
      title('fc-title', 'Draft to publish'),
      { id: 'fc-start', type: 'box', shape: 'terminator', label: 'Start', color: 'mint', x: 560, y: 100, w: 180, h: 64 },
      { id: 'fc-draft', type: 'box', shape: 'process', label: 'Draft it', color: 'yellow', x: 560, y: 204, w: 180, h: 80 },
      { id: 'fc-review', type: 'box', shape: 'decision', label: 'Ready to review?', color: 'lemon', x: 540, y: 324, w: 220, h: 120 },
      { id: 'fc-revise', type: 'box', shape: 'process', label: 'Revise', color: 'peach', x: 280, y: 344, w: 180, h: 80 },
      { id: 'fc-publish', type: 'box', shape: 'process', label: 'Publish', color: 'sky', x: 560, y: 520, w: 180, h: 80 },
      { id: 'fc-a1', type: 'arrow', from: 'fc-start', to: 'fc-draft' },
      { id: 'fc-a2', type: 'arrow', from: 'fc-draft', to: 'fc-review' },
      { id: 'fc-a3', type: 'arrow', from: 'fc-review', to: 'fc-publish', label: 'Yes' },
      { id: 'fc-a4', type: 'arrow', from: 'fc-review', to: 'fc-revise', label: 'No', line: 'orthogonal' },
      { id: 'fc-a5', type: 'arrow', from: 'fc-revise', to: 'fc-draft', line: 'orthogonal', dash: 'dashed' },
      { id: 'fc-tip', type: 'text', x: 300, y: 470, w: 420, h: 26, size: 15, text: 'Double-click a shape to edit its label. Drag a box and the links follow.' },
    ],
  },

  {
    id: 'swimlane',
    name: 'Swimlane process',
    hint: 'Customer → Support → Engineering, one lane each',
    surface: 'white',
    view: CANVAS_VIEW,
    items: [
      title('sw-title', 'Where does a request go?'),
      { id: 'sw-lane-customer', type: 'box', shape: 'swimlane', label: 'Customer', x: 80, y: 100, w: 1040, h: 200 },
      { id: 'sw-lane-support', type: 'box', shape: 'swimlane', label: 'Support', x: 80, y: 320, w: 1040, h: 200 },
      { id: 'sw-lane-eng', type: 'box', shape: 'swimlane', label: 'Engineering', x: 80, y: 540, w: 1040, h: 200 },
      { id: 'sw-ask', type: 'box', shape: 'process', label: 'Ask a question', color: 'mint', x: 140, y: 190, w: 180, h: 76 },
      { id: 'sw-triage', type: 'box', shape: 'process', label: 'Triage', color: 'yellow', x: 400, y: 410, w: 180, h: 76 },
      { id: 'sw-fix', type: 'box', shape: 'process', label: 'Fix it', color: 'sky', x: 660, y: 630, w: 180, h: 76 },
      { id: 'sw-reply', type: 'box', shape: 'process', label: 'Reply to customer', color: 'peach', x: 900, y: 410, w: 180, h: 76 },
      { id: 'sw-a1', type: 'arrow', from: 'sw-ask', to: 'sw-triage', line: 'orthogonal' },
      { id: 'sw-a2', type: 'arrow', from: 'sw-triage', to: 'sw-fix', line: 'orthogonal' },
      { id: 'sw-a3', type: 'arrow', from: 'sw-fix', to: 'sw-reply', line: 'orthogonal' },
      { id: 'sw-a4', type: 'arrow', from: 'sw-reply', to: 'sw-ask', line: 'orthogonal', dash: 'dashed' },
      { id: 'sw-tip', type: 'text', x: 80, y: 770, w: 700, h: 24, size: 15, text: 'Each lane is one swimlane shape. Drop a step inside a lane to show who owns it.' },
    ],
  },

  {
    id: 'org',
    name: 'Org chart',
    hint: 'One director, three teams, plain connectors',
    surface: 'white',
    view: CANVAS_VIEW,
    items: [
      title('org-title', 'Team chart'),
      { id: 'org-director', type: 'box', shape: 'orgRole', label: 'Director', color: 'lavender', x: 460, y: 110, w: 240, h: 90 },
      { id: 'org-design', type: 'box', shape: 'orgRole', label: 'Design', color: 'mint', x: 200, y: 300, w: 200, h: 84 },
      { id: 'org-eng', type: 'box', shape: 'orgRole', label: 'Engineering', color: 'sky', x: 480, y: 300, w: 200, h: 84 },
      { id: 'org-support', type: 'box', shape: 'orgRole', label: 'Support', color: 'peach', x: 760, y: 300, w: 200, h: 84 },
      { id: 'org-a1', type: 'arrow', from: 'org-director', to: 'org-design', ends: 'none', line: 'orthogonal' },
      { id: 'org-a2', type: 'arrow', from: 'org-director', to: 'org-eng', ends: 'none', line: 'orthogonal' },
      { id: 'org-a3', type: 'arrow', from: 'org-director', to: 'org-support', ends: 'none', line: 'orthogonal' },
      { id: 'org-tip', type: 'text', x: 200, y: 430, w: 620, h: 26, size: 15, text: 'No arrowheads here: the Links menu → No ends gives a plain reporting line.' },
    ],
  },

  {
    id: 'mindmap',
    name: 'Mind map',
    hint: 'A centre with six branches, curved links',
    surface: 'white',
    view: CANVAS_VIEW,
    items: [
      title('mm-title', 'Mind map'),
      { id: 'mm-centre', type: 'box', shape: 'mindCentral', label: 'Product idea', color: 'lemon', x: 480, y: 340, w: 240, h: 110 },
      { id: 'mm-audience', type: 'box', shape: 'mindTopic', label: 'Audience', color: 'mint', x: 140, y: 140, w: 200, h: 80 },
      { id: 'mm-problem', type: 'box', shape: 'mindTopic', label: 'Problem', color: 'sky', x: 500, y: 100, w: 200, h: 80 },
      { id: 'mm-alternatives', type: 'box', shape: 'mindTopic', label: 'Alternatives', color: 'rose', x: 860, y: 140, w: 200, h: 80 },
      { id: 'mm-channels', type: 'box', shape: 'mindTopic', label: 'Channels', color: 'peach', x: 140, y: 600, w: 200, h: 80 },
      { id: 'mm-cost', type: 'box', shape: 'mindTopic', label: 'Cost', color: 'lavender', x: 500, y: 680, w: 200, h: 80 },
      { id: 'mm-first', type: 'box', shape: 'mindTopic', label: 'First release', color: 'sage', x: 860, y: 600, w: 200, h: 80 },
      { id: 'mm-a1', type: 'arrow', from: 'mm-centre', to: 'mm-audience', ends: 'none', line: 'round' },
      { id: 'mm-a2', type: 'arrow', from: 'mm-centre', to: 'mm-problem', ends: 'none', line: 'round' },
      { id: 'mm-a3', type: 'arrow', from: 'mm-centre', to: 'mm-alternatives', ends: 'none', line: 'round' },
      { id: 'mm-a4', type: 'arrow', from: 'mm-centre', to: 'mm-channels', ends: 'none', line: 'round' },
      { id: 'mm-a5', type: 'arrow', from: 'mm-centre', to: 'mm-cost', ends: 'none', line: 'round' },
      { id: 'mm-a6', type: 'arrow', from: 'mm-centre', to: 'mm-first', ends: 'none', line: 'round' },
      { id: 'mm-tip', type: 'text', x: 860, y: 300, w: 300, h: 60, size: 15, text: 'Add a branch with the Mind map stencil, then drag its link end onto the centre.' },
    ],
  },

  {
    id: 'planner',
    name: 'Weekly planner',
    hint: 'Seven day columns on a notepad, with sticky reminders',
    surface: 'white',
    view: CANVAS_VIEW,
    items: [
      title('pl-title', 'Week plan'),
      { id: 'pl-paper', type: 'box', material: 'notepadStack', label: 'Week plan', x: 40, y: 96, w: 1120, h: 640 },
      { id: 'pl-mon', type: 'box', label: 'Monday', color: 'white', x: 64, y: 190, w: 140, h: 470 },
      { id: 'pl-tue', type: 'box', label: 'Tuesday', color: 'white', x: 216, y: 190, w: 140, h: 470 },
      { id: 'pl-wed', type: 'box', label: 'Wednesday', color: 'white', x: 368, y: 190, w: 140, h: 470 },
      { id: 'pl-thu', type: 'box', label: 'Thursday', color: 'white', x: 520, y: 190, w: 140, h: 470 },
      { id: 'pl-fri', type: 'box', label: 'Friday', color: 'white', x: 672, y: 190, w: 140, h: 470 },
      { id: 'pl-sat', type: 'box', label: 'Saturday', color: 'white', x: 824, y: 190, w: 140, h: 470 },
      { id: 'pl-sun', type: 'box', label: 'Sunday', color: 'white', x: 976, y: 190, w: 140, h: 470 },
      { id: 'pl-n1', type: 'note', color: 'yellow', rot: -1.2, boxId: 'pl-mon', x: 76, y: 250, w: 116, h: 96, text: 'Team sync 10:00' },
      { id: 'pl-n2', type: 'note', color: 'mint', rot: 0.9, boxId: 'pl-wed', x: 380, y: 250, w: 116, h: 96, text: 'Ship the build' },
      { id: 'pl-n3', type: 'note', color: 'peach', rot: 1.4, boxId: 'pl-fri', x: 684, y: 250, w: 116, h: 96, text: 'Retro 15:00' },
      { id: 'pl-tip', type: 'text', x: 40, y: 748, w: 820, h: 24, size: 15, text: 'A note on a column moves with it: drag the column and its reminders come along.' },
    ],
  },

  {
    id: 'review',
    name: 'Review board',
    hint: 'To do / Doing / Done columns holding notes',
    surface: 'white',
    view: CANVAS_VIEW,
    items: [
      title('rv-title', 'Review — this week'),
      { id: 'rv-todo', type: 'box', container: true, label: 'To do', x: 60, y: 100, w: 350, h: 560 },
      { id: 'rv-doing', type: 'box', container: true, label: 'Doing', x: 450, y: 100, w: 350, h: 560 },
      { id: 'rv-done', type: 'box', container: true, label: 'Done', x: 840, y: 100, w: 350, h: 560 },
      { id: 'rv-n1', type: 'note', color: 'yellow', rot: -1.1, boxId: 'rv-todo', x: 84, y: 170, w: 300, h: 120, text: 'Rewrite the opening paragraph' },
      { id: 'rv-n2', type: 'note', color: 'sky', rot: 0.7, boxId: 'rv-todo', x: 84, y: 310, w: 300, h: 120, text: 'Check the numbers on page 4' },
      { id: 'rv-n3', type: 'note', color: 'mint', rot: -0.5, boxId: 'rv-doing', x: 474, y: 170, w: 300, h: 120, text: 'Draw the new diagram' },
      { id: 'rv-n4', type: 'note', color: 'peach', rot: 1.2, boxId: 'rv-done', x: 864, y: 170, w: 300, h: 120, text: 'Pick a title' },
      { id: 'rv-tip', type: 'text', x: 60, y: 690, w: 700, h: 24, size: 15, text: 'Drag a note into another column and it joins that container.' },
    ],
  },
];

const clone = (value) => JSON.parse(JSON.stringify(value));

export const TEMPLATE_IDS = TEMPLATES.map((t) => t.id);

export function templateById(id) {
  return TEMPLATES.find((t) => t.id === id) || null;
}

// A fresh copy with new item ids, so a template never collides with a board
// that already carries the same ids. Same remapping rules as sampleBoard():
// the item id, a note's boxId, and a link's from/to, plus a trace's source.
export function templateBoard(id) {
  const source = templateById(id);
  if (!source) throw new Error(`unknown template: ${id}`);
  const board = clone(source);
  const map = new Map();
  for (const it of board.items) {
    map.set(it.id, `${it.id}-${Math.random().toString(36).slice(2, 7)}`);
  }
  for (const it of board.items) {
    it.id = map.get(it.id);
    if (it.boxId && map.has(it.boxId)) it.boxId = map.get(it.boxId);
    if (it.from && map.has(it.from)) it.from = map.get(it.from);
    if (it.to && map.has(it.to)) it.to = map.get(it.to);
    if (it.type === 'trace' && it.of && map.has(it.of.item)) it.of.item = map.get(it.of.item);
  }
  return board;
}
