import type { GraphEdge, GraphNode } from "@/taxhacker/data/engine";

export function StructureGraph({ nodes, edges }: { nodes: GraphNode[]; edges: GraphEdge[] }) {
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  return (
    <svg className="th-graph" viewBox="0 0 100 100" role="img" aria-label="Corporate structure">
      {edges.map((e) => {
        const a = byId[e.from];
        const b = byId[e.to];
        if (!a || !b) return null;
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        return (
          <g key={`${e.from}-${e.to}-${e.label}`}>
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
            <text x={mx} y={my - 1.6} textAnchor="middle" fontSize="2.4">
              {e.label}
            </text>
          </g>
        );
      })}
      {nodes.map((n) => (
        <g key={n.id} className={`th-gnode th-gnode-${n.tone}`}>
          <rect x={n.x - 14} y={n.y - 7} width="28" height="14" rx="2" />
          <text x={n.x} y={n.y - 0.4} textAnchor="middle" fontSize="3.1">
            {n.label}
          </text>
          <text x={n.x} y={n.y + 3.4} textAnchor="middle" className="sub" fontSize="2.2">
            {n.sub}
          </text>
        </g>
      ))}
    </svg>
  );
}
