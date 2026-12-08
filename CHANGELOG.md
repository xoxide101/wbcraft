# Changelog

The version lives here, in `CraftBoard.version` (`js/commands.js`), in the README
and in the zip name. They should always say the same number.

## 0.7.2.6

- **The hand tool stops when its button does.** Dragging the board with the hand
  tool and releasing outside the window could leave the drag following the
  cursor, panning on every hover with no button down. A move that reports the
  button already up now ends the pan where the cursor is, and a pan only follows
  the pointer that started it.
- **`index.html?selftest=1` checks the gestures themselves.** A small panel
  drives the real listeners with the sequences that broke the hand tool — a
  middle press whose `pointerup` never arrives, a hover after one, a cancelled
  press, and the hand tool's own drag — and says pass or fail per case. It needs
  no install or test runner, so it can be run on the browser that has the bug,
  and it leaves the board view where it found it.

## 0.7.2.5

- **Middle-button panning no longer dies after one gesture.** A `pointerup`
  released over another window can be swallowed, which left the hand tool
  holding a gesture that had already finished: the first pan worked and every
  later middle press was ignored until a reload, while the next hover dragged
  the board to the cursor. A middle press now replaces the stray gesture instead
  of being refused, and a move that reports the button is already up ends it
  where the cursor is.
- **A half-finished drag is cleared** when the hand tool is pressed with no
  button down, so a swallowed `pointerup` cannot wedge selection either.

## 0.7.2.4

- **One rule for frames and containers.** A titled frame, an imported container,
  a swimlane and a file folder are now the same thing to the code: a holder.
  Dragging, copying, merging and the group explorer use one test, so a frame
  carries what is inside it exactly as a container does — including frames
  nested inside frames, whatever order they were added in.
- **Hold what’s inside works on frames.** The selection menu offers the toggle
  for any holder, and a detached frame stays detached across a reload and a
  sync (the server keeps `holdInside` now).
- **Frame export.** *Export frame as PNG* / *Export frame as SVG* write the frame
  and everything it holds, cropped to the frame. Selecting a frame and using the
  normal export does the same, and the canvas, PNG, PDF and SVG painters draw
  the 28px title bar the screen shows instead of a tape label.
- **Per-board history diff.** Each save in the history list now says which
  boards would change (`Alpha board: ~1 shape · Second board: −1 shape`), and a
  rename, surface change, saved view or sheet toggle counts as a board setting
  instead of disappearing from the preview.
- **Review fixes.** Deleting a comment after a remote sync no longer brings it
  back; a frame around a mixed-sheet selection says which items stayed put;
  frames always paint behind other boxes, including after an import; and a
  restore confirms itself in the status bar.
- **Performance bench and concepts.** `node test/perf.mjs` measures the server
  paths that grow with the document (save, state read, 40-snapshot history
  diff), and `docs/PERF.md` records the numbers with the follow-up ideas.

## 0.7.2.3

- **Comment threads.** A pin is a conversation now: it shows who wrote it and
  when, **Reply** adds to the thread and reopens a resolved one, and a pin with
  replies wears a dot. Up to 50 replies per comment, each with its author.
- **Version history previews the change.** Each save in the list says what
  restoring it would do — `restore: +4 −2 shapes · ~1 comment` — counted against
  the live boards, so you can tell a wrong drag from a good one before restoring.
- **Frames.** *⋯ → Frame the selection* wraps what you have selected (or drops a
  blank frame) in a titled container. The title sits in a bar across the top, the
  frame stays behind what is inside it, and dragging the frame carries its
  contents along.
- Replies, comment authors and frames survive the server round trip, and
  `GET /api/history` returns the `diff` it now uses for the preview.

## 0.7.2.2

- **Comments.** *⋯ → Comment on selection…* pins a numbered note to the selection
  (or to the middle of the view when nothing is selected). Click a pin to read
  it, **Resolve** it — the pin turns into a tick — or **Delete** it. Pins stay
  screen-sized at every zoom, and they live in the board document, so they sync
  and travel in a saved board file like the rest of it.
- **Version history.** The server keeps the last 40 saves beside the data file
  (`data/boards.json.history.json`) and *⋯ → Version history…* lists them with
  their time and board counts; **Restore** reloads the page on that save.
  `GET /api/history` and `POST /api/history/restore { rev }` expose the same.
