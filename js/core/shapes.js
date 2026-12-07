// FlowCraft Core: Visio Shape Registry & Stencil Packs
// Preserves all 15 original WBCraft flowchart shapes identically and adds Network, UML, and Org packs.

export const SHAPE_PACKS = [
  {
    id: 'flowchart',
    name: 'Flowchart',
    shapes: [
      ['process', 'Process'],
      ['decision', 'Decision'],
      ['terminator', 'Start / end'],
      ['data', 'Data'],
      ['document', 'Document'],
      ['database', 'Database'],
      ['hexagon', 'Prepare'],
      ['circle', 'Circle'],
      ['cloud', 'Cloud'],
      ['manualInput', 'Manual input'],
      ['delay', 'Delay'],
      ['display', 'Display'],
      ['internalStorage', 'Internal storage'],
      ['offPage', 'Off-page link'],
      ['subprocess', 'Subprocess'],
      ['swimlane', 'Swimlane'],
    ],
  },
  {
    id: 'network',
    name: 'Network & Cloud',
    shapes: [
      ['server', 'Server'],
      ['router', 'Router'],
      ['switch', 'Switch'],
      ['firewall', 'Firewall'],
      ['workstation', 'Workstation'],
      ['rack', 'Server Rack'],
      ['loadBalancer', 'Load Balancer'],
      ['apiGateway', 'API Gateway'],
      ['queue', 'Msg Queue'],
      ['shield', 'Security'],
    ],
  },
  {
    id: 'uml',
    name: 'UML & Arch',
    shapes: [
      ['umlClass', 'Class'],
      ['component', 'Component'],
      ['actor', 'Actor'],
      ['pkg', 'Package'],
      ['noteFold', 'Folded Note'],
      ['pod', 'Container Pod'],
    ],
  },
  {
    id: 'basic',
    name: 'Org, Callouts & Basic',
    shapes: [
      ['orgRole', 'Org Role'],
      ['chevron', 'Chevron Step'],
      ['callout', 'Callout'],
      ['triangle', 'Triangle'],
      ['diamondCard', 'Event / Gate'],
      ['star', 'Star'],
      ['room', 'Floor Room'],
      ['door', 'Door Arc'],
    ],
  },
  {
    id: 'mindmap',
    name: 'Mind Map',
    shapes: [
      ['mindCentral', 'Central idea'],
      ['mindTopic', 'Topic'],
      ['mindBranch', 'Branch'],
      ['mindIdea', 'Idea'],
      ['mindThought', 'Thought'],
      ['mindNote', 'Side note'],
      ['mindBracket', 'Bracket'],
      ['mindRing', 'Ring'],
    ],
  },
  {
    id: 'flags',
    name: 'Post-it Flags',
    shapes: [
      ['flagRight', 'Flag →'],
      ['flagLeft', 'Flag ←'],
      ['flagBoth', 'Flag ↔'],
      ['flagNotch', 'Ribbon flag'],
      ['flagThought', 'Soft flag'],
    ],
  },
  {
    id: 'things',
    name: 'Things',
    shapes: [
      ['folder', 'Folder'],
      ['fileCard', 'File'],
      ['tag', 'Tag'],
      ['speech', 'Speech bubble'],
      ['thoughtBubble', 'Thought bubble'],
      ['thoughtBubbleRight', 'Thought bubble ↴'],
      ['window', 'Window'],
      ['frame', 'Frame'],
      ['cylinder', 'Cylinder'],
      ['blockArrow', 'Arrow'],
    ],
  },
];

export const ALL_SHAPES = Object.fromEntries(
  SHAPE_PACKS.flatMap((p) => p.shapes),
);

