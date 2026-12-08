// Gesture self-check. Loaded only when the page is opened with ?selftest=1.
//
// The hand tool has gone dead twice in the field without being reproducible
// here, so this drives the sequences that broke it through the app's real
// listeners: a middle press whose pointerup never arrives, a hover after one, a
// cancelled press, and the hand tool's own drag. Open index.html?selftest=1 on
// the browser that has the bug and read the panel. No install, no runner; the
// board's view is put back where it was when the run ends.

const POINTER = 9871;
const rows = [];
const TOLERANCE = 1.5;

const frame = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
const stage = () => document.querySelector('#stage');
const world = () => document.querySelector('#world');
const panning = () => document.body.classList.contains('panning');
const near = (a, b, tol = TOLERANCE) => Math.abs(a - b) <= tol;

function view() {
  const matrix = new DOMMatrix(getComputedStyle(world()).transform);
  return { x: matrix.e, y: matrix.f };
}

function fire(target, type, init) {
  target.dispatchEvent(new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    composed: true,
    pointerId: POINTER,
    pointerType: 'mouse',
    isPrimary: true,
    ...init,
  }));
}

function centre() {
  const box = stage().getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  return { x, y, el: document.elementFromPoint(x, y) || stage() };
}

// One middle-button drag. `up: false` is the swallowed-pointerup case: the
// press and its move happen, but no ending ever arrives.
async function middleDrag(dx, dy, { up = true } = {}) {
  const p = centre();
  const before = view();
  fire(p.el, 'pointerdown', { button: 1, buttons: 4, clientX: p.x, clientY: p.y });
  const started = panning();
  fire(p.el, 'pointermove', { button: -1, buttons: 4, clientX: p.x + dx, clientY: p.y + dy });
  await frame();
  if (up) fire(window, 'pointerup', { button: 1, buttons: 0, clientX: p.x + dx, clientY: p.y + dy });
  const after = view();
  return { started, dx: after.x - before.x, dy: after.y - before.y, left: panning() };
}

// The same for the hand tool itself: a left press, which the pan tool's
// pointerdown handler turns into a pan.
async function handDrag(dx, dy, { up = true } = {}) {
  const p = centre();
  const before = view();
  fire(p.el, 'pointerdown', { button: 0, buttons: 1, clientX: p.x, clientY: p.y });
  fire(p.el, 'pointermove', { button: -1, buttons: 1, clientX: p.x + dx, clientY: p.y + dy });
  await frame();
  if (up) fire(window, 'pointerup', { button: 0, buttons: 0, clientX: p.x + dx, clientY: p.y + dy });
  const after = view();
  return { dx: after.x - before.x, dy: after.y - before.y, left: panning() };
}

async function hover(dx, dy) {
  const p = centre();
  const before = view();
  fire(p.el, 'pointermove', { button: -1, buttons: 0, clientX: p.x + dx, clientY: p.y + dy });
  await frame();
  const after = view();
  return { dx: after.x - before.x, dy: after.y - before.y, left: panning() };
}

function key(k) {
  document.body.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
}

function check(label, pass, detail) {
  rows.push({ label, pass: Boolean(pass), detail });
}