- **Lay out shapes is scoped to the sheet.** It only ranks and moves shapes on
  the sheet you are drawing on, and only follows links on that sheet, so the
  marks under the tracing paper and on the film are never shuffled by tidying a
  flow.
- **Readable ruled paper.** The binder and spiral notebook pages draw their rules
  a little stronger, on the board and in the SVG export.
- **Materials keep their proportions.** The page, ring and glue layers of the
  binder, spiral notebook, tablet and pad now size themselves from the item
  instead of a fixed sliver, so the rings close, the ruled page is there and the
  glue band keeps its depth when a prop is resized.

## 0.7.2.1

- **Templates.** *⋯ → Start from …* opens one of six starter boards: **Flowchart**,
  **Swimlane process**, **Org chart**, **Mind map**, **Weekly planner** and
  **Review board** (three container columns with notes pinned inside). Each
  loads as its own board with fresh item ids, then fits.
- **Lay out shapes.** Select shapes — or nothing, for every shape on the board —
  and *⋯ → Lay out shapes top-down / left-right* ranks them from their links and
  places them in bands, whatever their sizes, centred where they already were.
  Undo puts them back.
- **Saved views and Present.** *Add this view* stores the camera; *Present views*
  hides the bars and shelf and steps through the saved views with ← → (Esc
  leaves). Views live in the board document and sync with it.
- **PDF export.** *⋯ → Export PDF (A4 pages)* cuts the board into A4 sheets,
  paints each one with the same painter as the PNG export, and wraps them into a
  single PDF with no dependencies.
- **Props scale with their item.** The binder, spiral pad, tablet and the paper,
  notepad and binder stacks now draw their spine, rings, wire, bezel, glue band
  and bands in container units, and their tape label and type grow with the box,
  so a 2× binder looks like a 2× binder. The SVG export uses the same
  proportions.
- **Views in the API.** The server normalises and merges `views` like `sheets`,
  so a walk-through survives a reload and another browser.

## 0.7.1

Same build as 0.21.0, published under the 0.7.1 number so it carries on from
the 0.3–0.6 downloads. Everything listed under 0.21.0 below is in it.

## 0.21.0

- **Notebooks and props.** Six new materials on the Papers shelf, all ordinary
  boxes with a look:
  - **Ring binder** — dark spine, three rings and a ruled page.
  - **Spiral notebook** — ruled page with a wire binding down the left edge.
  - **11″ tablet** — an iPad / Galaxy Tab frame with a screen to write on.
  - **Paper stack** — plain white sheets, no rules.
  - **Notepad stack** — a pile of plain white notepads with a glued top edge.
  - **Binder stack** — coloured binder spines stacked on a shelf.
  They place at sensible sizes, take notes, labels and links, resize, move
  between sheets and export to SVG/PNG with their look, and the server keeps the
  new material ids instead of dropping them on sync. The sample board now has a
  row of all six, so *⋯ → Load sample board* shows them beside the papers.

## 0.20.0

- **Thought bubbles.** Two new stencils under Things — *Thought bubble* and
  *Thought bubble ↴* — draw a scalloped cloud with three bubbles trailing from
  its lower corner, and the words sit inside the cloud. Rotate or mirror the
  shape to aim the tail at whatever is doing the thinking.
- **Connections without a line.** A link's dash can now be `none`: the two
  things stay joined, the link still selects, moves and exports, but only its
  label is drawn. That gives a symbol or a word between two parts with no line
  running across the board.
- **Labels and symbols on links.** Every link label is a normal label, so a
  check, an arrow, a warning sign or a word works. `labelSize` sets the type —
  from 6px to 72px — and the white pill around it grows with the words instead
  of clipping them. Pick sizes and symbols from **Links ▾** or the Lines tab of
  the Studio panel; double-click a link to type any label.
- **Select a link by clicking it.** The line, an invisible connection's hit
  strip and the label pill all select the link, and right-clicking any of them
  opens the link's own menu.

## 0.19.1

- **Middle-button panning works on Windows again.** The press now runs on
  pointer events with pointer capture instead of mouse events, so a browser that
  answers the middle press with its own autoscroll pan and then stops sending
  mousemove still pans the board. The gesture keeps going when the cursor leaves
  the board and comes back, and the autoscroll arrows and middle-click paste
  never appear.

## 0.19.0

