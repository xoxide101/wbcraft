# Follow-ups

Ideas that came out of the 0.7.2.4 and 0.7.2.5 reviews, in the order they are
worth doing. Each one says when it ships.

## Proving the hand tool

- **Reproduce the report on the reporter's browser.** The 0.7.2.5 fix rests on a
  chain of reasoning, not a sighting: no Windows engine was available, so "the
  pan dies after one gesture" was never watched happening. Run the sequence by
  hand on Chrome and Edge on Windows — middle-drag, release the button outside
  the window, move back in, middle-drag again, alt-tab mid-drag — and write down
  what actually happened in a `docs/TESTING.md` browser matrix, release by
  release. A release note that says "no longer dies" should be backed by that
  row.
- **A `?selftest=1` gesture check.** *(shipped in 0.7.2.6)* Because the app has no dependencies, the
  only place a browser test can run is the app itself: a hidden route that
  synthesises press → cancel → press and press → lost `pointerup` sequences,
  then asserts the view moved by the drag delta and `body.panning` cleared. It
  would take ten seconds to run on the machine that has the bug, and it needs no
  test runner or download.
- **Show the hand-tool state.** A status-bar line while the middle button is
  down ("Middle button: drag to move the board") makes a wedged gesture visible
  instead of silent, and gives the next report something concrete to quote.

## Gesture state, properly owned

- **Give a drag an owner.** `drag` carries no pointer or device identity, so
  nothing can tell a live drag from one whose `pointerup` was swallowed. Store
  the `pointerId` and `pointerType` that started it, end it only for that
  pointer, and the same stale check used by the middle button can protect the
  hand tool, resize handles and boxing.
- **The hand-tool pan still follows the cursor after a lost `pointerup`.**
  *(fixed in 0.7.2.6)* `onMove` had no `buttons` check, so a `startPan` drag
  whose release went missing kept panning on plain hover. It now ends where the
  cursor is, and only follows the pointer that started it.
- **One owner for the `panning` class.** Start, move, cancel, blur and both end
  paths write it today; a single `endGesture()` that clears state, class and
  capture would remove the ways they can disagree.
- **Extract the pointer layer.** Gestures live inside the 8,500-line
  `js/app.js`. `js/core/` already holds `groups`, `arrange`, `layout` and
  `studio-dock`; a `js/core/gestures.js` (press/move/end, capture, stale rules)
  would give the next bug a single file to land in.

## Correctness first

- **Undo for comments, frames and board settings.** Undo snapshots items only,
  so Ctrl+Z after Resolve, Delete, a frame wrap or a rename does nothing. Give
  the undo record the whole board (items, comments, name, surface, sheets) and
  apply it as one step.
- **A restore point.** Restoring reloads the page on an old save with no way
  back. Keep the document that was live before the restore as a synthetic
  snapshot so the history list can return to it.
- **Server field allow-list test.** `normItem` has to list every field that may
  persist; `holdInside` was missing for two releases. Add a round-trip test that
  sends one item of each type with every field set and asserts the server
  returns all of them, so a new field cannot silently vanish.

## Frames, next slice

- **Containment, not just carrying.** Dropping an item fully inside a frame
  should bind it (`boxId`); dragging it out should unbind it; resizing a frame
  should optionally grow to keep its contents inside. That turns frames into
  structure instead of a move shortcut.
- **Fit a frame to its contents** and **fit a frame to the view**, so a wrap
  made by hand can be tidied later. The server test is already there
  (`holdInside` + geometry), it just needs a command and a menu entry.
- **Frame navigator.** A small outline of frames (title, count, jump) makes a
  wide board navigable; Present could walk frame to frame like slides, and PDF
  export could put one frame per page.
- **Frame layout templates.** A few ready-made frames (review, retro, storyboard)
  that arrive on the sheet already titled, sized and empty.

## Comments and review

- **Show resolved / all / mine.** With a few threads a board needs a filter, and
  a resolved thread should be findable without remembering where the tick is.
- **Mentions and a daily digest.** `@name` in a thread plus "3 open threads"
  in the status bar; the server already keeps authors and timestamps.
- **Pin a thread to more than one item.** Review often covers a whole frame; a
  comment can currently point at one item or the board.

## Performance work (see `docs/PERF.md`)

- **Hash each board per snapshot** so `/api/history` compares hashes instead of
  every item. This is the big one: 127 ms at 1,000 items × 40 snapshots, and
  seconds at the 4 MB document cap.
- **Store snapshots as per-board deltas** instead of forty full copies, which
  also makes the per-board diff the natural representation.
- **Viewport culling for the board.** `render()` walks every item; a spatial
  index plus culling (the approach tldraw and JointJS document) keeps pan and
  zoom flat as a board grows past a few thousand items.
- **Debounce the save/snapshot path.** Every client edit sends the whole
  document; at 1,000 items that is a 150 KB body, ~17 ms of server work and a
  full history file rewrite per edit.

## Smaller nice things

- **Board search.** Find text across boards and shapes, jump to the hit.
- **Ink pressure and velocity width.** The stroke format already keeps points;
  adding width per point would make the pen feel less uniform.
- **Read-only share links.** A server route that serves one board without the
  editor, for review on a phone.
- **Vector PDF.** PDF comes from rasterised pages today; drawing the same SVG
  geometry into the PDF would make print output sharp at any size.
- **Split the server document rules out of `server.js`.** Normalisation, merge
  and diff are 900 lines beside routing and static files; one module per
  concern would make the allow-list and merge tests much easier to write.
