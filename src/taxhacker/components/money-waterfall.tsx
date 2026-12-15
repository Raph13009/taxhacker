"use client";

import ReactECharts from "echarts-for-react";
import { flowBooks } from "@/taxhacker/data/lab-board";
import { PALETTE } from "@/taxhacker/lib/palette";

export function MoneyWaterfall({ tax, setup }: { tax: number; setup: number }) {
  const kept = flowBooks.profit - tax - setup;
  const steps = [
    { name: "Revenue", value: flowBooks.revenue, total: true },
    { name: "Operating costs", value: -flowBooks.costs, total: false },
    { name: "Tax", value: -tax, total: false },
    { name: "Setup", value: -setup, total: false },
    { name: "Cash kept", value: kept, total: true },
  ];

  let cursor = 0;
  const helper: number[] = [];
  const up: number[] = [];
  const down: number[] = [];
  for (const step of steps) {
    if (step.total && step.name === "Cash kept") {
      helper.push(0);
      up.push(step.value);
      down.push(0);
      continue;
    }
    if (step.total) {
      helper.push(0);
      up.push(step.value);
      down.push(0);
      cursor = step.value;
      continue;
    }
    if (step.value < 0) {
      cursor += step.value;
      helper.push(cursor);
      up.push(0);
      down.push(-step.value);
    }
  }

  const option = {
    backgroundColor: "transparent",
    grid: { left: 48, right: 12, top: 24, bottom: 28 },
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      valueFormatter: (value: number) =>
        new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(value),
    },
    xAxis: {
      type: "category",
      data: steps.map((step) => step.name),
      axisLabel: { color: PALETTE.ink, fontSize: 12 },
      axisLine: { lineStyle: { color: PALETTE.ink } },
      axisTick: { show: false },
    },
    yAxis: {
      type: "value",
      axisLabel: {
        color: PALETTE.muted,
        formatter: (value: number) => `${Math.round(value / 1_000_000)}m`,
      },
      splitLine: { lineStyle: { color: PALETTE.grid } },
    },
    series: [
      { type: "bar", stack: "flow", itemStyle: { color: "transparent" }, data: helper, silent: true },
      { type: "bar", stack: "flow", name: "In", itemStyle: { color: PALETTE.success, borderRadius: 0 }, data: up, barWidth: 36 },
      { type: "bar", stack: "flow", name: "Out", itemStyle: { color: PALETTE.danger, borderRadius: 0 }, data: down, barWidth: 36 },
    ],
  };

  return <ReactECharts option={option} style={{ height: 280, width: "100%" }} />;
}
