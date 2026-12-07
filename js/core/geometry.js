// FlowCraft Core: Visio Geometry Engine
// - Magnetic Connection Ports (N/E/S/W rotated with shape angle)
// - Smart Orthogonal Router (perpendicular port exit/entry + shape-avoidance detours)
// - Smart Alignment Guides (live edge & center snapping during drag)

const CARDINALS = [
  { id: 'n', u: 0.5, v: 0, nx: 0, ny: -1 },
  { id: 'e', u: 1, v: 0.5, nx: 1, ny: 0 },
  { id: 's', u: 0.5, v: 1, nx: 0, ny: 1 },
  { id: 'w', u: 0, v: 0.5, nx: -1, ny: 0 },
];

export function itemRect(it) {
  if (!it || it.w == null || it.h == null) return null;
  return { x: it.x, y: it.y, w: it.w, h: it.h, cx: it.x + it.w / 2, cy: it.y + it.h / 2 };
}

// Returns the 4 cardinal glue ports in world space, respecting shape rotation.
export function shapePorts(it) {
  if (!it || it.w == null || it.h == null) return [];
  const cx = it.x + it.w / 2;
  const cy = it.y + it.h / 2;
  const angle = ((Number(it.angle) || 0) * Math.PI) / 180;
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  return CARDINALS.map((c) => {
    const lx = (c.u - 0.5) * it.w;
    const ly = (c.v - 0.5) * it.h;
    return {
      id: c.id,
      x: cx + lx * ca - ly * sa,
      y: cy + lx * sa + ly * ca,
      nx: c.nx * ca - c.ny * sa,
      ny: c.nx * sa + c.ny * ca,
    };
  });
}

export function portPoint(it, portId) {
  if (!it || !portId) return null;
  const ports = shapePorts(it);
  return ports.find((p) => p.id === portId) || null;
}

