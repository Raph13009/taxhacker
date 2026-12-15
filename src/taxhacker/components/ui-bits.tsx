"use client";

import type { ReactNode } from "react";
import { RiskBadge, StatusBadge } from "@/components/brand";
import { Switch as UiSwitch } from "@/components/ui/switch";
import type { FindingStatus, RiskLevel } from "@/taxhacker/data/types";

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="th-page-title">
      <h1>{title}</h1>
      {children ? <p>{children}</p> : null}
    </div>
  );
}

/** Kept for existing views; new code should import RiskBadge from @/components/brand. */
export function RiskChip({ risk }: { risk: RiskLevel }) {
  return <RiskBadge risk={risk} />;
}

/** Kept for existing views; new code should import StatusBadge from @/components/brand. */
export function StatusChip({ status }: { status: FindingStatus }) {
  return <StatusBadge status={status} />;
}

export function JsonPanel({ value }: { value: unknown }) {
  return <pre className="th-pre">{JSON.stringify(value, null, 2)}</pre>;
}

export function Switch({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <UiSwitch checked={on} onCheckedChange={onClick} aria-label={label} />
  );
}