- **Papers start off.** New boards and the sample open with the tracing paper
  and clear film switched off; their tabs and marks are still there when needed.
- **Trace without committing.** Marks and snapshots stay on their sheet. **Snap**
  now frames what is underneath, so an empty sheet can catch the board as one
  picture and draw over a fixed view.
- **Make it permanent.** Right-click a sheet tab for *Make this sheet permanent*
  (move its marks to the board), *Merge this sheet into one picture* (a single
  overlay that still follows the sheet switch) or *Merge this sheet onto the
  board* (one permanent picture). The same actions live under `⋯` while a sheet
  is active, and *Merge all layers into the board* combines every sheet.
- **Merge sections.** Select any mix of marks and *Merge into one picture* from
  the right-click menu; they become one image object on the board.
- **Complete, merged and section exports.** `⋯` exports a merged PNG of what is
  visible, a complete PNG of every layer (including switched-off sheets) or SVG;
  a sheet can be exported alone as a transparent PNG. Commands gain
  `sheet.commit`, `sheet.flatten`, `sheet.export`, `merge.layers`,
  `merge.selection`, and `export`/`svg` accept `includeHidden`.

## 0.18.0

- **The everything board.** The built-in sample is now a 112-item showcase on
  one large sheet: notes inside a container, loose writing and ink, labelled
  and dashed/elbow links, every shape pack, rich text and every list style, the
  same picture in Fill / Stretch / Whole / Tile / Centre, all seven paper
  materials, and all five post-it flags connected to a thought cloud. Loading
  it fits the whole sheet (about 20% on a laptop), so the detail is a zoom away.
- **2× working resolution.** Dragging, resizing and new shape creation snap at
  13 units instead of 26, giving finer placement without changing any existing
  board coordinates. Pin dots remain at 26.
- **Sharper PNG exports.** Export density now targets 4× (was a fixed 2×) and
  backs off only when the board would exceed a 48-megapixel budget. Dot
  rendering on large exports no longer stops early.
- **Wide text keeps its width.** Loose text was always capped at 420px by CSS,
  so long headings wrapped and overlapped the section below. Text items now use
  their stored width (up to 2000px) before measuring, and remember the measured
  size afterwards.

## 0.17.0

- **Images inside shapes.** Any box or flowchart shape can hold a picture behind
  its label. Right-click → *Fill shape with image…*, or pick one from the new
  **Shape image** row in the edit dialog, then choose **Fill (crop)**,
  **Stretch**, **Whole image**, **Tile** or **Centre at size**. The picture is
  clipped by the shape outline, keeps the label readable, and exports to SVG
  (clipped image, including tiled patterns) and PNG.
- **Post-it flags.** New **Post-it Flags** shape pack: Flag →, Flag ←, Flag ↔,
  Ribbon flag and Soft flag. They behave like every other shape, so connectors
  and arrow ends attach to them; use them for thought flags or document-map
  directions.
- **More document papers.** Papers & Materials gains **3-hole paper** (US
  Letter style), **2-hole paper**, **yellow legal pad** and **graph paper**.
  The SVG export draws their punched holes, margin rules and grids too.
- Box materials and shape images now survive server sync: `material` was not
  part of the box fields before, and `img`/`imgFit`/`imgW`/`imgH` are validated
  on both sides.

## 0.16.0

- **Rich text in box labels.** Select words and use bold, italic, underline or
  an ink, in the inline bar or in the edit dialog. Only the selected words
  change; the rest of the box keeps the box's own style. **Ctrl+B / Ctrl+I /
  Ctrl+U** work too. The dialog now edits the label as rich text (its own
  paper), while notes and free writing keep the simple text area.
- **Runs, not HTML.** Formatting is kept as a small run list beside the plain
  label (`{ t, b, i, u, c }`), validated against the words on the board and on
  the server, so labels remain searchable, syncable and safe to render. SVG and
  PNG exports draw each run's weight, slant, underline and ink; list markers
  stay unformatted.

## 0.15.1

- **Shape labels now use the shape's real inside.** Each outline has its own
  inner box — slanted, round, cut and banded shapes keep words away from the
  narrow edges — and the label is centred in that box instead of the bounding
  rectangle. Type grows to fill the available room and shrinks only when the
  words would not fit, so labels stay inside from tiny shapes to large ones.
- Labels with a list get the same fit in plain boxes, and the SVG export uses
  the same inner boxes and fitting rule as the board.

