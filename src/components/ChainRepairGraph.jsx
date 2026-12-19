import React from 'react';

/**
 * Anonymized Directed Graph SVG for Organizer Dashboard.
 * Displays opaque node IDs (N1, N2, ...) ONLY — never leaks participant names.
 * Highlights dropped nodes in cranberry and locally repaired edges in pine-green.
 */
export default function ChainRepairGraph({ graph, title = 'Anonymized Secret Santa Ring' }) {
  if (!graph || !graph.nodes?.length) {
    return (
      <div className="graph-wrap" style={{ textAlign: 'center', padding: '28px 16px' }}>
        <p className="muted text-sm">
          Run the Secret Draw to visualize the anonymized encrypted ring (zero names shown).
        </p>
      </div>
    );
  }

  const width = 420;
  const height = 250;
  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.min(width, height) * 0.35;

  const positions = {};
  const count = graph.nodes.length;
  graph.nodes.forEach((node, i) => {
    const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
    positions[node.nodeId] = {
      x: cx + radius * Math.cos(angle),
      y: cy + radius * Math.sin(angle),
    };
  });

  return (
    <div className="graph-wrap">
      <div className="row-between" style={{ marginBottom: 6 }}>
        <span className="text-xs" style={{ fontWeight: 700, color: 'var(--pine)' }}>
          {title}
        </span>
        <div className="row" style={{ gap: 10 }}>
          <span className="text-xs subtle">● Active</span>
          <span className="text-xs" style={{ color: 'var(--cranberry-text)' }}>● Dropped</span>
          <span className="text-xs" style={{ color: 'var(--pine-text)' }}>⇢ Repaired</span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: '100%', height: 'auto', maxHeight: 245, display: 'block' }}
        role="img"
        aria-label="Anonymized Secret Santa assignment graph showing opaque node IDs only"
      >
        <defs>
          <marker id="arrowPine" markerWidth="8" markerHeight="8" refX="7" refY="3.5" orient="auto">
            <polygon points="0 0, 8 3.5, 0 7" fill="#143b32" />
          </marker>
          <marker id="arrowRepair" markerWidth="9" markerHeight="9" refX="7.5" refY="4" orient="auto">
            <polygon points="0 0, 9 4, 0 8" fill="#1f8a5f" />
          </marker>
        </defs>

        {graph.edges.map((edge, idx) => {
          const from = positions[edge.from];
          const to = positions[edge.to];
          if (!from || !to) return null;

          const dx = to.x - from.x;
          const dy = to.y - from.y;
          const dist = Math.hypot(dx, dy) || 1;
          const nodeR = 23;
          const x1 = from.x + (dx / dist) * nodeR;
          const y1 = from.y + (dy / dist) * nodeR;
          const x2 = to.x - (dx / dist) * (nodeR + 5);
          const y2 = to.y - (dy / dist) * (nodeR + 5);

          return (
            <line
              key={`${edge.from}-${edge.to}-${idx}`}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={edge.repaired ? '#1f8a5f' : '#143b32'}
              strokeWidth={edge.repaired ? 3.2 : 2}
              strokeOpacity={edge.repaired ? 1 : 0.45}
              markerEnd={edge.repaired ? 'url(#arrowRepair)' : 'url(#arrowPine)'}
              className={edge.repaired ? 'edge-repaired' : ''}
            />
          );
        })}

        {graph.nodes.map((node) => {
          const p = positions[node.nodeId];
          return (
            <g key={node.nodeId} transform={`translate(${p.x}, ${p.y})`}>
              <circle
                r={21}
                fill={node.dropped ? '#fcecee' : '#ffffff'}
                stroke={node.dropped ? '#b6323c' : '#143b32'}
                strokeWidth={node.dropped ? 2.5 : 2}
                strokeDasharray={node.dropped ? '4 3' : 'none'}
              />
              <text
                textAnchor="middle"
                dy="5"
                fontSize="12"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
                fill={node.dropped ? '#95212a' : '#143b32'}
              >
                {node.nodeId}
              </text>
              {node.dropped && (
                <text
                  textAnchor="middle"
                  dy="35"
                  fontSize="9.5"
                  fontWeight="700"
                  fill="#95212a"
                >
                  left
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