export function nearestPort(it, pt, maxDist = Infinity) {
  const ports = shapePorts(it);
  let best = null;
  let bestD = maxDist;
  for (let i = 0; i < ports.length; i += 1) {
    const p = ports[i];
    const d = Math.hypot(p.x - pt.x, p.y - pt.y);
    if (d <= bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

// Picks the cleanest cardinal port pair when a connector has no explicit ports pinned.
export function bestPortPair(from, to) {
  const rf = itemRect(from);
  const rt = itemRect(to);
  if (!rf || !rt) return null;
  const dx = rt.cx - rf.cx;
  const dy = rt.cy - rf.cy;
  let fromId;
  let toId;
  if (Math.abs(dx) >= Math.abs(dy)) {
    fromId = dx >= 0 ? 'e' : 'w';
    toId = dx >= 0 ? 'w' : 'e';
  } else {
    fromId = dy >= 0 ? 's' : 'n';
    toId = dy >= 0 ? 'n' : 's';
  }
  return {
    p1: portPoint(from, fromId),
    p2: portPoint(to, toId),
  };
}

function simplifyOrtho(pts) {
  const dedup = [];
  for (const p of pts) {
    if (!dedup.length || Math.hypot(p.x - dedup[dedup.length - 1].x, p.y - dedup[dedup.length - 1].y) > 0.5) {
      dedup.push(p);
    }
  }
  if (dedup.length <= 2) return dedup;
  const out = [dedup[0]];
  for (let i = 1; i < dedup.length - 1; i += 1) {
    const a = out[out.length - 1];
    const b = dedup[i];
    const c = dedup[i + 1];
    const colX = Math.abs(a.x - b.x) < 0.5 && Math.abs(b.x - c.x) < 0.5;
    const colY = Math.abs(a.y - b.y) < 0.5 && Math.abs(b.y - c.y) < 0.5;
    if (!colX && !colY) out.push(b);
  }
  out.push(dedup[dedup.length - 1]);
  return out;
}

function segHitsRect(a, b, r, pad = 6) {
  const minX = Math.min(a.x, b.x);
  const maxX = Math.max(a.x, b.x);
  const minY = Math.min(a.y, b.y);
  const maxY = Math.max(a.y, b.y);
  return maxX > r.x - pad && minX < r.x + r.w + pad && maxY > r.y - pad && minY < r.y + r.h + pad;
}

function pathHitsObstacles(pts, obstacles) {
  if (!obstacles || !obstacles.length) return [];
  const hit = [];
  for (let o = 0; o < obstacles.length; o += 1) {
    const r = obstacles[o];
    for (let i = 1; i < pts.length; i += 1) {
      if (segHitsRect(pts[i - 1], pts[i], r, 6)) {
        hit.push(r);
        break;
      }
    }
  }
  return hit;
}

function pathLength(pts) {
  let len = 0;
  for (let i = 1; i < pts.length; i += 1) {
    len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  return len;
}

// Visio-style orthogonal router: exits perpendicular to source port and enters perpendicular to target port,
// detouring cleanly around shapes and intermediate obstacles when ports face away or cross items.
export function routeOrthogonal(p1, p2, fromRect = null, toRect = null, stub = 22, obstacles = null) {
  const n1x = p1.nx ?? (Math.abs(p2.x - p1.x) >= Math.abs(p2.y - p1.y) ? Math.sign(p2.x - p1.x) || 1 : 0);
  const n1y = p1.ny ?? (n1x ? 0 : Math.sign(p2.y - p1.y) || 1);
  const n2x = p2.nx ?? -n1x;
  const n2y = p2.ny ?? -n1y;

  const s1 = { x: p1.x + n1x * stub, y: p1.y + n1y * stub };
  const s2 = { x: p2.x + n2x * stub, y: p2.y + n2y * stub };

  const horiz1 = Math.abs(n1x) >= Math.abs(n1y);
  const horiz2 = Math.abs(n2x) >= Math.abs(n2y);
  const pts = [p1, s1];

  if (horiz1 && horiz2) {
    // Both ports horizontal (E/W). Facing is decided on the ports themselves,
    // not the stubs: when two shapes sit a few pixels apart the stubs cross
    // each other and the old test made the route loop up and over the source.
    const facing = (n1x > 0 && n2x < 0 && p2.x >= p1.x) || (n1x < 0 && n2x > 0 && p2.x <= p1.x);
    if (facing) {
      const mx = (p1.x + p2.x) / 2;
      if (Math.abs(p2.y - p1.y) >= 0.5) pts.push({ x: mx, y: s1.y }, { x: mx, y: s2.y });
    } else if (Math.sign(n1x) === Math.sign(n2x)) {
      const outerX = n1x > 0 ? Math.max(s1.x, s2.x) : Math.min(s1.x, s2.x);
      pts.push({ x: outerX, y: s1.y }, { x: outerX, y: s2.y });
    } else {
      const minY = Math.min(fromRect ? fromRect.y : p1.y, toRect ? toRect.y : p2.y) - stub;
      const maxY = Math.max(fromRect ? fromRect.y + fromRect.h : p1.y, toRect ? toRect.y + toRect.h : p2.y) + stub;
      const midY = (fromRect && toRect && Math.abs(fromRect.cy - toRect.cy) > (fromRect.h + toRect.h) / 2 + stub)
        ? (s1.y + s2.y) / 2
        : (Math.abs(s1.y - minY) + Math.abs(s2.y - minY) <= Math.abs(s1.y - maxY) + Math.abs(s2.y - maxY) ? minY : maxY);
      pts.push({ x: s1.x, y: midY }, { x: s2.x, y: midY });
    }
  } else if (!horiz1 && !horiz2) {
    // Both ports vertical (N/S), same tight-gap rule as the horizontal pair.
    const facing = (n1y > 0 && n2y < 0 && p2.y >= p1.y) || (n1y < 0 && n2y > 0 && p2.y <= p1.y);
    if (facing) {
      const my = (p1.y + p2.y) / 2;
      if (Math.abs(p2.x - p1.x) >= 0.5) pts.push({ x: s1.x, y: my }, { x: s2.x, y: my });
    } else if (Math.sign(n1y) === Math.sign(n2y)) {
      const outerY = n1y > 0 ? Math.max(s1.y, s2.y) : Math.min(s1.y, s2.y);
      pts.push({ x: s1.x, y: outerY }, { x: s2.x, y: outerY });
    } else {
      const minX = Math.min(fromRect ? fromRect.x : p1.x, toRect ? toRect.x : p2.x) - stub;
      const maxX = Math.max(fromRect ? fromRect.x + fromRect.w : p1.x, toRect ? toRect.x + toRect.w : p2.x) + stub;
      const midX = (fromRect && toRect && Math.abs(fromRect.cx - toRect.cx) > (fromRect.w + toRect.w) / 2 + stub)
        ? (s1.x + s2.x) / 2
        : (Math.abs(s1.x - minX) + Math.abs(s2.x - minX) <= Math.abs(s1.x - maxX) + Math.abs(s2.x - maxX) ? minX : maxX);
      pts.push({ x: midX, y: s1.y }, { x: midX, y: s2.y });
    }
  } else if (horiz1 && !horiz2) {
    const goodCorner = ((s2.x - s1.x) * n1x >= -1) && ((s1.y - s2.y) * n2y >= -1);
    if (goodCorner) {
      pts.push({ x: s2.x, y: s1.y });
    } else {
      const mx = (s1.x + s2.x) / 2;
      pts.push({ x: mx, y: s1.y }, { x: mx, y: s2.y });
    }
  } else {
    const goodCorner = ((s2.y - s1.y) * n1y >= -1) && ((s1.x - s2.x) * n2x >= -1);
    if (goodCorner) {
      pts.push({ x: s1.x, y: s2.y });
    } else {
      const my = (s1.y + s2.y) / 2;
      pts.push({ x: s1.x, y: my }, { x: s2.x, y: my });
    }
  }

  pts.push(s2, p2);
  let best = simplifyOrtho(pts);

  // If the default route crosses an intermediate note or shape, test clean detours around it
  if (obstacles && obstacles.length) {
    const blockers = pathHitsObstacles(best, obstacles);
    if (blockers.length) {
      const minX = Math.min(...blockers.map((r) => r.x)) - stub;
      const maxX = Math.max(...blockers.map((r) => r.x + r.w)) + stub;
      const minY = Math.min(...blockers.map((r) => r.y)) - stub;
      const maxY = Math.max(...blockers.map((r) => r.y + r.h)) + stub;
      const candidates = [
        simplifyOrtho([p1, s1, { x: s1.x, y: minY }, { x: s2.x, y: minY }, s2, p2]),
        simplifyOrtho([p1, s1, { x: s1.x, y: maxY }, { x: s2.x, y: maxY }, s2, p2]),
        simplifyOrtho([p1, s1, { x: minX, y: s1.y }, { x: minX, y: s2.y }, s2, p2]),
        simplifyOrtho([p1, s1, { x: maxX, y: s1.y }, { x: maxX, y: s2.y }, s2, p2]),
      ];
      let bestHits = blockers.length;
      let bestLen = pathLength(best);
      for (const cand of candidates) {
        const hits = pathHitsObstacles(cand, obstacles).length;
        const len = pathLength(cand);
        if (hits < bestHits || (hits === bestHits && len < bestLen)) {
          best = cand;
          bestHits = hits;
          bestLen = len;
        }
      }
    }
  }

  return best.slice(1, -1);
}

// Smart alignment guides while dragging a selection against neighbor edges & centers.
export function computeSnapGuides(movingIds, originMap, dx, dy, items, getLayer, activeLayer, threshold = 7) {
  const movingSet = new Set(movingIds);
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const [id, orig] of originMap) {
    const it = items.find ? null : null; // sizes come from orig if present
    const w = orig.w || 0;
    const h = orig.h || 0;
    minX = Math.min(minX, orig.x + dx);
    minY = Math.min(minY, orig.y + dy);
    maxX = Math.max(maxX, orig.x + dx + w);
    maxY = Math.max(maxY, orig.y + dy + h);
  }
  if (!Number.isFinite(minX)) return { dx, dy, snappedX: false, snappedY: false, guides: [] };

  const selX = [minX, (minX + maxX) / 2, maxX];
  const selY = [minY, (minY + maxY) / 2, maxY];

  let bestDx = null;
  let bestDistX = threshold;
  let guideX = null;

  let bestDy = null;
  let bestDistY = threshold;
  let guideY = null;

  for (let i = 0; i < items.length; i += 1) {
    const it = items[i];
    if (!it || movingSet.has(it.id)) continue;
    if (it.type !== 'box' && it.type !== 'note' && it.type !== 'text' && it.type !== 'image') continue;
    if (getLayer && getLayer(it) !== activeLayer) continue;
    if (it.w == null || it.h == null) continue;

    const tx = [it.x, it.x + it.w / 2, it.x + it.w];
    for (let a = 0; a < 3; a += 1) {
      for (let b = 0; b < 3; b += 1) {
        const diff = tx[b] - selX[a];
        const ad = Math.abs(diff);
        if (ad < bestDistX) {
          bestDistX = ad;
          bestDx = diff;
          guideX = {
            axis: 'x',
            pos: tx[b],
            start: Math.min(minY, it.y) - 18,
            end: Math.max(maxY, it.y + it.h) + 18,
          };
        }
      }
    }

    const ty = [it.y, it.y + it.h / 2, it.y + it.h];
    for (let a = 0; a < 3; a += 1) {
      for (let b = 0; b < 3; b += 1) {
        const diff = ty[b] - selY[a];
        const ad = Math.abs(diff);
        if (ad < bestDistY) {
          bestDistY = ad;
          bestDy = diff;
          guideY = {
            axis: 'y',
            pos: ty[b],
            start: Math.min(minX, it.x) - 18,
            end: Math.max(maxX, it.x + it.w) + 18,
          };
        }
      }
    }
  }

  const guides = [];
  if (guideX) guides.push(guideX);
  if (guideY) guides.push(guideY);

  return {
    dx: bestDx !== null ? dx + bestDx : dx,
    dy: bestDy !== null ? dy + bestDy : dy,
    snappedX: bestDx !== null,
    snappedY: bestDy !== null,
    guides,
  };
}
