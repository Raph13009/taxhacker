"use client";

import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import type { EntityData } from "@/taxhacker/data/lab-board";

export function EntityNode({ data }: NodeProps<Node<EntityData>>) {
  return (
    <article className="th-entity" data-tone={data.tone}>
      <Handle id="in" type="target" position={Position.Top} />
      <Handle id="up" type="source" position={Position.Top} style={{ left: 28 }} />
      <p>{data.country}</p>
      <strong>{data.title}</strong>
      <span>{data.role}</span>
      <em>{data.regime}</em>
      <b>{data.effect}</b>
      <Handle id="out" type="source" position={Position.Bottom} />
      <Handle id="bin" type="target" position={Position.Bottom} style={{ left: "auto", right: 18 }} />
      <Handle id="side-in" type="target" position={Position.Left} />
      <Handle id="side-out" type="source" position={Position.Right} />
    </article>
  );
}
