// WBCraft / FlowCraft Core: Safe Boolean Logic & Math Expression Engine (Zero eval(), Zero dependencies)
// Supports:
// - Arithmetic: A + B, A - B, A * B, A x B, A / B, A % B, (A + B) * C
// - Comparisons: ==, =, !=, <>, >, <, >=, <=
// - Boolean Logic: AND, OR, XOR, NOT, YES/TRUE, NO/FALSE
// - Conditionals: IF(cond, thenVal, elseVal) and IF cond THEN thenVal ELSE elseVal
// - Graph Evaluation: flows values along incoming arrows (A, B, ...) and writes live Result to Data Graphics

function tokenize(expr) {
  const tokens = [];
  const s = String(expr || '').trim();
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) { i += 1; continue; }
    // Quoted strings
    if (ch === '"' || ch === "'") {
      const q = ch;
      let str = '';
      i += 1;
      while (i < s.length && s[i] !== q) {
        if (s[i] === '\\' && i + 1 < s.length) { str += s[i + 1]; i += 2; }
        else { str += s[i]; i += 1; }
      }
      i += 1;
      tokens.push({ t: 'str', v: str });
      continue;
    }
    // Numbers
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(s[i + 1] || ''))) {
      let num = '';
      while (i < s.length && /[0-9.]/.test(s[i])) { num += s[i]; i += 1; }
      tokens.push({ t: 'num', v: Number(num) });
      continue;
    }
    // Two-char operators
    const two = s.slice(i, i + 2);
    if (['==', '!=', '<>', '>=', '<=', '&&', '||'].includes(two)) {
      tokens.push({ t: 'op', v: two === '<>' ? '!=' : two });
      i += 2;
      continue;
    }
    // Single-char operators & punctuation
    if ('+-*/%()=><!,×÷'.includes(ch)) {
      const norm = ch === '×' ? '*' : ch === '÷' ? '/' : ch;
      tokens.push({ t: norm === '(' || norm === ')' || norm === ',' ? norm : 'op', v: norm });
      i += 1;
      continue;
    }
    // Identifiers & keywords (also allow standalone 'x' between values as multiply!)
    if (/[A-Za-z_]/.test(ch)) {
      let id = '';
      while (i < s.length && /[A-Za-z0-9_.]/.test(s[i])) { id += s[i]; i += 1; }
      const up = id.toUpperCase();
      const prev = tokens[tokens.length - 1];
      if ((id === 'x' || id === 'X') && prev && (prev.t === 'num' || prev.t === 'id' || prev.t === ')')) {
        tokens.push({ t: 'op', v: '*' });
      } else if (['AND', 'OR', 'XOR', 'NOT', 'IF', 'THEN', 'ELSE'].includes(up)) {
        tokens.push({ t: 'kw', v: up });
      } else if (up === 'TRUE' || up === 'YES') {
        tokens.push({ t: 'bool', v: true });
      } else if (up === 'FALSE' || up === 'NO') {
        tokens.push({ t: 'bool', v: false });
      } else {
        tokens.push({ t: 'id', v: id });
      }
      continue;
    }
    i += 1;
  }
  return tokens;
}