// The space inside a shape that words can actually use, in pixels, at any size.
// Symmetric shapes return even insets; slanted and cut shapes keep the text
// away from the narrow end. The label box is then centred in what is left.
export function shapeLabelInsets(shape, w, h) {
  const pad = (top, right, bottom, left) => ({
    top: Math.max(2, h * top),
    right: Math.max(2, w * right),
    bottom: Math.max(2, h * bottom),
    left: Math.max(2, w * left),
  });
  switch (shape) {
    case 'process': return pad(0.14, 0.09, 0.14, 0.09);
    case 'terminator': return pad(0.2, 0.11, 0.2, 0.11);
    case 'decision': return pad(0.28, 0.26, 0.28, 0.26);
    case 'data': return pad(0.16, 0.18, 0.16, 0.18);
    case 'document': return pad(0.1, 0.1, 0.24, 0.1);
    case 'database': return pad(0.24, 0.1, 0.16, 0.1);
    case 'hexagon': return pad(0.12, 0.17, 0.12, 0.17);
    case 'circle': {
      const side = Math.min(w, h) / Math.SQRT2;
      return { top: (h - side) / 2, right: (w - side) / 2, bottom: (h - side) / 2, left: (w - side) / 2 };
    }
    case 'cloud': return pad(0.2, 0.16, 0.24, 0.16);
    case 'manualInput': return pad(0.26, 0.12, 0.1, 0.12);
    case 'delay': return pad(0.14, 0.22, 0.14, 0.1);
    case 'display': return pad(0.14, 0.2, 0.14, 0.2);
    case 'internalStorage': return pad(0.22, 0.08, 0.22, 0.08);
    case 'offPage': return pad(0.1, 0.1, 0.32, 0.1);
    case 'subprocess': return pad(0.1, 0.17, 0.1, 0.17);
    case 'swimlane': return pad(0.3, 0.06, 0.06, 0.06);
    case 'cylinder': return pad(0.2, 0.14, 0.16, 0.14);
    case 'mindCentral': return pad(0.16, 0.1, 0.16, 0.1);
    case 'mindTopic': return pad(0.12, 0.1, 0.12, 0.1);
    case 'mindBranch': return pad(0.12, 0.1, 0.12, 0.1);
    case 'mindIdea': return pad(0.18, 0.18, 0.18, 0.18);
    case 'mindThought': return pad(0.22, 0.18, 0.26, 0.18);
    case 'mindBracket': return pad(0.12, 0.08, 0.12, 0.3);
    case 'mindRing': return pad(0.26, 0.26, 0.26, 0.26);
    case 'folder': return pad(0.32, 0.12, 0.1, 0.12);
    case 'fileCard': return pad(0.1, 0.12, 0.1, 0.12);
    case 'tag': return pad(0.12, 0.24, 0.12, 0.18);
    case 'speech': return pad(0.12, 0.12, 0.32, 0.12);
    // The bubbles trail below the cloud, so words sit in the cloud itself.
    case 'thoughtBubble':
    case 'thoughtBubbleRight': return pad(0.14, 0.1, 0.44, 0.1);
    case 'window': return pad(0.26, 0.1, 0.1, 0.1);
    case 'frame': return pad(0.16, 0.16, 0.16, 0.16);
    case 'triangle': return pad(0.48, 0.32, 0.1, 0.32);
    case 'star': return pad(0.3, 0.3, 0.3, 0.3);
    case 'chevron': return pad(0.18, 0.26, 0.18, 0.26);
    case 'callout': return pad(0.12, 0.12, 0.32, 0.12);
    case 'actor': return pad(0.38, 0.2, 0.06, 0.2);
    case 'diamondCard': return pad(0.12, 0.18, 0.12, 0.18);
    case 'blockArrow': return pad(0.16, 0.3, 0.16, 0.1);
    case 'flagRight': return pad(0.14, 0.26, 0.14, 0.08);
    case 'flagLeft': return pad(0.14, 0.08, 0.14, 0.26);
    case 'flagBoth': return pad(0.14, 0.24, 0.14, 0.24);
    case 'flagNotch': return pad(0.14, 0.24, 0.14, 0.08);
    case 'flagThought': return pad(0.14, 0.26, 0.14, 0.1);
    default: return pad(0.12, 0.1, 0.12, 0.1);
  }
}

