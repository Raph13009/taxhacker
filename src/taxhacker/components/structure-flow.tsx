"use client";

import { Background, BackgroundVariant, ReactFlow, type Edge, type Node } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { EntityNode } from "@/taxhacker/components/entity-node";
import type { BoardEdge, BoardNode } from "@/taxhacker/data/lab-board";
import { PALETTE } from "@/taxhacker/lib/palette";

const nodeTypes = { entity: EntityNode };

export function StructureFlow({
  nodes,
  edges,
  height = 520,
  edgeStroke = PALETTE.muted,
  onSelect,
}: {
  nodes: BoardNode[];
  edges: BoardEdge[];
  height?: number;
  edgeStroke?: string;
  onSelect?: (id: string) => void;
}) {
  const flowNodes: Node[] = nodes.map((node) => ({
    id: node.id,
    type: "entity",
    position: node.position,
    data: node.data,
    draggable: false,
    width: 180,
    height: 108,
  }));
  const flowEdges: Edge[] = edges.map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    label: edge.label,
    sourceHandle: edge.sourceHandle,
    targetHandle: edge.targetHandle,
    type: "smoothstep",
    animated: true,
    style: { stroke: edgeStroke, strokeWidth: 1.6 },
    labelStyle: { fill: PALETTE.ink, fontSize: 12 },
    labelBgStyle: { fill: PALETTE.paper, fillOpacity: 0.9 },
  }));

  return (
    <div className="th-flow" style={{ width: "100%", height }}>
      <ReactFlow
        nodes={flowNodes}
        edges={flowEdges}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.12 }}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable
        onNodeClick={(_, node) => onSelect?.(node.id)}
        panOnScroll
        minZoom={0.25}
        maxZoom={1.3}
      >
        <Background variant={BackgroundVariant.Lines} gap={28} color={PALETTE.grid} />
      </ReactFlow>
    </div>
  );
}
