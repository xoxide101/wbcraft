// window.CraftBoard — the board as commands.
//
// The CLI and the REST API already speak to one model. This puts the same verbs
// in the page, so a script, another Craft app or an AI can drive a board in
// LOCAL mode, with no server at all. Every command calls the app's own actions,
// so undo, saving and the live connection behave exactly as they do after a
// click, and a command is the smallest thing a person could have done.
//
//   window.CraftBoard.run('add', { type: 'note', text: 'Ship it', x: 120, y: 90 })
//   window.CraftBoard.run('stack', { id: note.id, mode: 'back' })
//   document.addEventListener('wbcraft:change', (e) => …)

import { cleanRich } from './core/rich.js?v=1';

const clone = (o) => (o == null ? o : JSON.parse(JSON.stringify(o)));

const FIELDS = {
  note: ['x', 'y', 'w', 'h', 'text', 'color', 'rot', 'boxId', 'ink', 'fontSize', 'fontWeight', 'fontStyle', 'underline', 'align'],
  text: ['x', 'y', 'text', 'size', 'w', 'h', 'ink', 'fontWeight', 'fontStyle', 'underline', 'align'],
  box: ['x', 'y', 'w', 'h', 'label', 'shape', 'list', 'rich', 'color', 'angle', 'fill', 'stroke', 'strokeWidth', 'fillOpacity', 'ink', 'fontSize', 'fontWeight', 'fontStyle', 'underline', 'align', 'container', 'frame', 'holdInside', 'material', 'img', 'imgFit', 'imgW', 'imgH'],
  stroke: ['points', 'color', 'width', 'opacity', 'kind', 'line'],
  image: ['x', 'y', 'w', 'h', 'src'],
  arrow: ['from', 'to', 'x1', 'y1', 'x2', 'y2', 'line', 'ends', 'dash', 'width', 'points', 'label', 'labelSize', 'color'],
  trace: ['x', 'y', 'w', 'h', 'of'],
};

const LIST_IDS = new Set(['bullet', 'decimal', 'lower-alpha', 'upper-alpha', 'lower-roman', 'upper-roman', 'padded']);
const SHAPE_ID = /^[a-z][A-Za-z0-9]{0,23}$/;

const PALETTE = new Set([
  'yellow', 'pink', 'blue', 'green', 'orange', 'white',
  'mint', 'lavender', 'peach', 'sky', 'rose', 'lemon', 'sage', 'grey',
]);
const sheetIds = () => new Set(host.board().sheets.map((s) => s.id));
const STACK_MODES = new Set(['front', 'forward', 'backward', 'back']);

const isNum = (v) => Number.isFinite(Number(v));
const round = (v, d = 0) => Math.round(isNum(v) ? Number(v) : d);
const text = (v, d = '') => (typeof v === 'string' ? v : d);