// A scalloped cloud, traced as arcs around an ellipse and kept inside the box,
// so a thought bubble's outline and its words share the same bounds.
function bumpyCloud(cx, cy, rx, ry, bumps = 8, start = -Math.PI / 2) {
  const n = (v) => Math.round(v * 10) / 10;
  const pts = [];
  for (let i = 0; i < bumps; i += 1) {
    const a = start + (i / bumps) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  let d = `M ${n(pts[0][0])} ${n(pts[0][1])}`;
  for (let i = 1; i <= bumps; i += 1) {
    const a = pts[i % bumps];
    const b = pts[i - 1];
    const chord = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const r = n(chord * 0.62) || 1;
    d += ` A ${r} ${r} 0 0 1 ${n(a[0])} ${n(a[1])}`;
  }
  return `${d} Z`;
}

function dotCircle(cx, cy, r) {
  const n = (v) => Math.round(v * 10) / 10;
  return `M ${n(cx - r)} ${n(cy)} a ${n(r)} ${n(r)} 0 1 0 ${n(r * 2)} 0 a ${n(r)} ${n(r)} 0 1 0 ${n(-r * 2)} 0 Z`;
}

// The cloud with three bubbles trailing from its lower corner: a thought bubble
// is a cloud plus that tail, and the mirror image aims the tail the other way.
function thoughtBubblePath(w, h, right = false) {
  const bodyH = h * 0.66;
  const bodyW = w * 0.9;
  const bodyX = right ? w * 0.1 : 0;
  const body = bumpyCloud(bodyX + bodyW / 2, bodyH * 0.52, bodyW * 0.46, bodyH * 0.4);
  const dir = right ? 1 : -1;
  const tail = [
    [bodyW * 0.34, bodyH + h * 0.1, h * 0.075],
    [bodyW * 0.24, bodyH + h * 0.2, h * 0.052],
    [bodyW * 0.14, bodyH + h * 0.29, h * 0.032],
  ].map(([dx, y, r]) => dotCircle(bodyX + (dir < 0 ? dx : bodyW - dx), y, r));
  return `${body} ${tail.join(' ')}`;
}

export function visioFlowPath(shape, w, h) {
  const r = Math.min(h / 2, 36);
  switch (shape) {
    // Original 15 WBCraft flowchart shapes (unchanged geometry)
    case 'process':
      return `M ${r} 0 H ${w - r} Q ${w} 0 ${w} ${r} V ${h - r} Q ${w} ${h} ${w - r} ${h} H ${r} Q 0 ${h} 0 ${h - r} V ${r} Q 0 0 ${r} 0 Z`;
    case 'decision':
      return `M ${w / 2} 0 L ${w} ${h / 2} L ${w / 2} ${h} L 0 ${h / 2} Z`;
    case 'terminator':
      return `M ${w / 2} 0 H ${w - h / 2} A ${h / 2} ${h / 2} 0 0 1 ${w - h / 2} ${h} H ${w / 2} A ${h / 2} ${h / 2} 0 0 1 ${w / 2} 0 Z`;
    case 'data':
      return `M ${w * 0.18} 0 H ${w} L ${w * 0.82} ${h} H 0 Z`;
    case 'document':
      return `M 0 0 H ${w} V ${h * 0.78} C ${w * 0.7} ${h * 1.02} ${w * 0.46} ${h * 0.6} ${w * 0.22} ${h * 0.86} S ${w * 0.06} ${h * 0.95} 0 ${h * 0.8} Z`;
    case 'database':
      return `M 0 ${h * 0.14} A ${w / 2} ${h * 0.14} 0 0 1 ${w} ${h * 0.14} V ${h * 0.86} A ${w / 2} ${h * 0.14} 0 0 1 0 ${h * 0.86} Z`
        + ` M 0 ${h * 0.14} A ${w / 2} ${h * 0.14} 0 0 0 ${w} ${h * 0.14}`;
    case 'hexagon':
      return `M ${w * 0.24} 0 H ${w * 0.76} L ${w} ${h / 2} L ${w * 0.76} ${h} H ${w * 0.24} L 0 ${h / 2} Z`;
    case 'circle':
      return `M 0 ${h / 2} A ${w / 2} ${h / 2} 0 1 1 ${w} ${h / 2} A ${w / 2} ${h / 2} 0 1 1 0 ${h / 2} Z`;
    case 'cloud':
      return `M ${w * 0.24} ${h * 0.86} C ${w * 0.02} ${h * 0.8} ${w * 0.02} ${h * 0.48} ${w * 0.2} ${h * 0.44} C ${w * 0.18} ${h * 0.18} ${w * 0.44} ${h * 0.02} ${w * 0.58} ${h * 0.16} C ${w * 0.7} ${h * 0.02} ${w * 0.94} ${h * 0.12} ${w * 0.92} ${h * 0.34} C ${w * 1.06} ${h * 0.5} ${w * 0.98} ${h * 0.82} ${w * 0.78} ${h * 0.86} Z`;
    case 'manualInput':
      return `M 0 ${h * 0.18} L ${w} 0 V ${h} H 0 Z`;
    case 'delay':
      return `M 0 0 H ${w * 0.58} C ${w * 1.02} ${h * 0.12} ${w * 1.02} ${h * 0.88} ${w * 0.58} ${h} H 0 Z`;
    case 'display':
      return `M ${w * 0.16} 0 H ${w * 0.82} L ${w} ${h / 2} L ${w * 0.82} ${h} H ${w * 0.16} L 0 ${h / 2} Z`;
    case 'internalStorage':
      return `M 0 0 H ${w} V ${h} H 0 Z M 0 ${h * 0.2} H ${w} M 0 ${h * 0.8} H ${w}`;
    case 'offPage':
      return `M 0 0 H ${w} V ${h * 0.7} L ${w / 2} ${h} L 0 ${h * 0.7} Z`;
    case 'subprocess':
      return `M 0 0 H ${w} V ${h} H 0 Z M ${w * 0.12} 0 V ${h} M ${w * 0.88} 0 V ${h}`;

    // New Visio shapes
    case 'swimlane':
      return `M 0 0 H ${w} V ${h} H 0 Z M 0 ${Math.min(34, h * 0.22)} H ${w}`;
    case 'server':
      return `M 4 0 H ${w - 4} Q ${w} 0 ${w} 4 V ${h - 4} Q ${w} ${h} ${w - 4} ${h} H 4 Q 0 ${h} 0 ${h - 4} V 4 Q 0 0 4 0 Z`
        + ` M 0 ${h * 0.33} H ${w} M 0 ${h * 0.66} H ${w}`
        + ` M ${w * 0.12} ${h * 0.17} H ${w * 0.28} M ${w * 0.12} ${h * 0.5} H ${w * 0.28} M ${w * 0.12} ${h * 0.83} H ${w * 0.28}`;
    case 'router':
      return `M 0 ${h / 2} A ${w / 2} ${h / 2} 0 1 1 ${w} ${h / 2} A ${w / 2} ${h / 2} 0 1 1 0 ${h / 2} Z`
        + ` M ${w * 0.22} ${h * 0.5} H ${w * 0.78} M ${w * 0.5} ${h * 0.22} V ${h * 0.78}`;
    case 'switch':
      return `M 4 0 H ${w - 4} Q ${w} 0 ${w} 4 V ${h - 4} Q ${w} ${h} ${w - 4} ${h} H 4 Q 0 ${h} 0 ${h - 4} V 4 Q 0 0 4 0 Z`
        + ` M ${w * 0.16} ${h * 0.35} H ${w * 0.84} M ${w * 0.74} ${h * 0.24} L ${w * 0.84} ${h * 0.35} L ${w * 0.74} ${h * 0.46}`
        + ` M ${w * 0.84} ${h * 0.65} H ${w * 0.16} M ${w * 0.26} ${h * 0.54} L ${w * 0.16} ${h * 0.65} L ${w * 0.26} ${h * 0.76}`;
    case 'firewall':
      return `M 0 0 H ${w} V ${h} H 0 Z`
        + ` M 0 ${h * 0.33} H ${w} M 0 ${h * 0.66} H ${w}`
        + ` M ${w * 0.33} 0 V ${h * 0.33} M ${w * 0.66} 0 V ${h * 0.33}`
        + ` M ${w * 0.5} ${h * 0.33} V ${h * 0.66}`
        + ` M ${w * 0.33} ${h * 0.66} V ${h} M ${w * 0.66} ${h * 0.66} V ${h}`;
    case 'workstation':
      return `M ${w * 0.08} 0 H ${w * 0.92} V ${h * 0.72} H ${w * 0.08} Z`
        + ` M ${w * 0.42} ${h * 0.72} V ${h * 0.88} M ${w * 0.58} ${h * 0.72} V ${h * 0.88}`
        + ` M ${w * 0.26} ${h * 0.88} H ${w * 0.74} V ${h} H ${w * 0.26} Z`;
    case 'rack':
      return `M ${w * 0.14} 0 H ${w * 0.86} V ${h} H ${w * 0.14} Z`
        + ` M ${w * 0.14} ${h * 0.2} H ${w * 0.86} M ${w * 0.14} ${h * 0.4} H ${w * 0.86}`
        + ` M ${w * 0.14} ${h * 0.6} H ${w * 0.86} M ${w * 0.14} ${h * 0.8} H ${w * 0.86}`;
    case 'loadBalancer':
      return `M ${w * 0.5} 0 L ${w} ${h * 0.28} V ${h * 0.72} L ${w * 0.5} ${h} L 0 ${h * 0.72} V ${h * 0.28} Z`
        + ` M ${w * 0.24} ${h * 0.5} H ${w * 0.76} M ${w * 0.5} ${h * 0.26} L ${w * 0.76} ${h * 0.5} L ${w * 0.5} ${h * 0.74}`;
    case 'umlClass':
      return `M 0 0 H ${w} V ${h} H 0 Z M 0 ${h * 0.28} H ${w} M 0 ${h * 0.64} H ${w}`;
    case 'component':
      return `M ${w * 0.12} 0 H ${w} V ${h} H ${w * 0.12} V ${h * 0.78} H 0 V ${h * 0.62} H ${w * 0.12} V ${h * 0.38} H 0 V ${h * 0.22} H ${w * 0.12} Z`;
    case 'actor': {
      const cx = w / 2;
      const hr = Math.min(w, h) * 0.16;
      return `M ${cx - hr} ${hr + 2} A ${hr} ${hr} 0 1 1 ${cx + hr} ${hr + 2} A ${hr} ${hr} 0 1 1 ${cx - hr} ${hr + 2} Z`
        + ` M ${cx} ${hr * 2 + 2} V ${h * 0.65}`
        + ` M ${cx - w * 0.28} ${h * 0.44} H ${cx + w * 0.28}`
        + ` M ${cx} ${h * 0.65} L ${cx - w * 0.24} ${h} M ${cx} ${h * 0.65} L ${cx + w * 0.24} ${h}`;
    }
    case 'pkg':
      return `M 0 0 H ${w * 0.42} L ${w * 0.48} ${h * 0.2} H ${w} V ${h} H 0 Z M 0 ${h * 0.2} H ${w * 0.48}`;
    case 'noteFold': {
      const f = Math.min(w, h) * 0.22;
      return `M 0 0 H ${w - f} L ${w} ${f} V ${h} H 0 Z M ${w - f} 0 V ${f} H ${w}`;
    }
    case 'orgRole':
      return `M 6 0 H ${w - 6} Q ${w} 0 ${w} 6 V ${h - 6} Q ${w} ${h} ${w - 6} ${h} H 6 Q 0 ${h} 0 ${h - 6} V 6 Q 0 0 6 0 Z M 0 ${h * 0.3} H ${w}`;
    case 'triangle':
      return `M ${w / 2} 0 L ${w} ${h} H 0 Z`;
    case 'diamondCard':
      return `M ${w * 0.12} 0 H ${w * 0.88} L ${w} ${h * 0.5} L ${w * 0.88} ${h} H ${w * 0.12} L 0 ${h * 0.5} Z`;
    case 'chevron':
      return `M 0 0 H ${w * 0.82} L ${w} ${h * 0.5} L ${w * 0.82} ${h} H 0 L ${w * 0.18} ${h * 0.5} Z`;
    case 'callout':
      return `M 6 0 H ${w - 6} Q ${w} 0 ${w} 6 V ${h * 0.72} Q ${w} ${h * 0.78} ${w - 6} ${h * 0.78} H ${w * 0.34} L ${w * 0.16} ${h} V ${h * 0.78} H 6 Q 0 ${h * 0.78} 0 ${h * 0.72} V 6 Q 0 0 6 0 Z`;
    case 'star': {
      const cx = w / 2, cy = h / 2, rx = w * 0.48, ry = h * 0.48, ix = rx * 0.42, iy = ry * 0.42;
      const pts = [];
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rX = i % 2 === 0 ? rx : ix;
        const rY = i % 2 === 0 ? ry : iy;
        pts.push(`${i ? 'L' : 'M'} ${(cx + Math.cos(a) * rX).toFixed(1)} ${(cy + Math.sin(a) * rY).toFixed(1)}`);
      }
      return pts.join(' ') + ' Z';
    }
    case 'apiGateway':
      return `M ${w * 0.22} 0 H ${w * 0.78} L ${w} ${h * 0.5} L ${w * 0.78} ${h} H ${w * 0.22} L 0 ${h * 0.5} Z`
        + ` M ${w * 0.3} ${h * 0.35} H ${w * 0.7} M ${w * 0.3} ${h * 0.65} H ${w * 0.7}`;
    case 'queue':
      return `M ${w * 0.14} 0 H ${w * 0.86} A ${w * 0.14} ${h / 2} 0 0 1 ${w * 0.86} ${h} H ${w * 0.14} A ${w * 0.14} ${h / 2} 0 0 1 ${w * 0.14} 0 Z`
        + ` M ${w * 0.86} 0 A ${w * 0.14} ${h / 2} 0 0 0 ${w * 0.86} ${h}`
        + ` M ${w * 0.36} 0 V ${h} M ${w * 0.58} 0 V ${h}`;
    case 'shield':
      return `M ${w * 0.5} 0 L ${w} ${h * 0.18} V ${h * 0.52} C ${w} ${h * 0.78} ${w * 0.74} ${h * 0.94} ${w * 0.5} ${h} C ${w * 0.26} ${h * 0.94} 0 ${h * 0.78} 0 ${h * 0.52} V ${h * 0.18} Z`;
    case 'pod':
      return `M 6 0 H ${w - 6} Q ${w} 0 ${w} 6 V ${h - 6} Q ${w} ${h} ${w - 6} ${h} H 6 Q 0 ${h} 0 ${h - 6} V 6 Q 0 0 6 0 Z`
        + ` M ${w * 0.12} ${h * 0.22} H ${w * 0.88} V ${h * 0.78} H ${w * 0.12} Z`;
    case 'room':
      return `M 0 0 H ${w} V ${h} H 0 Z M 4 4 H ${w - 4} V ${h - 4} H 4 Z`;
    case 'door':
      return `M 0 ${h} V 0 A ${w} ${h} 0 0 1 ${w} ${h} H 0 Z`;

    // Mind map objects
    case 'mindCentral': {
      const rr = h / 2;
      return `M ${rr} 0 H ${w - rr} A ${rr} ${rr} 0 0 1 ${w - rr} ${h} H ${rr} A ${rr} ${rr} 0 0 1 ${rr} 0 Z`;
    }
    case 'mindTopic': {
      const rr = Math.min(h * 0.3, 22);
      return `M ${rr} 0 H ${w - rr} Q ${w} 0 ${w} ${rr} V ${h - rr} Q ${w} ${h} ${w - rr} ${h} H ${rr} Q 0 ${h} 0 ${h - rr} V ${rr} Q 0 0 ${rr} 0 Z`;
    }
    case 'mindBranch': {
      const rr = Math.min(h * 0.2, 12);
      return `M ${rr} 0 H ${w - rr} Q ${w} 0 ${w} ${rr} V ${h - rr} Q ${w} ${h} ${w - rr} ${h} H ${rr} Q 0 ${h} 0 ${h - rr} V ${rr} Q 0 0 ${rr} 0 Z`;
    }
    case 'mindIdea':
      return `M 0 ${h / 2} A ${w / 2} ${h / 2} 0 1 1 ${w} ${h / 2} A ${w / 2} ${h / 2} 0 1 1 0 ${h / 2} Z`;
    case 'mindThought':
      return `M ${w * 0.24} ${h * 0.86} C ${w * 0.02} ${h * 0.8} ${w * 0.02} ${h * 0.48} ${w * 0.2} ${h * 0.44} C ${w * 0.18} ${h * 0.18} ${w * 0.44} ${h * 0.02} ${w * 0.58} ${h * 0.16} C ${w * 0.7} ${h * 0.02} ${w * 0.94} ${h * 0.12} ${w * 0.92} ${h * 0.34} C ${w * 1.06} ${h * 0.5} ${w * 0.98} ${h * 0.82} ${w * 0.78} ${h * 0.86} Z`;
    case 'mindNote': {
      const f = Math.min(w, h) * 0.2;
      return `M 0 0 H ${w - f} L ${w} ${f} V ${h} H 0 Z M ${w - f} 0 V ${f} H ${w}`;
    }
    case 'mindBracket':
      return `M ${w} 0 H ${w * 0.34} Q 0 0 0 ${h * 0.5} Q 0 ${h} ${w * 0.34} ${h} H ${w} Z`;
    case 'mindRing':
      return `M 0 ${h / 2} A ${w / 2} ${h / 2} 0 1 1 ${w} ${h / 2} A ${w / 2} ${h / 2} 0 1 1 0 ${h / 2} Z`
        + ` M ${w * 0.24} ${h / 2} A ${w * 0.26} ${h * 0.26} 0 1 0 ${w * 0.76} ${h / 2} A ${w * 0.26} ${h * 0.26} 0 1 0 ${w * 0.24} ${h / 2} Z`;

    // Things
    case 'folder':
      return `M 0 ${h * 0.16} H ${w * 0.4} L ${w * 0.48} ${h * 0.28} H ${w} V ${h} H 0 Z M 0 ${h * 0.28} H ${w * 0.48}`;
    case 'fileCard': {
      const f = Math.min(w, h) * 0.26;
      return `M 0 0 H ${w - f} L ${w} ${f} V ${h} H 0 Z M ${w - f} 0 V ${f} H ${w}`;
    }
    case 'tag':
      return `M 0 0 H ${w * 0.62} L ${w} ${h / 2} L ${w * 0.62} ${h} H 0 Z`
        + ` M ${w * 0.16} ${h / 2} m -3.5 0 a 3.5 3.5 0 1 0 7 0 a 3.5 3.5 0 1 0 -7 0`;
    case 'speech':
      return `M 6 0 H ${w - 6} Q ${w} 0 ${w} 6 V ${h * 0.66} Q ${w} ${h * 0.72} ${w - 6} ${h * 0.72} H ${w * 0.62} L ${w * 0.44} ${h} V ${h * 0.72} H 6 Q 0 ${h * 0.72} 0 ${h * 0.66} V 6 Q 0 0 6 0 Z`;
    case 'thoughtBubble':
      return thoughtBubblePath(w, h, false);
    case 'thoughtBubbleRight':
      return thoughtBubblePath(w, h, true);
    case 'window':
      return `M 0 0 H ${w} V ${h} H 0 Z M 0 ${h * 0.2} H ${w} M ${w * 0.3} 0 V ${h * 0.2}`;
    case 'frame':
      return `M 0 0 H ${w} V ${h} H 0 Z M ${w * 0.1} ${h * 0.1} V ${h * 0.9} H ${w * 0.9} V ${h * 0.1} Z`;
    case 'cylinder':
      return `M 0 ${h * 0.12} A ${w / 2} ${h * 0.12} 0 0 1 ${w} ${h * 0.12} V ${h * 0.88} A ${w / 2} ${h * 0.12} 0 0 1 0 ${h * 0.88} Z`;
    case 'blockArrow':
      return `M 0 ${h * 0.28} H ${w * 0.62} V 0 L ${w} ${h * 0.5} L ${w * 0.62} ${h} V ${h * 0.72} H 0 Z`;

    // Post-it flags: the pointed end is the direction, and every one of these
    // is an ordinary shape, so connectors attach to it like anything else.
    case 'flagRight':
      return `M 4 0 H ${w * 0.78} L ${w} ${h * 0.5} L ${w * 0.78} ${h} H 4 Q 0 ${h} 0 ${h - 4} V 4 Q 0 0 4 0 Z`
        + ` M ${w * 0.09} 0 V ${h}`;
    case 'flagLeft':
      return `M ${w * 0.22} 0 H ${w - 4} Q ${w} 0 ${w} 4 V ${h - 4} Q ${w} ${h} ${w - 4} ${h} H ${w * 0.22} L 0 ${h * 0.5} Z`
        + ` M ${w * 0.91} 0 V ${h}`;
    case 'flagBoth':
      return `M ${w * 0.2} 0 H ${w * 0.8} L ${w} ${h * 0.5} L ${w * 0.8} ${h} H ${w * 0.2} L 0 ${h * 0.5} Z`;
    case 'flagNotch':
      return `M 4 0 H ${w} L ${w * 0.8} ${h * 0.5} L ${w} ${h} H 4 Q 0 ${h} 0 ${h - 4} V 4 Q 0 0 4 0 Z`
        + ` M ${w * 0.1} 0 V ${h}`;
    case 'flagThought': {
      const rr = Math.min(h * 0.28, 30);
      return `M ${rr} 0 H ${w * 0.78} L ${w} ${h * 0.5} L ${w * 0.78} ${h} H ${rr}`
        + ` Q 0 ${h} 0 ${h - rr} V ${rr} Q 0 0 ${rr} 0 Z`;
    }
    default:
      return '';
  }
}