async function run() {
  const start = view();

  // 1. The plain case, twice: a pan that works must keep working.
  const first = await middleDrag(40, 24);
  const second = await middleDrag(-25, -12);
  check('middle drag pans the board',
    first.started && near(first.dx, 40) && near(first.dy, 24) && !first.left,
    `moved ${first.dx.toFixed(1)}, ${first.dy.toFixed(1)}`);
  check('a second middle drag still pans',
    second.started && near(second.dx, -25) && near(second.dy, -12) && !second.left,
    `moved ${second.dx.toFixed(1)}, ${second.dy.toFixed(1)}`);

  // 2. A press whose pointerup was swallowed must not block the next press.
  const stray = await middleDrag(18, 10, { up: false });
  const recovered = await middleDrag(30, 15);
  check('a lost pointerup does not wedge the next press',
    stray.started && recovered.started && near(recovered.dx, 30) && near(recovered.dy, 15) && !recovered.left,
    `next drag moved ${recovered.dx.toFixed(1)}, ${recovered.dy.toFixed(1)}`);

  // 3. …and the leftover gesture must not drag the board on hover. This is the
  //    one that used to send the view to the cursor.
  await middleDrag(20, 12, { up: false });
  const hovered = await hover(90, 60);
  check('a hover after a lost pointerup leaves the board alone',
    near(hovered.dx, 0) && near(hovered.dy, 0) && !hovered.left,
    `hover moved ${hovered.dx.toFixed(1)}, ${hovered.dy.toFixed(1)}`);
  await middleDrag(0, 0); // clears anything left behind

  // 4. A cancelled press ends the gesture rather than leaving the cursor on.
  const p = centre();
  const beforeCancel = view();
  fire(p.el, 'pointerdown', { button: 1, buttons: 4, clientX: p.x, clientY: p.y });
  fire(p.el, 'pointermove', { button: -1, buttons: 4, clientX: p.x + 12, clientY: p.y + 8 });
  await frame();
  fire(window, 'pointercancel', { button: 1, buttons: 0, clientX: p.x + 12, clientY: p.y + 8 });
  const afterCancel = view();
  check('pointercancel ends the pan',
    !panning() && near(afterCancel.x - beforeCancel.x, 12) && near(afterCancel.y - beforeCancel.y, 8),
    `moved ${(afterCancel.x - beforeCancel.x).toFixed(1)}, ${(afterCancel.y - beforeCancel.y).toFixed(1)}`);

  // 5. The hand tool's own drag: an ending that went missing must stop it, not
  //    let it keep following the cursor with no button down.
  key('h');
  const handTool = document.body.dataset.tool === 'pan';
  const hand = await handDrag(34, 20, { up: false });
  const handHover = await hover(80, 50);
  check('the hand tool pans with its button down',
    handTool && near(hand.dx, 34) && near(hand.dy, 20),
    `moved ${hand.dx.toFixed(1)}, ${hand.dy.toFixed(1)}`);
  check('the hand tool stops when its button is up',
    near(handHover.dx, 0) && near(handHover.dy, 0) && !handHover.left,
    `hover moved ${handHover.dx.toFixed(1)}, ${handHover.dy.toFixed(1)}`);

  // 6. A hand drag left half-finished must not block the middle button either.
  await handDrag(15, 9, { up: false });
  const afterHand = await middleDrag(22, 11);
  check('a stale hand drag does not block the middle button',
    near(afterHand.dx, 22) && near(afterHand.dy, 11) && !afterHand.left,
    `middle drag moved ${afterHand.dx.toFixed(1)}, ${afterHand.dy.toFixed(1)}`);

  key('v');

  // Put the view back, so running the check does not move the board.
  const end = view();
  if (!near(end.x, start.x, 0.5) || !near(end.y, start.y, 0.5)) {
    await middleDrag(start.x - end.x, start.y - end.y);
  }

  return rows;
}

function panel() {
  let el = document.querySelector('#selftest');
  if (el) return el;
  el = document.createElement('div');
  el.id = 'selftest';
  el.setAttribute('role', 'status');
  el.style.cssText = [
    'position:fixed', 'top:14px', 'left:14px', 'z-index:99999', 'max-width:470px',
    'padding:14px 16px', 'border-radius:12px', 'background:#fffdf7', 'color:#23262d',
    'border:1px solid #d9d2c4', 'box-shadow:0 10px 30px rgba(20,18,14,.18)',
    'font:13px/1.45 ui-monospace,SFMono-Regular,Menlo,monospace',
  ].join(';');
  document.body.appendChild(el);
  return el;
}

function draw(el, pass) {
  const head = pass
    ? '<strong style="color:#1d6b3a">Gesture self-check: all checks passed</strong>'
    : '<strong style="color:#8d2b1f">Gesture self-check: something failed</strong>';
  const lines = rows.map((row) => {
    const mark = row.pass ? '✓' : '✗';
    const colour = row.pass ? '#1d6b3a' : '#8d2b1f';
    return `<div style="margin-top:6px;color:${colour}">${mark} ${row.label}`
      + `<span style="color:#6b6558"> — ${row.detail}</span></div>`;
  }).join('');
  el.innerHTML = `${head}${lines}`
    + '<div style="margin-top:10px;color:#6b6558">Close the tab, or press Escape, to go back to the board.</div>';
}

(async () => {
  if (window.__wbSelfTest) return;
  window.__wbSelfTest = true;
  const el = panel();
  el.textContent = 'Gesture self-check running…';
  try {
    // Let the board finish loading before driving it.
    for (let i = 0; i < 60 && (!world() || !window.CraftBoard); i += 1) await frame();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    await frame();
    await run();
  } catch (error) {
    rows.push({ label: 'the check itself threw', pass: false, detail: String(error && error.message || error) });
  }
  const pass = rows.length > 0 && rows.every((row) => row.pass);
  document.documentElement.dataset.selftest = pass ? 'pass' : 'fail';
  window.__wbSelfTestRows = rows;
  draw(el, pass);
})();
