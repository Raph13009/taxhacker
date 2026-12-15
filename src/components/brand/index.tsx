/**
 * TaxHacker brand components, built on shadcn/ui and the tokens in globals.css.
 * See /design-system for every one of them rendered.
 */
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { FindingStatus, Kpi, RiskLevel } from "@/taxhacker/data/types";

/** Wordmark: Space Grotesk bold, black on the yellow block. */
export function Logo({ className, size = "md" }: { className?: string; size?: "sm" | "md" | "lg" }) {
  const sizes = { sm: "text-sm px-1", md: "text-lg px-1.5", lg: "text-3xl px-2.5" };
  return (
    <span className={cn("font-logo inline-block bg-primary leading-tight text-primary-foreground", sizes[size], className)}>
      TaxHacker
    </span>
  );
}

/** Page header: Space Grotesk title, optional mono context tag under it, muted lead, actions on the right. */
export function PageHeader({
  title,
  tag,
  children,
  actions,
}: {
  title: string;
  /** Short context shown under the title, e.g. "simulated". Never above it. */
  tag?: string;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-6">
      <div className="min-w-0">
        <h1 className="font-heading text-[32px] leading-[1.1] font-bold tracking-[-0.04em] text-balance">{title}</h1>
        {tag ? <div className="num mt-2 inline-block border-[1.5px] border-foreground px-1.5 py-0.5 text-[11px]">{tag}</div> : null}
        {children ? <p className="mt-2 max-w-[62ch] text-muted-foreground">{children}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

const TONE: Record<Kpi["tone"], string> = {
  ledger: "text-success",
  amber: "text-warning",
  risk: "text-destructive",
  neutral: "text-foreground",
};

/** KPI tile: mono label, big tabular figure coloured by tone, short hint. */
export function KpiCard({ label, value, hint, tone = "neutral" }: Pick<Kpi, "label" | "value" | "hint"> & { tone?: Kpi["tone"] }) {
  return (
    <Card size="sm">
      <CardHeader>
        <div className="text-label text-muted-foreground">{label}</div>
      </CardHeader>
      <CardContent>
        <div className={cn("num text-[26px] leading-none", TONE[tone])}>{value}</div>
        {hint ? <p className="mt-2 text-xs text-muted-foreground">{hint}</p> : null}
      </CardContent>
    </Card>
  );
}

const STATUS: Record<FindingStatus, { label: string; className: string }> = {
  ready: { label: "Ready", className: "bg-success/12 text-success" },
  "needs-evidence": { label: "Needs evidence", className: "bg-warning/14 text-warning" },
  identified: { label: "Identified", className: "bg-muted text-muted-foreground" },
  dismissed: { label: "Dismissed", className: "bg-muted text-muted-foreground line-through" },
};

/** Where a finding stands in the filing pipeline. */
export function StatusBadge({ status }: { status: FindingStatus }) {
  return <Badge className={STATUS[status].className}>{STATUS[status].label}</Badge>;
}

const RISK: Record<RiskLevel, string> = {
  low: "border-success/50 text-success",
  medium: "border-warning/50 text-warning",
  high: "border-destructive/50 text-destructive",
};

/** Audit risk of a finding. Outlined so it reads differently from status. */
export function RiskBadge({ risk }: { risk: RiskLevel }) {
  return (
    <Badge variant="outline" className={RISK[risk]}>
      {risk} risk
    </Badge>
  );
}
