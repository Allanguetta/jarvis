'use client';

import { useMemo } from 'react';
import type { KnowledgeGraphBlock as KGBlockType, KGNodeType, KGLayout } from '@jarvis/shared';

const NODE_W = 160;
const NODE_H = 58;
const PAD = 50;

// Dark theme only — app is always dark
const nodeStyles: Record<KGNodeType, { bg: string; border: string; text: string; dot: string }> = {
  concept:   { bg: '#1E1B4B', border: '#4338CA', text: '#C7D2FE', dot: '#818CF8' },
  process:   { bg: '#0F2D2A', border: '#0D9488', text: '#5EEAD4', dot: '#2DD4BF' },
  example:   { bg: '#2E1065', border: '#7C3AED', text: '#C4B5FD', dot: '#A78BFA' },
  input:     { bg: '#052E16', border: '#059669', text: '#6EE7B7', dot: '#34D399' },
  output:    { bg: '#431407', border: '#C2410C', text: '#FDBA74', dot: '#F97316' },
  component: { bg: '#172554', border: '#2563EB', text: '#93C5FD', dot: '#60A5FA' },
  category:  { bg: '#3B0764', border: '#9333EA', text: '#D8B4FE', dot: '#C084FC' },
};

interface LayoutNode {
  id: string;
  x: number;
  y: number;
  label: string;
  type: KGNodeType;
  description?: string;
}

function layoutNodes(
  nodes: KGBlockType['nodes'],
  edges: KGBlockType['edges'],
  layout: KGLayout,
): { positioned: LayoutNode[]; svgW: number; svgH: number } {
  const n = nodes.length;
  if (n === 0) return { positioned: [], svgW: 0, svgH: 0 };

  const positioned: LayoutNode[] = [];

  if (layout === 'hierarchy') {
    const children = new Map<string, string[]>();
    const hasParent = new Set<string>();
    for (const e of edges) {
      if (!children.has(e.source)) children.set(e.source, []);
      children.get(e.source)!.push(e.target);
      hasParent.add(e.target);
    }
    const roots = nodes.filter((nd) => !hasParent.has(nd.id));
    if (roots.length === 0) roots.push(nodes[0]);

    const levels: string[][] = [];
    const visited = new Set<string>();
    let current = roots.map((r) => r.id);
    while (current.length > 0) {
      levels.push(current);
      current.forEach((id) => visited.add(id));
      const next: string[] = [];
      for (const id of current) {
        for (const child of children.get(id) || []) {
          if (!visited.has(child)) next.push(child);
        }
      }
      current = [...new Set(next)];
    }
    for (const nd of nodes) {
      if (!visited.has(nd.id)) { levels.push([nd.id]); visited.add(nd.id); }
    }

    const gapX = 190;
    const gapY = 100;
    let maxW = 0;
    for (const row of levels) maxW = Math.max(maxW, row.length * gapX);
    for (let li = 0; li < levels.length; li++) {
      const row = levels[li];
      const rowW = row.length * gapX;
      const startX = (maxW - rowW) / 2;
      for (let ri = 0; ri < row.length; ri++) {
        const nd = nodes.find((x) => x.id === row[ri])!;
        positioned.push({ id: nd.id, label: nd.label, type: (nd.type as KGNodeType) || 'concept', description: nd.description, x: startX + ri * gapX, y: li * gapY });
      }
    }
    return { positioned, svgW: maxW + NODE_W + PAD * 2, svgH: levels.length * gapY + NODE_H + PAD * 2 };

  } else if (layout === 'flow') {
    const cols = Math.min(n, 3);
    const rows = Math.ceil(n / cols);
    const gapX = 200, gapY = 100;
    for (let i = 0; i < n; i++) {
      const nd = nodes[i];
      positioned.push({ id: nd.id, label: nd.label, type: (nd.type as KGNodeType) || 'process', description: nd.description, x: (i % cols) * gapX, y: Math.floor(i / cols) * gapY });
    }
    return { positioned, svgW: cols * gapX + NODE_W + PAD * 2, svgH: rows * gapY + NODE_H + PAD * 2 };

  } else if (layout === 'radial') {
    const center = nodes[0];
    const rest = nodes.slice(1);
    const radius = Math.max(140, rest.length * 32);
    positioned.push({ id: center.id, label: center.label, type: (center.type as KGNodeType) || 'concept', description: center.description, x: radius, y: radius });
    for (let i = 0; i < rest.length; i++) {
      const angle = (2 * Math.PI * i) / rest.length - Math.PI / 2;
      positioned.push({ id: rest[i].id, label: rest[i].label, type: (rest[i].type as KGNodeType) || 'concept', description: rest[i].description, x: radius + Math.cos(angle) * radius, y: radius + Math.sin(angle) * radius });
    }
    const size = radius * 2 + NODE_W;
    return { positioned, svgW: size + PAD * 2, svgH: size + PAD * 2 };

  } else {
    // cluster
    const cols = Math.ceil(Math.sqrt(n));
    const gapX = 190, gapY = 100;
    for (let i = 0; i < n; i++) {
      const nd = nodes[i];
      positioned.push({ id: nd.id, label: nd.label, type: (nd.type as KGNodeType) || 'category', description: nd.description, x: (i % cols) * gapX, y: Math.floor(i / cols) * gapY });
    }
    const rows = Math.ceil(n / cols);
    return { positioned, svgW: cols * gapX + NODE_W + PAD * 2, svgH: rows * gapY + NODE_H + PAD * 2 };
  }
}

