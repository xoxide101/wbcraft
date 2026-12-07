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
    name: 'Network & Infra',
    shapes: [
      ['server', 'Server'],
      ['router', 'Router'],
      ['switch', 'Switch'],
      ['firewall', 'Firewall'],
      ['workstation', 'Workstation'],
      ['rack', 'Server Rack'],
      ['loadBalancer', 'Load Balancer'],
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
    ],
  },
  {
    id: 'basic',
    name: 'Org & Basic',
    shapes: [
      ['orgRole', 'Org Role'],
      ['triangle', 'Triangle'],
      ['diamondCard', 'Event / Gate'],
    ],
  },
];

export const ALL_SHAPES = Object.fromEntries(
  SHAPE_PACKS.flatMap((p) => p.shapes),
);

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
    default:
      return '';
  }
}