export function installCommands(host) {
  const pick = (src, keys) => {
    const out = {};
    for (const key of keys) if (src[key] !== undefined) out[key] = src[key];
    return out;
  };

  const boardByKey = (key) => host.state.boards.find((b) => b.id === key || b.name === key);

  const itemFor = (id) => {
    const it = host.itemById(id);
    if (!it) throw new Error(`no item ${id}`);
    return it;
  };

  // Everything that changes the board goes through here: one save, one render,
  // one event, no matter which command did it.
  function changed(command) {
    host.save();
    host.render();
    document.dispatchEvent(new CustomEvent('wbcraft:change', { detail: { command } }));
  }

  function makeItem(input) {
    const type = text(input.type, 'note');
    if (!FIELDS[type]) throw new Error(`type must be one of ${Object.keys(FIELDS).join(', ')}`);
    if (type === 'image' && !text(input.src)) throw new Error('image.src is required');
    if (type === 'stroke' && (!Array.isArray(input.points) || input.points.length < 2)) {
      throw new Error('stroke.points needs at least two [x, y] points');
    }
    const it = { id: input.id ? String(input.id) : host.uid(), type };
    if (input.layer && sheetIds().has(input.layer)) it.layer = input.layer;
    Object.assign(it, pick(input, FIELDS[type]));

    if (type === 'trace') {
      it.x = round(it.x, 0);
      it.y = round(it.y, 0);
      it.w = Math.max(80, round(it.w, 190));
      it.h = Math.max(70, round(it.h, 150));
      const of = input.of && typeof input.of === 'object' ? input.of : {};
      const item = text(of.item);
      if (!item) throw new Error('trace.of.item is required');
      it.of = { board: text(of.board) || host.board().id, item };
    } else if (type === 'note') {
      it.x = round(it.x, 0);
      it.y = round(it.y, 0);
      it.w = Math.max(110, round(it.w, 190));
      it.h = Math.max(80, round(it.h, 150));
      it.text = text(it.text);
      it.color = PALETTE.has(it.color) ? it.color : 'yellow';
      it.rot = Math.max(-30, Math.min(30, isNum(it.rot) ? Number(it.rot) : 0));
      it.boxId = it.boxId ? String(it.boxId) : null;
    } else if (type === 'text') {
      it.x = round(it.x, 0);
      it.y = round(it.y, 0);
      it.text = text(it.text);
      it.size = Math.max(8, Math.min(160, round(it.size, 26)));
    } else if (type === 'box') {
      it.x = round(it.x, 0);
      it.y = round(it.y, 0);
      it.w = Math.max(20, round(it.w, 320));
      it.h = Math.max(20, round(it.h, 240));
      it.label = text(it.label, 'group');
      if (typeof it.shape !== 'string' || !SHAPE_ID.test(it.shape)) delete it.shape;
      if (!LIST_IDS.has(it.list)) delete it.list;
      if (it.rich !== undefined) {
        const rich = cleanRich(it.rich, it.label);
        if (rich.length) it.rich = rich;
        else delete it.rich;
      }
      if (it.color) it.color = text(it.color);
    } else if (type === 'stroke') {
      it.points = it.points
        .filter((p) => Array.isArray(p) && p.length >= 2)
        .map(([x, y]) => [round(x, 0), round(y, 0)]);
      it.color = text(it.color, '#23262d');
      it.width = Math.max(0.5, isNum(it.width) ? Number(it.width) : 3);
      it.opacity = Math.min(1, Math.max(0.05, isNum(it.opacity) ? Number(it.opacity) : 0.9));
      if (['pen', 'marker', 'fine', 'highlighter', 'line'].includes(it.kind)) it.kind = it.kind;
      else delete it.kind;
      if (it.kind === 'line' && ['straight', 'squiggle', 'round', 'elbow'].includes(it.line)) it.line = it.line;
      else delete it.line;
    } else if (type === 'image') {
      it.x = round(it.x, 0);
      it.y = round(it.y, 0);
      it.w = Math.max(40, round(it.w, 420));
      it.h = Math.max(40, round(it.h, 310));
      it.src = String(it.src);
    } else if (type === 'arrow') {
      if (!it.from && !it.to && !(isNum(it.x1) && isNum(it.y1) && isNum(it.x2) && isNum(it.y2))) {
        throw new Error('arrow needs from/to item ids, or x1,y1,x2,y2');
      }
      styleArrow(it);
    }
    return it;
  }

  function styleArrow(it) {
    it.line = ['straight', 'curve', 'routed', 'orthogonal'].includes(it.line) ? it.line : 'curve';
    it.ends = ['none', 'one', 'both', 'dot'].includes(it.ends) ? it.ends : 'one';
    it.dash = ['solid', 'dashed', 'dotted', 'none'].includes(it.dash) ? it.dash : 'solid';
    it.width = isNum(it.width) ? Math.max(1, Math.min(12, Number(it.width))) : 2.4;
    if (it.label !== undefined) {
      const label = text(it.label);
      if (label) it.label = label;
      else delete it.label;
    }
    if (it.labelSize !== undefined) {
      it.labelSize = isNum(it.labelSize) ? Math.max(6, Math.min(72, Number(it.labelSize))) : 11;
    }
    if (it.color !== undefined) it.color = text(it.color) || '#8a5a2b';
    return it;
  }

  const commands = {
    // What is on screen right now.
    info() {
      const b = host.board();
      const counts = {};
      for (const it of b.items) counts[it.type] = (counts[it.type] || 0) + 1;
      return {
        board: { id: b.id, name: b.name, surface: b.surface, items: b.items.length },
        counts,
        sheet: b.sheet || 'base',
        sheets: b.sheets,
        boards: host.state.boards.length,
        selected: [...host.selection()],
        live: Boolean(host.isLive?.()),
      };
    },

    boards() {
      return host.state.boards.map((b) => ({
        id: b.id, name: b.name, surface: b.surface, items: b.items.length,
        active: b.id === host.board().id,
      }));
    },

    items(args = {}) {
      const b = args.board ? boardByKey(String(args.board)) : host.board();
      if (!b) throw new Error(`no board ${args.board}`);
      return b.items.map((it) => ({ ...it }));
    },

    // ------------------------------------------------------------- on a board
    add(args = {}) {
      const it = makeItem(args);
      host.pushUndo();
      host.addItem(it);
      host.select([it.id]);
      changed('add');
      return { item: { ...it } };
    },

    update(args = {}) {
      const it = itemFor(args.id);
      host.pushUndo();
      if (args.layer !== undefined) host.setLayer(it, args.layer);
      Object.assign(it, pick(args, FIELDS[it.type]));
      if (it.type === 'box') {
        if (it.shape !== undefined && (typeof it.shape !== 'string' || !SHAPE_ID.test(it.shape))) delete it.shape;
        if (it.list !== undefined && !LIST_IDS.has(it.list)) delete it.list;
        if (args.label !== undefined && args.rich === undefined) delete it.rich;
        if (it.rich !== undefined) {
          const rich = cleanRich(it.rich, it.label);
          if (rich.length) it.rich = rich;
          else delete it.rich;
        }
      }
      if (it.type === 'arrow') styleArrow(it);
      changed('update');
      return { item: { ...it } };
    },

    move(args = {}) {
      const it = itemFor(args.id);
      host.pushUndo();
      if (isNum(args.dx)) it.x = round(it.x + Number(args.dx), 0);
      if (isNum(args.dy)) it.y = round(it.y + Number(args.dy), 0);
      if (isNum(args.x)) it.x = round(args.x, 0);
      if (isNum(args.y)) it.y = round(args.y, 0);
      changed('move');
      return { item: { ...it } };
    },

    resize(args = {}) {
      const it = itemFor(args.id);
      if (!['note', 'box', 'image', 'trace'].includes(it.type)) throw new Error('only notes, boxes, pictures and traces resize');
      host.pushUndo();
      const factor = isNum(args.factor) ? Number(args.factor) : 1;
      const w = isNum(args.w) ? Number(args.w) : it.w * factor;
      const h = isNum(args.h) ? Number(args.h) : it.h * factor;
      it.w = Math.max(it.type === 'note' || it.type === 'trace' ? 110 : 48, Math.round(w));
      it.h = Math.max(it.type === 'note' || it.type === 'trace' ? 80 : 48, Math.round(h));
      changed('resize');
      return { item: { ...it } };
    },

    rm(args = {}) {
      const ids = new Set((Array.isArray(args.ids) ? args.ids : [args.id]).filter(Boolean));
      if (!ids.size) throw new Error('rm needs an id');
      const b = host.board();
      if (!b.items.some((it) => ids.has(it.id))) throw new Error('no such item');
      host.pushUndo();
      b.items = b.items.filter((it) => !ids.has(it.id) && !(it.type === 'arrow' && (ids.has(it.from) || ids.has(it.to))));
      host.select([]);
      changed('rm');
      return { removed: [...ids] };
    },

    stack(args = {}) {
      const mode = text(args.mode, 'front');
      if (!STACK_MODES.has(mode)) throw new Error('mode must be front, forward, backward or back');
      const ids = Array.isArray(args.ids) ? args.ids : [args.id].filter(Boolean);
      if (!ids.length) throw new Error('stack needs an id');
      const res = host.restackItems(ids, mode);
      document.dispatchEvent(new CustomEvent('wbcraft:change', { detail: { command: 'stack' } }));
      return { moved: res.moved, mode };
    },

    select(args = {}) {
      const ids = Array.isArray(args.ids) ? args.ids : [args.id].filter(Boolean);
      host.select(ids);
      return { selected: [...host.selection()] };
    },

    clear() {
      const before = host.board().items.length;
      host.clearBoard();
      return { cleared: before };
    },

    // ------------------------------------------------------------- the sheets
    sheet(args = {}) {
      const b = host.board();
      const wanted = text(args.sheet, b.sheet || 'base');
      const sheet = b.sheets.find((s) => s.id === wanted)
        || b.sheets.find((s) => s.name.toLowerCase() === wanted.trim().toLowerCase());
      if (!sheet) throw new Error('no sheet with that id or name');
      if (typeof args.show === 'boolean' && sheet.id !== 'base' && Boolean(sheet.shown) !== args.show) {
        host.toggleSheet(sheet.id);
      }
      // Hiding a sheet must not then make it the drawing sheet: that would show
      // it again. Hiding the one you were on sends you back to the board.
      const hidden = sheet.id !== 'base' && sheet.shown === false;
      if (args.draw !== false) host.setSheet(hidden ? 'base' : sheet.id);
      changed('sheet');
      return { sheet: host.board().sheet, sheets: host.board().sheets };
    },

    'sheet.add'(args = {}) {
      const sheet = host.addSheet(args.name);
      return { sheet: sheet.id, name: sheet.name, sheets: host.board().sheets };
    },

    // The three ways out of a sheet: move its marks to the board, merge them
    // into one picture on the board, or merge them into a toggleable overlay.
    'sheet.commit'(args = {}) {
      const b = host.board();
      const wanted = text(args.sheet, b.sheet || 'base');
      const sheet = b.sheets.find((s) => s.id === wanted)
        || b.sheets.find((s) => s.name.toLowerCase() === wanted.trim().toLowerCase());
      if (!sheet || sheet.kind === 'board') throw new Error('pick a tracing or film sheet');
      const before = b.items.filter((it) => (it.layer || 'base') === sheet.id).length;
      host.makeSheetPermanent(sheet.id);
      changed('sheet.commit');
      return { sheet: host.board().sheet, moved: before, sheets: host.board().sheets };
    },

    async 'sheet.flatten'(args = {}) {
      const b = host.board();
      const wanted = text(args.sheet, b.sheet || 'base');
      const sheet = b.sheets.find((s) => s.id === wanted)
        || b.sheets.find((s) => s.name.toLowerCase() === wanted.trim().toLowerCase());
      if (!sheet || sheet.kind === 'board') throw new Error('pick a tracing or film sheet');
      const before = b.items.filter((it) => (it.layer || 'base') === sheet.id).length;
      await host.flattenSheet(sheet.id, { toBoard: Boolean(args.toBoard) });
      changed('sheet.flatten');
      return { sheet: host.board().sheet, merged: before, toBoard: Boolean(args.toBoard) };
    },

    async 'sheet.export'(args = {}) {
      const b = host.board();
      const wanted = text(args.sheet, b.sheet || 'base');
      const sheet = b.sheets.find((s) => s.id === wanted)
        || b.sheets.find((s) => s.name.toLowerCase() === wanted.trim().toLowerCase());
      if (!sheet || sheet.kind === 'board') throw new Error('pick a tracing or film sheet');
      const items = b.items.filter((it) => (it.layer || 'base') === sheet.id);
      if (!items.length) throw new Error('nothing on that sheet to export');
      const png = await host.itemsPng(items.map((it) => it.id), { pad: 26 });
      return { format: 'png', sheet: sheet.id, width: png.width, height: png.height, dataUrl: png.dataUrl };
    },

    'merge.layers'() {
      const before = host.board().items.filter((it) => (it.layer || 'base') !== 'base').length;
      host.mergeAllSheets();
      changed('merge.layers');
      return { merged: before, sheets: host.board().sheets };
    },

    async 'merge.selection'() {
      if (!host.selection().size) throw new Error('nothing selected to merge');
      const before = host.selection().size;
      await host.flattenSelection();
      changed('merge.selection');
      return { merged: before, selection: [...host.selection()] };
    },

    // ------------------------------------------------------------ the boards
    'board.add'(args = {}) {
      const name = text(args.name, 'Untitled board');
      const b = host.addBoard({ name, surface: args.surface });
      host.render();
      changed('board.add');
      return { board: { id: b.id, name: b.name } };
    },

    'board.open'(args = {}) {
      const key = String(args.board || args.id || args.name || '');
      const b = boardByKey(key);
      if (!b) throw new Error(`no board ${key}`);
      host.openBoard(b.id);
      return { board: { id: b.id, name: b.name, items: b.items.length } };
    },

    'board.rename'(args = {}) {
      const b = host.board();
      b.name = text(args.name, b.name).slice(0, 80);
      changed('board.rename');
      return { board: { id: b.id, name: b.name } };
    },

    'board.remove'(args = {}) {
      const key = String(args.board || args.id || '');
      const b = key ? boardByKey(key) : host.board();
      if (!b) throw new Error(`no board ${key}`);
      if (host.state.boards.length <= 1) throw new Error('the last board cannot be removed');
      host.removeBoard(b.id);
      return { removed: b.id, boards: host.state.boards.length };
    },

    'board.clear'() {
      return commands.clear();
    },

    // The same JSON a board file holds, as text (no download side effects).
    'board.save'(args = {}) {
      const b = args.board ? boardByKey(String(args.board)) : host.board();
      if (!b) throw new Error(`no board ${args.board}`);
      const doc = { format: 'wbcraft.board', version: 1, savedAt: new Date().toISOString(), board: b };
      return { json: JSON.stringify(args.pretty === false ? doc : doc, null, args.pretty === false ? 0 : 2) };
    },

    // Accepts the file text, the wrapper object, a bare board, or app state.
    'board.load'(args = {}) {
      let doc = args.json ?? args.board ?? args;
      if (typeof doc === 'string') {
        try {
          doc = JSON.parse(doc);
        } catch {
          throw new Error('that string is not JSON');
        }
      }
      const raw = doc?.board || (Array.isArray(doc?.boards) ? doc.boards[0] : doc);
      if (!raw || !Array.isArray(raw.items)) throw new Error('that JSON does not hold a WBCraft board');
      const known = new Set(Object.keys(FIELDS));
      const items = raw.items.filter((it) => it && known.has(it.type) && typeof it.id === 'string');
      const b = host.addBoard({ ...raw, items });
      host.render();
      changed('board.load');
      return { board: { id: b.id, name: b.name, items: b.items.length } };
    },

    // A picture of the board, or the board file, without downloading anything.
    async export(args = {}) {
      const format = text(args.format, 'png');
      if (format === 'json') return commands['board.save'](args);
      if (format === 'svg') return commands.svg(args);
      if (format !== 'png') throw new Error('format must be png, svg or json');
      const ids = Array.isArray(args.ids) ? args.ids : [args.id].filter(Boolean);
      const png = await host.boardPng(ids, { includeHidden: Boolean(args.includeHidden) });
      return { format: 'png', width: png.width, height: png.height, name: png.name, dataUrl: png.dataUrl };
    },

    // The same SVG the More menu saves, without the download side effect.
    svg(args = {}) {
      const ids = Array.isArray(args.ids) ? args.ids : [args.id].filter(Boolean);
      const drawing = host.boardSvg(ids.length ? new Set(ids) : null, { includeHidden: Boolean(args.includeHidden) });
      if (!drawing) throw new Error('nothing on this board to export yet');
      return { format: 'svg', width: drawing.width, height: drawing.height, name: drawing.name, svg: drawing.svg };
    },

    // The share rules, in code: a packet is self-contained. Arrows that point
    // outside it are dropped and a note loses a box it no longer carries, so
    // whatever arrives can stand on its own in another board or another app.
    share(args = {}) {
      const ids = Array.isArray(args.ids) ? args.ids : [args.id].filter(Boolean);
      const picked = ids.length ? ids.map(itemFor) : host.board().items.map((it) => ({ ...it }));
      if (!picked.length) throw new Error('nothing to share');
      const keep = new Set(picked.map((it) => it.id));
      const items = [];
      let dropped = 0;
      for (const it of picked) {
        if (it.type === 'arrow' && ((it.from && !keep.has(it.from)) || (it.to && !keep.has(it.to)))) {
          dropped += 1;
          continue;
        }
        const copy = { ...it };
        if (copy.type === 'note' && copy.boxId && !keep.has(copy.boxId)) copy.boxId = null;
        items.push(copy);
      }
      const packet = {
        format: 'wbcraft.items',
        version: 1,
        from: { board: host.board().name, at: new Date().toISOString() },
        items,
      };
      return { packet, json: JSON.stringify(packet, null, 2), dropped };
    },

    // Ids are re-minted and references remapped, so a packet can land on a board
    // twice without the two copies being the same item.
    import(args = {}) {
      let doc = args.packet ?? args.json ?? args;
      if (typeof doc === 'string') {
        try {
          doc = JSON.parse(doc);
        } catch {
          throw new Error('that string is not JSON');
        }
      }
      const raw = doc?.board?.items || doc?.items || (Array.isArray(doc) ? doc : null);
      if (!Array.isArray(raw)) throw new Error('that JSON does not hold items');
      const known = new Set(Object.keys(FIELDS));
      const source = raw.filter((it) => it && known.has(it.type) && typeof it.id === 'string');
      if (!source.length) throw new Error('no items in that packet');
      const ids = new Map(source.map((it) => [it.id, host.uid()]));
      const made = [];
      for (const it of source) {
        const copy = { ...it, id: ids.get(it.id) };
        if (copy.type === 'arrow') {
          if (copy.from) copy.from = ids.get(copy.from);
          if (copy.to) copy.to = ids.get(copy.to);
          if (!copy.from && !copy.to && !(isNum(copy.x1) && isNum(copy.y1) && isNum(copy.x2) && isNum(copy.y2))) continue;
        }
        if (copy.type === 'note' && copy.boxId) copy.boxId = ids.get(copy.boxId) || null;
        const built = makeItem(copy);
        if (copy.origin) built.origin = { ...copy.origin };
        made.push(built);
      }
      if (!made.length) throw new Error('nothing usable in that packet');
      host.pushUndo();
      for (const it of made) host.addItem(it);
      host.select(made.map((it) => it.id));
      changed('import');
      return { imported: made.length, ids: made.map((it) => it.id) };
    },

    // ------------------------------------------------------------------- view
    fit() {
      host.fitView();
      return { zoom: Math.round((host.board().view?.scale || 1) * 100) };
    },

    // Read-only bridge to the optional Rust/WASM engine (?engine=wasm).
    engine(args = {}) {
      const status = host.engineStatus ? host.engineStatus() : { loaded: false, error: null };
      if (!status.loaded) {
        const why = status.error ? ` (${status.error})` : '';
        throw new Error(`the wasm engine is not loaded${why}; open this page with ?engine=wasm`);
      }
      const cmd = text(args.cmd, 'info');
      if (!['info', 'state', 'scene', 'geometry'].includes(cmd)) {
        throw new Error('the app bridge is read-only: info, state, scene, geometry');
      }
      if (cmd === 'geometry' && !args.args) throw new Error('geometry needs args');
      return {
        status,
        engine: host.engineRun({ cmd, args: args.args || {} }),
      };
    },

    undo() {
      host.undo();
      return commands.info();
    },

    redo() {
      host.redo();
      return commands.info();
    },

    // --------------------------------------------------- FlowCraft AI & Collab
    material(args = {}) {
      const kind = text(args.kind, 'tracing');
      host.addMaterial(kind, args.color);
      const added = host.board().items.at(-1);
      return { item: clone(added) };
    },

    connect(args = {}) {
      const from = text(args.from);
      const to = text(args.to);
      if (!from || !to) throw new Error('connect needs from and to item ids');
      host.pushUndo();
      const arrow = {
        id: host.uid(),
        type: 'arrow',
        from,
        to,
        ...(args.fromPort ? { fromPort: text(args.fromPort) } : {}),
        ...(args.toPort ? { toPort: text(args.toPort) } : {}),
        line: text(args.line, 'orthogonal'),
        ...(args.label ? { label: text(args.label) } : {}),
        ...(args.color ? { color: text(args.color) } : {}),
      };
      host.addItem(arrow);
      changed('connect');
      return { item: clone(arrow) };
    },

    arrange(args = {}) {
      if (Array.isArray(args.ids) && args.ids.length) host.select(args.ids);
      host.runArrange(text(args.kind, 'align'), text(args.arg, 'top'));
      return { ok: true };
    },

    fill(args = {}) {
      const it = host.itemById(text(args.id));
      if (!it) throw new Error('item not found');
      const color = text(args.color);
      if (!color) throw new Error('fill needs color');
      host.pushUndo();
      if (it.type === 'box') { it.fill = color; if (it.material) delete it.material; }
      else if (it.type === 'note') it.customBg = color;
      else if (it.type === 'text') it.ink = color;
      changed('fill');
      return { item: clone(it) };
    },

    adjust(args = {}) {
      const it = host.itemById(text(args.id));
      if (!it) throw new Error('item not found');
      host.pushUndo();
      if (isNum(args.opacity)) it.opacity = clamp(args.opacity, 0.05, 1);
      if (isNum(args.angle)) it.angle = clamp(args.angle, -360, 360);
      if (isNum(args.blur)) it.blur = clamp(args.blur, 0, 20);
      changed('adjust');
      return { item: clone(it) };
    },

    'holder.list'() {
      return { entries: host.studioDock?.getEntries?.() || [] };
    },

    'holder.copy'(args = {}) {
      if (Array.isArray(args.ids) && args.ids.length) host.select(args.ids);
      const ok = Boolean(host.studioDock?.copyToHolder?.());
      return { ok, entries: host.studioDock?.getEntries?.().length || 0 };
    },

    'holder.move'(args = {}) {
      if (Array.isArray(args.ids) && args.ids.length) host.select(args.ids);
      const ok = Boolean(host.studioDock?.moveToHolder?.());
      return { ok, entries: host.studioDock?.getEntries?.().length || 0 };
    },

    'holder.pull'(args = {}) {
      const entries = host.studioDock?.getEntries?.() || [];
      const idx = isNum(args.index) ? args.index : 0;
      const entry = entries[idx];
      if (!entry) throw new Error('no holder entry at that index');
      const at = (isNum(args.x) && isNum(args.y)) ? { x: args.x, y: args.y } : null;
      const ok = Boolean(host.studioDock?.pullFromHolder?.(entry.id, { move: Boolean(args.move), at }));
      return { ok, name: entry.name };
    },

    'sheet.copyTo'(args = {}) {
      if (Array.isArray(args.ids) && args.ids.length) host.select(args.ids);
      host.copySelectionToSheet(text(args.layer, 'base'));
      return { ok: true };
    },

    'sheet.moveTo'(args = {}) {
      if (Array.isArray(args.ids) && args.ids.length) host.select(args.ids);
      host.moveSelectionToSheet(text(args.layer, 'base'));
      return { ok: true };
    },

    'sheet.commitAll'(args = {}) {
      host.commitSheetToBoard(text(args.fromLayer, 'tracing'), Boolean(args.move));
      return { ok: true };
    },

    'sheet.carry'(args = {}) {
      host.carrySheetToHolder(text(args.layer, 'tracing'));
      return { ok: true };
    },
  };

  const board = {
    version: '0.7.2.6',
    commands: Object.keys(commands).sort(),
    run(name, args = {}) {
      const fn = commands[name];
      if (!fn) throw new Error(`unknown command ${name}; try ${board.commands.join(', ')}`);
      return fn(args && typeof args === 'object' ? args : {});
    },
  };

  window.CraftBoard = board;
  return board;
}