## 0.15.0

- **Lists in any box.** The edit dialog has a new **List** menu: bullets,
  `1. 2. 3.`, `a. b. c.`, `A. B. C.`, `i. ii. iii.`, `I. II. III.` or
  `01. 02. 03.` (to 99). Markers are added when the label is drawn, so the
  stored text stays plain, editable and safe to sync.
- **Multi-line box labels.** **Shift+Enter** starts a new line while typing on
  the board, or write several lines in the dialog. SVG and PNG exports draw
  every line with its marker, and the server keeps the `list` field.
- **Mind Map and Things shape packs.** 16 new stencil objects: central idea,
  topic, branch, idea, thought, side note, bracket and ring; folder, file, tag,
  speech bubble, window, frame, cylinder and block arrow (56 shapes in all).
- **Shape sync fix.** Commands and the server now accept any registered shape
  key instead of a fixed 15-shape list, so stencil shapes are no longer dropped
  when a board is synced or edited through `CraftBoard.run`.

## 0.14.1

- **Shapes no longer pile up when added.** A shape picked from the stencil
  without a drop point now lands **to the right of the selected shape** (or
  below it when there is no room), and otherwise cascades outward from the
  middle instead of covering what is already on the board. Flowcharts and mind
  maps grow in a readable direction without dragging every new shape first.
  A shape dropped from the stencil still lands under the pointer.
- **Connectors between close shapes take a short elbow instead of a loop.** The
  orthogonal router now decides facing from the ports themselves rather than
  their stubs, so two shapes a few pixels apart get a two-bend route through
  the gap instead of a route that rose above both shapes, doubled back and came
  down into the target. Vertical pairs get the same treatment. The core suite
  covers the tight-gap case in both directions.

## 0.14.0

- **Modular high-performance core (`js/core/`).**
  - **O(1) item lookup & connector adjacency index (`js/core/index.js`)**: eliminates linear `Array.find` scans and updates only connectors attached to moved shapes during drag frames (~30× faster lookups, ~850× faster drag link sweeps on 500-shape diagrams).
  - **Structural delta undo/redo (`js/core/history.js`)**: stores compact per-item diffs instead of full-board JSON snapshots (~265× smaller undo RAM) and rebuilds DOM only for affected items.
  - **Dirty-checked renderer & SVG leak fix**: skips redundant `innerHTML` reparsing in `drawShapes()`, caches `fitFlowLabel()` / `drawTexts()` measurements and `drawInk()` stroke signatures, and cleans up connector endpoint `<circle>` dots on removal.
  - **Async IndexedDB persistence (`js/core/storage.js`)**: stores per-board records in `wbcraft-db` alongside `wbcraft.v1` fallback, lifting the ~5 MB `localStorage` ceiling.
- **Visio-grade geometry & connectors (`js/core/geometry.js`, `js/core/shapes.js`, `js/core/arrange.js`).**
  - **Magnetic glue ports (`N / E / S / W`)**, **obstacle-aware orthogonal router**, **interactive connector labels** (double-click any connector to label; exports to SVG), and **live smart alignment snap guides** during drag.
  - **31 shapes across 4 packs**: all 15 original flowchart shapes plus Swimlane, Network & Infra (Server, Router, Switch, Firewall, Workstation, Server Rack, Load Balancer), UML & Arch (Class, Component, Actor, Package, Folded Note), and Org & Basic.
  - **Arrange tools**: Align (`Left / Center / Top / Middle`), Distribute (`H / V`), and Match Size.
