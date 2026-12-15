"use client";

import ReactECharts from "echarts-for-react";
import type { FlowLink } from "@/taxhacker/data/trio";
import { PALETTE } from "@/taxhacker/lib/palette";

const COLOR: Record<string, string> = {
  Revenue: PALETTE.ink,
  "Operating costs": PALETTE.neutral,
  "Corporate tax": PALETTE.warning,
  "Declared tax": PALETTE.warning,
  "Cash kept": PALETTE.success,
  "Declared cash": PALETTE.neutral,
  "Interest paid": PALETTE.warning,
  "Holding cost": PALETTE.warning,
  "Suspected fees": PALETTE.danger,
  "Suspected loss": PALETTE.danger,
  "Office cost": PALETTE.neutral,
  "Chiffre d'affaires": PALETTE.ink,
  Charges: PALETTE.neutral,
  "Impôt société": PALETTE.warning,
  "Impôt de fusion": PALETTE.warning,
  Intérêts: PALETTE.warning,
  "Impôt étranger": PALETTE.warning,
  "Coût de fusion": PALETTE.neutral,
  Trésorerie: PALETTE.success,
  Camille: PALETTE.ink,
  "Off the books": PALETTE.danger,
  "Social contributions": PALETTE.neutral,
  "Salary tax": PALETTE.warning,
  "Foreign tax": PALETTE.warning,
  Interest: PALETTE.warning,
  Repayment: PALETTE.neutral,
  Investment: PALETTE.neutral,
  "Merger cost": PALETTE.neutral,
  Cash: PALETTE.success,
  "Risk provision": PALETTE.warning,
  "Latent debt": PALETTE.danger,
  "Latent tax debt": PALETTE.danger,
  Cotisations: PALETTE.neutral,
  "Impôt salaire": PALETTE.warning,
  Holding: PALETTE.success,
  Remboursement: PALETTE.neutral,
  Investissement: PALETTE.neutral,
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
        label: { color: PALETTE.ink, fontSize: 13 },
        data: [...names].map((name) => ({ name, itemStyle: { color: COLOR[name] ?? PALETTE.neutral } })),
        links,
      },
    ],
  };
  return <ReactECharts option={option} notMerge style={{ height, width: "100%" }} />;
}