export function evaluateExpression(expr, vars = {}) {
  const tokens = tokenize(expr);
  if (!tokens.length) return { ok: false, value: null, error: 'Empty expression' };

  const varMap = new Map();
  for (const [k, v] of Object.entries(vars || {})) {
    varMap.set(k.toLowerCase(), v);
  }

  let pos = 0;
  const peek = () => tokens[pos] || null;
  const next = () => tokens[pos++] || null;

  const toNum = (v) => {
    if (typeof v === 'number') return v;
    if (typeof v === 'boolean') return v ? 1 : 0;
    const n = Number(String(v ?? '').replace(/[$,%\s]/g, ''));
    return Number.isFinite(n) ? n : 0;
  };
  const toBool = (v) => {
    if (typeof v === 'boolean') return v;
    if (typeof v === 'number') return v !== 0;
    const s = String(v ?? '').trim().toLowerCase();
    return s !== '' && s !== '0' && s !== 'false' && s !== 'no';
  };

  function parseIf() {
    if (peek()?.t === 'kw' && peek().v === 'IF') {
      next();
      if (peek()?.t === '(') {
        next();
        const cond = parseOr();
        if (peek()?.t === ',') next();
        const thenV = parseOr();
        let elseV = false;
        if (peek()?.t === ',') {
          next();
          elseV = parseOr();
        }
        if (peek()?.t === ')') next();
        return toBool(cond) ? thenV : elseV;
      }
      const cond = parseOr();
      if (peek()?.t === 'kw' && peek().v === 'THEN') next();
      const thenV = parseOr();
      let elseV = false;
      if (peek()?.t === 'kw' && peek().v === 'ELSE') {
        next();
        elseV = parseOr();
      }
      return toBool(cond) ? thenV : elseV;
    }
    return parseOr();
  }

  function parseOr() {
    let left = parseXor();
    while ((peek()?.t === 'kw' && peek().v === 'OR') || (peek()?.t === 'op' && peek().v === '||')) {
      next();
      const right = parseXor();
      left = toBool(left) || toBool(right);
    }
    return left;
  }

  function parseXor() {
    let left = parseAnd();
    while (peek()?.t === 'kw' && peek().v === 'XOR') {
      next();
      const right = parseAnd();
      left = toBool(left) !== toBool(right);
    }
    return left;
  }

  function parseAnd() {
    let left = parseCompare();
    while ((peek()?.t === 'kw' && peek().v === 'AND') || (peek()?.t === 'op' && peek().v === '&&')) {
      next();
      const right = parseCompare();
      left = toBool(left) && toBool(right);
    }
    return left;
  }

  function parseCompare() {
    let left = parseAdd();
    while (peek()?.t === 'op' && ['==', '=', '!=', '>', '<', '>=', '<='].includes(peek().v)) {
      const op = next().v;
      const right = parseAdd();
      const bothNum = typeof left === 'number' && typeof right === 'number';
      if (op === '==' || op === '=') {
        left = bothNum ? left === right : String(left).toLowerCase() === String(right).toLowerCase();
      } else if (op === '!=') {
        left = bothNum ? left !== right : String(left).toLowerCase() !== String(right).toLowerCase();
      } else if (op === '>') left = toNum(left) > toNum(right);
      else if (op === '<') left = toNum(left) < toNum(right);
      else if (op === '>=') left = toNum(left) >= toNum(right);
      else if (op === '<=') left = toNum(left) <= toNum(right);
    }
    return left;
  }

  function parseAdd() {
    let left = parseMul();
    while (peek()?.t === 'op' && (peek().v === '+' || peek().v === '-')) {
      const op = next().v;
      const right = parseMul();
      left = op === '+' ? toNum(left) + toNum(right) : toNum(left) - toNum(right);
    }
    return left;
  }

  function parseMul() {
    let left = parseUnary();
    while (peek()?.t === 'op' && ['*', '/', '%'].includes(peek().v)) {
      const op = next().v;
      const right = parseUnary();
      const r = toNum(right);
      if (op === '*') left = toNum(left) * r;
      else if (op === '/') left = r === 0 ? NaN : toNum(left) / r;
      else if (op === '%') left = r === 0 ? NaN : toNum(left) % r;
    }
    return left;
  }

  function parseUnary() {
    if ((peek()?.t === 'kw' && peek().v === 'NOT') || (peek()?.t === 'op' && peek().v === '!')) {
      next();
      return !toBool(parseUnary());
    }
    if (peek()?.t === 'op' && peek().v === '-') {
      next();
      return -toNum(parseUnary());
    }
    if (peek()?.t === 'op' && peek().v === '+') {
      next();
      return toNum(parseUnary());
    }
    return parsePrimary();
  }

  function parsePrimary() {
    const tok = next();
    if (!tok) return 0;
    if (tok.t === 'num' || tok.t === 'str' || tok.t === 'bool') return tok.v;
    if (tok.t === '(') {
      const val = parseIf();
      if (peek()?.t === ')') next();
      return val;
    }
    if (tok.t === 'id') {
      const key = tok.v.toLowerCase();
      if (varMap.has(key)) return varMap.get(key);
      // Support shorthand "AB" meaning A AND B when A and B exist
      if (key === 'ab' && varMap.has('a') && varMap.has('b')) {
        return toBool(varMap.get('a')) && toBool(varMap.get('b'));
      }
      return tok.v;
    }
    return 0;
  }

  try {
    const raw = parseIf();
    const value = typeof raw === 'number' && Number.isFinite(raw) ? Math.round(raw * 10000) / 10000 : raw;
    return { ok: true, value, display: formatLogicResult(value) };
  } catch (err) {
    return { ok: false, value: null, error: String(err?.message || err) };
  }
}

export function formatLogicResult(value) {
  if (typeof value === 'boolean') return value ? 'YES' : 'NO';
  if (typeof value === 'number') return Number.isNaN(value) ? 'ERR (÷0)' : String(value);
  return String(value ?? '');
}

function parseNodeValue(it) {
  const raw = it.data?.Result ?? it.data?.Value ?? it.data?.Val ?? it.data?.Input;
  if (raw === undefined || raw === '') return undefined;
  if (typeof raw === 'number' || typeof raw === 'boolean') return raw;
  const s = String(raw).trim();
  const up = s.toUpperCase();
  if (up === 'YES' || up === 'TRUE') return true;
  if (up === 'NO' || up === 'FALSE') return false;
  const num = Number(s.replace(/[$,%\s]/g, ''));
  return Number.isFinite(num) && s !== '' ? num : s;
}