- **Touch-friendly Studio UI, Tactile Materials & Tablet Pro Tools (`js/core/studio-dock.js`, `js/core/protools.js`).**
  - **Header Studio selector + left-centered floating panel** (`Shapes`, `Papers`, `Pens`, `Colors`, `Lines`, `Holder`) with left-edge minimize/expand pull-tab, center `✥` drag/re-snap handle, accessible `aria-label` names, and dock-aware `fitView()`.
  - **Movable, resizable, rippable/trimmable materials**: drop **Tracing Paper**, **Clear Film**, and **Index Cards** directly on the canvas, rip/trim them, and export them faithfully to SVG.
  - **Multi-item & Group Custom Shape Holder**: Copy or Move single items or whole groups + internal connectors between Holder, sheets, and boards (both directions, including right-click menus).
  - **32 crisp square Studio Colours** + full-spectrum colour wheel, **Right-Edge Size & Opacity sliders** (collapsible, with quick `🎨` Colours button), **Smudge / Blend**, **Fill Bucket**, **Eyedropper**, **Lasso Select**, **Layers drawer with per-layer opacity**, **Adjustments (`Opacity / Rotate / Blur`)**, **2-finger/3-finger tap Undo/Redo**, and **2-point fast/AI ink stroke support** + new `CraftBoard` collab commands (`material`, `connect`, `arrange`, `fill`, `adjust`, `holder.*`).
  - **Modern Fabric Right-Click Menu** with Quick-Action strip, inline `∅ Transparent (Outline Only)` & Fill/Outline colour swatches, automatic black/white contrast trace around coloured objects, and streamlined White / Black boards (Cork removed).

## 0.13.0

- **Lines get ends and patterns.** A drawn line can now finish in an
  **arrowhead**, at **both ends**, or in a **dot**, and can be **solid**,
  **dashed** or **dotted** — the same vocabulary links already had. The options
  live in the line tool's **▾** next to the style and width, the draft shows
  them while you draw, and selecting a line and opening the same menu restyles
  it in place as one undo step. The pattern is sized from the line's own width,
  so a thin line gets a fine dash and a bold one a bold dash. Ends and patterns
  are part of the item, so they survive reloads, the board JSON, the shared API
  and both exports (SVG paths and PNG pixels draw the same heads and dots).
- **Bend a line after drawing it.** With a line selected, a small dot sits on
  every point it was drawn through: drag a dot to move that point, double-click
  a dot to take it out (a line keeps at least two), and double-click the line
  itself to add a point where you clicked. The line follows the pointer while
  you drag, and the whole bend is one undo step.

## 0.12.4

- **Restyle a line after it is drawn.** Click a line with the select tool (or
  catch it with the marquee/pen loop), then open the **▾** beside the line tool
  or right-click and choose **Line style…**. Straight, squiggle, round, elbow,
  ink and width apply to the selected lines at once, as one undo step each, and
  the menu opens showing that line's current look. With nothing selected the
  same choices set the next line.
- **The mini editor has the same basics as the dialog.** Double-clicking a note,
  a shape label or writing now shows a small formatting bar above it: bold,
  italic, underline, left/centre/right and the six inks. Ctrl/Cmd+B, I and U work
  while typing, Esc throws the edit away, and the look is saved on the item, so
  it matches what **Edit in dialog…** shows.

## 0.12.3

- **Edit in dialog.** Right-click a note, shape, box or piece of writing and
  choose **Edit in dialog…** for a small word-processor panel: bold, italic,
  underline, left/centre/right alignment, a size list and quick inks, plus room
  to type longer text. The look is stored on the item itself (`fontWeight`,
  `fontStyle`, `underline`, `align`, `fontSize`/`size`, `ink`), so it survives
  reloads, board JSON, SVG export and the shared API.
- **Lines, point to point.** A new line tool draws a route with as many points
  as you click, finished with Enter, a double-click or a right-click (Esc
  cancels). The **▾** beside it picks the auto style — **straight**, **squiggle**,
  **round** (a flowing curve through the points) or **elbow** (right angles) —
  along with ink and width. Lines live on the board, export to SVG and PNG with
  the same geometry, and undo as one step.
- The existing link-style button is now labelled **Link style**, so it is clear
  it styles the selected arrows while the new tool draws free lines.

## 0.12.2

- **Colours for shapes and boxes.** A flowchart shape or group box can now be
  recoloured: select it and pick a colour in the toolbar, or right-click it and
  choose **Colour…** (the menu names its current colour). Notes work the same
  way, including in a mixed selection, and undo puts each item's own colour back.
- **New shapes arrive coloured.** A shape placed from the stencil takes the
  current colour instead of starting translucent.
- Imported exact fills are kept until you choose a palette colour, which clears
  the imported fill so the pick actually shows.

## 0.12.1

- **Middle-button panning everywhere.** The hand tool now runs on plain mouse
  events, so a press that starts on a note, a label or editable text pans the
  board instead of being swallowed, and the browser cannot take the gesture for
  its own autoscroll. Middle-click still never pastes or scrolls the page.