function wrapLabel(text: string, maxChars = 18): [string, string?] {
  if (text.length <= maxChars) return [text];
  const mid = text.lastIndexOf(' ', maxChars);
  if (mid <= 0) return [text.slice(0, maxChars) + '…'];
  return [text.slice(0, mid), text.slice(mid + 1, mid + 1 + maxChars)];
}

export default function KnowledgeGraphBlockView({ block }: { block: KGBlockType }) {
  const { positioned, svgW, svgH } = useMemo(
    () => layoutNodes(block.nodes, block.edges, block.layout || 'hierarchy'),
    [block.nodes, block.edges, block.layout],
  );

  if (positioned.length === 0) return null;

  const usedTypes = [...new Set(positioned.map((n) => n.type))];

  return (
    <div className="rounded-xl bg-sf-surface border border-sf-border overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-sf-border">
        <div className="flex items-center gap-2">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-sf-accent">
            <circle cx="12" cy="5" r="2" /><circle cx="5" cy="19" r="2" /><circle cx="19" cy="19" r="2" />
            <path d="M12 7v4M8.5 17.5l-2-7M15.5 17.5l2-7" />
          </svg>
          <span className="text-[11px] font-semibold text-sf-accent uppercase tracking-wider">{block.title}</span>
        </div>
        {/* Legend */}
        <div className="flex items-center gap-3">
          {usedTypes.map((type) => (
            <div key={type} className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: nodeStyles[type]?.dot || '#818CF8' }} />
              <span className="text-[9px] text-sf-muted uppercase tracking-wider">{type}</span>
            </div>
          ))}
        </div>
      </div>

      {/* SVG — auto-scales to container width */}
      <div className="px-2 py-4 overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          width="100%"
          style={{ minWidth: Math.min(svgW, 320), maxHeight: 420 }}
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            {/* Arrow markers per color */}
            {usedTypes.map((type) => (
              <marker
                key={type}
                id={`arrow-${type}`}
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="5"
                markerHeight="5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 9 5 L 0 9 z" fill={nodeStyles[type]?.border || '#4338CA'} opacity="0.7" />
              </marker>
            ))}
            <marker id="arrow-default" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#4B5563" />
            </marker>
          </defs>

          {/* Edges — curved bezier */}
          {block.edges.map((edge, i) => {
            const src = positioned.find((n) => n.id === edge.source);
            const tgt = positioned.find((n) => n.id === edge.target);
            if (!src || !tgt) return null;

            const sx = src.x + PAD + NODE_W / 2;
            const sy = src.y + PAD + NODE_H / 2;
            const tx = tgt.x + PAD + NODE_W / 2;
            const ty = tgt.y + PAD + NODE_H / 2;

            // Offset endpoints to node border
            const dx = tx - sx, dy = ty - sy;
            const dist = Math.sqrt(dx * dx + dy * dy) || 1;
            const ex = sx + (dx / dist) * (NODE_W / 2 + 4);
            const ey = sy + (dy / dist) * (NODE_H / 2 + 4);
            const ex2 = tx - (dx / dist) * (NODE_W / 2 + 8);
            const ey2 = ty - (dy / dist) * (NODE_H / 2 + 8);

            // Cubic bezier control points (gentle curve)
            const cpOffset = Math.min(dist * 0.35, 60);
            const perpX = -dy / dist * cpOffset;
            const perpY = dx / dist * cpOffset;
            const cp1x = ex + dx / dist * dist * 0.3 + perpX;
            const cp1y = ey + dy / dist * dist * 0.3 + perpY;
            const cp2x = ex2 - dx / dist * dist * 0.3 + perpX;
            const cp2y = ey2 - dy / dist * dist * 0.3 + perpY;

            const mx = (ex + ex2) / 2 + perpX * 0.6;
            const my = (ey + ey2) / 2 + perpY * 0.6 - 6;

            const srcStyle = nodeStyles[(src.type as KGNodeType)] || nodeStyles.concept;
            const markerId = `arrow-${src.type}`;

            return (
              <g key={i}>
                <path
                  d={`M ${ex} ${ey} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${ex2} ${ey2}`}
                  fill="none"
                  stroke={srcStyle.border}
                  strokeWidth="1.5"
                  strokeOpacity="0.5"
                  markerEnd={`url(#${markerId})`}
                />
                {edge.label && (
                  <text x={mx} y={my} textAnchor="middle" fontSize="9" fill="#6B7280" fontFamily="'DM Mono', monospace" letterSpacing="0.03em">
                    {edge.label}
                  </text>
                )}
              </g>
            );
          })}

          {/* Nodes */}
          {positioned.map((node) => {
            const style = nodeStyles[node.type] || nodeStyles.concept;
            const nx = node.x + PAD;
            const ny = node.y + PAD;
            const [line1, line2] = wrapLabel(node.label);
            const hasDesc = !!node.description;
            const labelY = hasDesc
              ? ny + (line2 ? 14 : 18)
              : ny + NODE_H / 2 + (line2 ? -5 : 5);

            return (
              <g key={node.id}>
                {/* Shadow */}
                <rect x={nx + 2} y={ny + 3} width={NODE_W} height={NODE_H} rx="12" fill={style.border} opacity="0.15" />
                {/* Background */}
                <rect x={nx} y={ny} width={NODE_W} height={NODE_H} rx="12" fill={style.bg} stroke={style.border} strokeWidth="1.5" />
                {/* Color dot */}
                <circle cx={nx + 14} cy={ny + NODE_H / 2} r="4.5" fill={style.dot} opacity="0.9" />
                {/* Label line 1 */}
                <text x={nx + 26} y={labelY} fontSize="12" fontWeight="600" fill={style.text} fontFamily="'Space Grotesk', sans-serif">
                  {line1}
                </text>
                {/* Label line 2 (if wrapped) */}
                {line2 && (
                  <text x={nx + 26} y={labelY + 14} fontSize="12" fontWeight="600" fill={style.text} fontFamily="'Space Grotesk', sans-serif">
                    {line2}
                  </text>
                )}
                {/* Description */}
                {hasDesc && node.description && (
                  <text
                    x={nx + 26}
                    y={ny + NODE_H - 10}
                    fontSize="9"
                    fill={style.text}
                    opacity="0.55"
                    fontFamily="'Space Grotesk', sans-serif"
                  >
                    {node.description.length > 24 ? node.description.slice(0, 23) + '…' : node.description}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