export function evaluateBoardLogic(items) {
  const boxes = (items || []).filter((i) => i.type === 'box' && !i.container && !i.material);
  const byId = new Map(boxes.map((b) => [b.id, b]));
  const incoming = new Map(boxes.map((b) => [b.id, []]));
  for (const a of (items || [])) {
    if (a.type === 'arrow' && byId.has(a.from) && byId.has(a.to)) {
      incoming.get(a.to).push({ arrow: a, from: byId.get(a.from) });
    }
  }

  // Global named variables from any box carrying data.Var + data.Value
  const globalVars = {};
  for (const b of boxes) {
    const vName = b.data?.Var || b.data?.Name;
    const val = parseNodeValue(b);
    if (vName && val !== undefined) globalVars[String(vName).trim()] = val;
  }

  let evaluated = 0;
  // Multi-pass (up to 4 passes) so chained formulas A -> B -> C propagate cleanly
  for (let pass = 0; pass < 4; pass++) {
    let changed = false;
    for (const b of boxes) {
      const expr = b.data?.Formula || b.data?.Expr || b.data?.Rule;
      if (!expr) continue;
      const localVars = { ...globalVars };
      const inc = incoming.get(b.id) || [];
      inc.forEach(({ arrow, from }, idx) => {
        const val = parseNodeValue(from);
        if (val === undefined) return;
        const letter = String.fromCharCode(65 + idx); // A, B, C...
        localVars[letter] = val;
        if (from.data?.Var) localVars[String(from.data.Var).trim()] = val;
        if (arrow.label) localVars[String(arrow.label).trim()] = val;
      });

      const res = evaluateExpression(expr, localVars);
      if (!res.ok) continue;
      const prev = b.data.Result;
      if (prev !== res.display) {
        b.data.Result = res.display;
        changed = true;
      }
      if (b.data?.Var) globalVars[String(b.data.Var).trim()] = res.value;
      if (pass === 0) evaluated += 1;

      if (typeof res.value === 'boolean') {
        b.fill = res.value ? '#e6f4ea' : '#fce8e6';
        b.stroke = res.value ? '#107c10' : '#c53929';
        b.ink = res.value ? '#143d18' : '#4a1410';
      }
    }
    if (!changed) break;
  }
  return evaluated;
}

export function makeFormulaLogicTemplate(uid) {
  const items = [];
  const box = (shape, x, y, w, h, label, style, data) => {
    const id = uid();
    items.push({ id, type: 'box', shape, x, y, w, h, label, ...style, data });
    return id;
  };
  const link = (from, fromPort, to, toPort, label = '', color = '#3955a3') => {
    items.push({ id: uid(), type: 'arrow', from, fromPort, to, toPort, line: 'orthogonal', label, color });
  };

  const BLUE = { fill: '#e8eef9', stroke: '#3955a3', ink: '#1b2b52' };
  const AMBER = { fill: '#fff2cc', stroke: '#bf9000', ink: '#3b2f05' };
  const PURPLE = { fill: '#f3e8fd', stroke: '#7719aa', ink: '#310b47' };
  const GREEN = { fill: '#e6f4ea', stroke: '#107c10', ink: '#143d18' };
  const RED = { fill: '#fce8e6', stroke: '#c53929', ink: '#4a1410' };

  const aId = box('data', 60, 80, 150, 56, 'Input A', BLUE, { Var: 'A', Value: '12' });
  const bId = box('data', 60, 220, 150, 56, 'Input B', BLUE, { Var: 'B', Value: '4' });

  const sumId = box('process', 300, 50, 165, 56, 'Add (A + B)', PURPLE, { Var: 'Sum', Formula: 'A + B' });
  const mulId = box('process', 300, 150, 165, 56, 'Multiply (A x B)', PURPLE, { Var: 'Prod', Formula: 'A x B' });
  const divId = box('process', 300, 250, 165, 56, 'Divide (A / B)', PURPLE, { Var: 'Ratio', Formula: 'A / B' });

  const gateId = box('decision', 560, 132, 165, 92, 'IF A > B\n(Boolean Gate)', AMBER, { Formula: 'IF(A > B, YES, NO)' });
  const yesId = box('terminator', 810, 90, 160, 54, 'Route YES\n(A Exceeds B)', GREEN, { Outcome: 'TRUE' });
  const noId = box('terminator', 810, 210, 160, 54, 'Route NO\n(B >= A)', RED, { Outcome: 'FALSE' });

  link(aId, 'e', sumId, 'w', 'A');
  link(bId, 'e', sumId, 'w', 'B');
  link(aId, 'e', mulId, 'w', 'A');
  link(bId, 'e', mulId, 'w', 'B');
  link(aId, 'e', divId, 'w', 'A');
  link(bId, 'e', divId, 'w', 'B');
  link(aId, 'e', gateId, 'w', 'A');
  link(bId, 'e', gateId, 'w', 'B');
  link(gateId, 'e', yesId, 'w', 'YES', '#107c10');
  link(gateId, 's', noId, 'w', 'NO', '#c53929');

  evaluateBoardLogic(items);
  return { name: 'Formula & Boolean Logic', items };
}