- **A quieter, icon-first toolbar.** Every tool, selection action and top-bar
  button is a compact icon; its name and shortcut appear on hover or keyboard
  focus, so the top row stays small and still says what each control does.
- **Office-style colour gallery.** The note colour menu is now a titled swatch
  grid: the current colour is ticked, hovering names the colour, and the dot in
  the toolbar keeps showing the colour that will be used.

## 0.12.0

- **Visio fidelity.** The importer now reads `StyleSheets` and their
  `FillStyle`/`LineStyle`/`TextStyle` chains, document `Colors`/`ColorEntry`,
  theme colour schemes, fills, line colours and weights, font size/weight/style,
  alignment and transparency. Hex colours are kept exactly and also mapped to
  the nearest existing note palette id.
- **Rotation.** `Angle` is read from ShapeSheet cells, boxes and their SVG
  outlines render around their centre, and arrow attachment intersects the
  rotated rectangle instead of the old upright bounds. Export bounds account for
  the rotated corners.
- **Connectors that look like connectors.** Geometry `MoveTo`/`LineTo` rows
  (including paths inherited from a master) become routed links; `RouteStyle`/
  `ShapeRouteStyle` chooses right-angle or straight, and line colour, weight,
  dash and arrowheads are kept.
- **Containers and swimlanes** become dashed boxes with their children placed
  inside, rather than being flattened or treated as one opaque master icon.
- **Text fields.** `<fld>` entries resolve from `Field` rows, including page
  name/number/count, dates and shape data from `Shape Data`/`Property` sections.
  Labels fall back to `Comment` or a master name when no text is present.
- **Page picker.** Multi-page `.vsdx` files ask which pages to import, with
  shape/link counts and an all-pages toggle. `parseVisio(bytes, { pages })` is
  available to scripts too.
- **Visual stencil.** The Shapes menu is now a searchable grid of SVG previews
  with click-to-place, pointer drag-to-place and ★ favourites stored locally.
- **SVG export.** `⋯` → *Export board as SVG…* writes the current board using
  the same flowchart paths, rotated boxes, notes, ink and routed links, as does
  `CraftBoard.run('svg')` / `run('export', { format: 'svg' })`.
- **Real-file corpus.** Three genuine Visio files (rotation, colours,
  connectors) are checked in under `test/fixtures/vsdx` with their BSD-3-Clause
  licence and parsed by `node test/real-visio.mjs`; GitHub Actions runs that and
  the synthetic importer suite on every push and pull request.
- The shared server now preserves the new box styling/angle/container fields,
  routed arrow points and all 15 stencil shapes through a sync round trip.

## 0.11.10

- **Touch-friendly menu.** On phones and foldables (and narrow windows) the
  right-click/long-press menu is now a bottom sheet with a grab handle: 44px
  rows, 48px and 15px type under a coarse pointer, hidden keyboard hints,
  scrolling with overscroll containment, safe-area padding, a rise animation
  that respects reduced motion, and a popover that flips above the pointer on
  desktop.
- **Menu accessibility.** `role="menu"`/`menuitem`, labels on separators, focus
  moves to the first action, arrow/Home/End navigation, Escape closes, and focus
  returns to where it was.
- **Phone layout cleanup.** The tool strip and sheet tabs are swipeable strips
  instead of overflowing the page, the status bar wraps without widening it,
  touch controls are 44px, safe-area insets are respected, and the viewport no
  longer disables page zoom.
- Measured at 390×844, 700×900, 820×1180 and 1280×800: no horizontal page
  overflow, the menu fits and scrolls, 22 actions reachable; coarse-pointer test
  (touch context) gives 48px rows and long-press opens the sheet.

## 0.11.9

- **Right-click → Make into tracing paper / Make into clear film.** The item's
  `layer` moves to that sheet and the sheet is shown if it was hidden, so the
  note does not vanish. *Put back on the board* appears while an item is on a
  sheet. Works on one note or a multi-selection, one undo step.

## 0.11.8

- **Visio importer hardened against real files.** Page names and page setup come
  from `pages.xml`; missing `Width`/`Height` are resolved through
  `masters.xml`, its relationships and the master shape; master-backed group
  icons stay one item instead of exploding into their sub-shapes; `Comment`
  becomes a fallback label; connectors can be recognised by their master; Topic
  and Task map to circle/process.
