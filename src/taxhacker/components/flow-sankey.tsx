"use client";

import ReactECharts from "echarts-for-react";
import type { FlowLink } from "@/taxhacker/data/trio";

const COLOR: Record<string, string> = {
  Revenue: "#d7dee8",
  "Operating costs": "#8a97ab",
  "Corporate tax": "#e8b86d",
  "Declared tax": "#e8b86d",
  "Cash kept": "#3ddc97",
  "Declared cash": "#8a97ab",
  "Interest paid": "#e8b86d",
  "Holding cost": "#e8b86d",
  "Suspected fees": "#e07a6a",
  "Suspected loss": "#e07a6a",
  "Office cost": "#8a97ab",
  "Chiffre d'affaires": "#d7dee8",
  Charges: "#8a97ab",
  "Impôt société": "#e8b86d",
  "Impôt de fusion": "#e8b86d",
  Intérêts: "#e8b86d",
  "Impôt étranger": "#e8b86d",
  "Coût de fusion": "#8a97ab",
  Trésorerie: "#3ddc97",
  Camille: "#d7dee8",
  Cotisations: "#8a97ab",
  "Impôt salaire": "#e8b86d",
  Holding: "#3ddc97",
  Remboursement: "#8a97ab",
  Investissement: "#8a97ab",
};

export function FlowSankey({ links, height = 320 }: { links: FlowLink[]; height?: number }) {
  const names = new Set<string>();
  for (const link of links) {
    names.add(link.source);
    names.add(link.target);
  }
  const option = {
    backgroundColor: "transparent",
    series: [
      {
        type: "sankey",
        emphasis: { focus: "adjacency" },
        nodeWidth: 16,
        nodeGap: 16,
        draggable: false,
        lineStyle: { color: "gradient", curveness: 0.5, opacity: 0.45 },
        label: { color: "#d7dee8", fontSize: 13 },
        data: [...names].map((name) => ({ name, itemStyle: { color: COLOR[name] ?? "#8a97ab" } })),
        links,
      },
    ],
  };
  return <ReactECharts option={option} style={{ height, width: "100%" }} />;
}