- **Every page imports**, as one board per page, named from the drawing.
- **Shape stencil grows to 15**: Manual input, Delay, Display, Internal storage,
  Off-page link and Subprocess join the existing nine, in the toolbar menu and
  the `.vsdx` mapping.
- Tested against four real Visio files (LibreOffice libvisio sample, BPMN In
  Color, a PnP drawing, a marketing diagram): 4/5/3/12 shapes and 0/4/0/10
  linked connectors respectively, no NaN geometry. The test suite grew to 19
  checks, including masters, page names, multiple pages and master connectors.

## 0.11.7

- **Import Visio drawings (.vsdx).** The More menu and drag-and-drop now take a
  `.vsdx`, unpack it in the browser (no dependencies, store and deflate) and turn
  page 1 into a board: boxes keep position, size, text and the nearest flowchart
  shape; connectors become straight links between the shapes they touch. Theme,
  masters, rotations and extra pages are not carried over.
- `node test/visio.mjs` builds .vsdx packages in memory and checks the parser;
  `test/fixtures/flow.vsdx` is the same drawing for trying the UI.

## 0.11.6

- **The app renders its hand-drawn geometry through wasm** when `?engine=wasm`
  is set. `js/vendor/wasm-sketch.js` routes rough rects, paper clips, arrow
  curves and tilts to the engine and falls back to the JS kit per call if wasm
  is absent or errors. Verified identical output to the JS kit for all four.
- **npm publish workflow**: `.github/workflows/npm-publish.yml` tests and packs
  `wasm/` on `engine-v*` tags or by hand, then publishes with the repo's
  `NPM_TOKEN` secret under the `alpha` tag.

## 0.11.5

- **Traces resolve in the engine's `scene()`.** `scene().traces` now carries the
  trace box, its `of`, the resolved live `source` item, its `kind`, and
  `missing: true` for deleted or cross-board sources. Editing the source shows
  up on the next `scene()`; 31 engine checks cover it.
- **Optional wasm bridge in the app.** Open the page with `?engine=wasm` and
  `CraftBoard.run('engine', { cmd: 'scene' })` answers from Rust; supported
  commands are `info`, `state`, `scene` and `geometry` (read-only). Without the
  flag, or if the wasm fails to load, the app stays entirely on the JS path and
  the command says so.
- Engine 0.1.0-alpha.2: rebuilt artifact (247,715 bytes) and npm metadata.

## 0.11.4

- **Engine has npm metadata.** `wasm/package.json` (name `wbcraft-engine`,
  0.1.0-alpha.1, ESM entry, wasm in `files`, test/build scripts) packs to an
  ~86 KB tarball; `npm test` runs the 26 engine checks. Not published to npm.
- The download zip includes the package file, so the engine can be packed from
  the unzipped folder too.

## 0.11.3

- **The download now includes the engine.** The zip carries `wasm/` (Rust
  crate, built `wbcraft_engine.wasm`, JS glue, smoke test and demo) so one
  download has the app and the alpha library. Rust's `target/` is excluded from
  packaging; `wasm/build.sh` rebuilds the artifact.
- The app still does not load the engine; it remains a separate alpha package.

## 0.11.2

- **The “latest” link was being served stale.** GitHub's `raw/main/...` path
  cached the replaced zip and kept handing back 0.11.0; `raw/refs/heads/main/…`
  resolves fresh. The README now uses that form for `wbcraft-latest.zip` and
  `SHA256SUMS`, so the stable link really does follow the newest build.

## 0.11.1

- **The download link works again.** The README's “current build” link pointed at
  the 0.9.0 zip even when its text said 0.11.0. The Download section now leads
  with `build/wbcraft-latest.zip` (replaced on every release, so that URL never
  changes), lists the versioned builds, and links `build/SHA256SUMS`. The README
  inside the zip carries the same absolute links, so it works after unzipping.
- Builds: `wbcraft-latest.zip` plus `wbcraft-<version>.zip`; `build/SHA256SUMS`
  lists both, updated on each release.

## 0.11.0

- **Connection types.** An arrow now stores `line` (curve/straight), `ends`
  (one/both/none/dot), `dash` (solid/dashed/dotted), `width` (1–12) and
  `color`. Select a link and use **Line ▾** — Ends, Line, Style and Weight
  groups — or pass the fields to `update`. The server normalises them, and old
  arrows keep the curve-with-one-head default. Export draws the chosen style.
- **Strokes trace.** A trace of a sketch shows the ink itself, scaled into the
  card in its own colour and width, redrawn whenever the source changes; the
  words are hidden. Traces also count sketches in their box.
- **Export clipping fixed.** Trace cards clipped everything, including their
  words and ink, because the clip path was empty; word traces export again and
  a stroke trace exports with real ink (verified in the PNG pixels).
- Follow-ups added: orthogonal routing, per-sheet links, tracing pictures and
  arrows.

## 0.10.1

- **Trace from the toolbar.** Select anything and press **Trace** in the
  selection actions: each source gets a live trace placed just below it, the
  traces become the selection, and the status line says the original is what
  you edit. Duplicate now keeps traces too, and `resize` accepts them.
- **Trace text fits.** A trace shrinks its words from 17px down to 7px to stay
  inside its card — a 110×90 trace of a 95-character note is readable without
  clipping.
- **Traces export.** The PNG painter draws trace cards (dashed edge, paper
  colour, current words, "trace" tag), and traces count towards the export
  bounds, so exporting a trace on its own no longer comes back empty.
- Follow-ups now plan **connection types**: line shapes, none/one/both arrow
  ends, solid/dashed/dotted, width and colour stored on the arrow.

## 0.10.0

- **Traces.** `{ "type": "trace", "of": { "board", "item" }, "x", "y", "w", "h" }`
  draws another item live: a note's text or a box's label, in the source's
  colour, inside a dashed `trace` card. Move and resize it like a note; edit the
  source and it follows. A missing source says "source gone" and is restored by
  undo. Traces are ordinary items for selection, stacking, duplicating, deleting
  and arrows, and they save through the server like any other type.
- **Every shape checked.** All nine outlines were rendered with labels at the
  same size; the fit check now measures width as well as height, so a circle or
  cloud label shrinks instead of touching its rim.

## 0.9.3

- **Shape labels fit.** A flowchart label now uses the whole inside of its
  shape (less room in a diamond or a hexagon), wraps instead of running over
  the outline, and shrinks a little when the words are long, down to 8px. It
  was 14px on one line before, so "Does the text fit inside the diamond
  comfortably?" spilled across the edges.
- **Editing a label behaves.** The text stays centred while you type, the caret
  starts at the end, clicking inside the editable label places the caret rather
  than dragging the shape, and the edit no longer shows a full-box dashed
  outline that spilled outside a diamond.
- Removing a board while one of its labels is being edited no longer leaves a
  render error behind.

## 0.9.0

- **Visio-style shapes**: Process, Decision, Start / end, Data, Document, Store,
  Prepare, Circle and Cloud, from the **Shapes ▾** toolbar menu or
  `CraftBoard.run('add', { type: 'box', shape: 'decision', label: 'Is it clear?' })`.
  A shape is a box with an outline: it moves, resizes, restacks, takes a label by
  double-click, links with arrows, exports and syncs like everything else.
- Server accepts `shape` (and an optional `color`) on boxes.

## 0.8.1

- Close board asks in an in-page `<dialog>`; `window.confirm` could hang or be
  ignored in a sandboxed frame.

## 0.8.0

- Detach (⧉) is undoable: undo removes the torn-off board, redo restores it.
- `origin: { board, at, by }` on every item, kept through sync and packet imports.
- Dead tint CSS removed.

## 0.7.0

- Every sheet is its own world (tint + layers), so sheets can be added: `+` by the
  tabs, or `sheet.add`.

## 0.6.0

- `export` takes ids; right-click → Export selection as PNG.

## 0.5.0

- Sheets as objects: list of `{ id, name, kind, shown }`, tabs drawn from it,
  double-click renames, `sheet` takes an id or a name.

## 0.4.0

- `export` command; item packets (`share` / `import`) with [rules](docs/ITEMS.md);
  sheet tabs instead of a dropdown; plan in [docs/PLAN.md](docs/PLAN.md).

## 0.3.0

- Works under `/craft/wbcraft/` (API beside the page, `WBCRAFT_BASE`);
  `window.CraftBoard` with 22 commands.

## 0.2.0

- Sample board, board JSON format, load/save/open/clear, rotation kept by the
  server.

## 0.1.0

- The board: notes, writing, boxes, ink, pictures, arrows, three sheets, undo,
  live sync, PNG export, CLI.
