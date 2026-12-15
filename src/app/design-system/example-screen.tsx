"use client";

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  BookOpen,
  Bot,
  CalendarClock,
  LayoutDashboard,
  Play,
  Search,
  Shield,
  Store,
  Waypoints,
} from "lucide-react";
import { KpiCard, Logo, PageHeader, RiskBadge, StatusBadge } from "@/components/brand";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { company, kpis, monthly, opportunities } from "@/taxhacker/data/company";
import { eur } from "@/taxhacker/lib/format";

const NAV = [
  { label: "Overview", icon: LayoutDashboard, active: true },
  { label: "Agents", icon: Bot },
  { label: "Knowledge", icon: BookOpen },
  { label: "Audit trail", icon: Shield },
  { label: "Tax Frontier", icon: Waypoints },
  { label: "Marketplace", icon: Store },
  { label: "Automations", icon: CalendarClock },
];

export const revenueChartConfig = {
  revenue: { label: "Revenue", color: "var(--chart-1)" },
  payroll: { label: "Payroll", color: "var(--chart-2)" },
} satisfies ChartConfig;

const readyToFile = opportunities
  .filter((o) => o.status === "ready")
  .reduce((sum, o) => sum + Math.max(0, o.impactEur), 0);

/** Revenue vs payroll area chart, themed through --chart-* tokens. */
export function RevenueChart({ className }: { className?: string }) {
  return (
    <ChartContainer config={revenueChartConfig} className={cn("aspect-auto h-[250px] w-full", className)}>
      <AreaChart data={monthly} margin={{ left: 0, right: 4, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis width={36} tickLine={false} axisLine={false} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
        <ChartTooltip content={<ChartTooltipContent indicator="line" />} />
        <Area
          dataKey="revenue"
          type="monotone"
          stroke="var(--color-revenue)"
          strokeWidth={2}
          fill="var(--color-revenue)"
          fillOpacity={0.14}
        />
        <Area
          dataKey="payroll"
          type="monotone"
          stroke="var(--color-payroll)"
          strokeWidth={1.5}
          fill="var(--color-payroll)"
          fillOpacity={0.12}
        />
      </AreaChart>
    </ChartContainer>
  );
}

/** Full Overview screen in the TaxHacker identity, as a reference for migrating the real views. */
export function ExampleScreen() {
  return (
    <div className="grid min-h-[760px] grid-cols-[208px_minmax(0,1fr)] overflow-hidden border-[1.5px] border-border bg-background">
      <aside className="flex flex-col gap-6 border-r border-sidebar-border bg-sidebar px-3 py-5 text-sidebar-foreground">
        <div className="px-2">
          <Logo />
        </div>
        <nav className="flex flex-col gap-0.5">
          {NAV.map(({ label, icon: Icon, active }) => (
            <span
              key={label}
              className={cn(
                "flex items-center gap-2.5 px-2.5 py-1.5 text-[13px]",
                active
                  ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                  : "text-sidebar-foreground/70",
              )}
            >
              <Icon className="size-4" />
              {label}
            </span>
          ))}
        </nav>
        <div className="mt-auto px-2">
          <div className="text-label text-sidebar-foreground/60">Sample file</div>
          <div className="mt-1 text-[13px]">{company.name}</div>
          <div className="num text-[11px] text-sidebar-foreground/60">
            {company.siren} · {company.fy}
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-border px-6 py-3">
          <div>
            <div className="text-[13px] font-medium">
              {company.name} · {company.contact.role}
            </div>
            <div className="num text-[11px] text-muted-foreground">Paris · {company.timezone}</div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline">Demo data</Badge>
            <Button size="sm">
              <Play data-icon="inline-start" />
              3-minute demo
            </Button>
          </div>
        </header>

        <main className="flex flex-col gap-5 px-6 py-6">
          <PageHeader
            title="Close file, Nordlys SAS"
            tag="FY2025 · simulated"
            actions={
              <>
                <Button>Run Hacker</Button>
                <Button variant="outline">Inspector</Button>
                <Button variant="ghost">CFO</Button>
              </>
            }
          >
            Sample company. Figures are mocked. Nothing here is tax advice. Ready to file:{" "}
            <span className="num text-foreground">{eur(readyToFile)}</span>.
          </PageHeader>

          <div className="grid grid-cols-4 gap-3">
            {kpis.map((k) => (
              <KpiCard key={k.id} label={k.label} value={k.value} hint={k.hint} tone={k.tone} />
            ))}
          </div>

          <div className="grid grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] gap-3">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg font-bold tracking-tight">Opportunity ledger</CardTitle>
                <CardDescription>Legal savings, ranked by euros.</CardDescription>
                <CardAction>
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input className="h-8 w-48 pl-8 text-xs" placeholder="Filter items" />
                  </div>
                </CardAction>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-label">Item</TableHead>
                      <TableHead className="text-label text-right">Impact</TableHead>
                      <TableHead className="text-label">Status</TableHead>
                      <TableHead className="text-label">Risk</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {opportunities.slice(0, 5).map((o) => (
                      <TableRow key={o.id}>
                        <TableCell className="max-w-[260px] whitespace-normal">
                          <div className="font-medium">{o.title}</div>
                          <div className="mt-0.5 truncate text-xs text-muted-foreground">{o.legalBasis}</div>
                        </TableCell>
                        <TableCell className="num text-right">{eur(o.impactEur)}</TableCell>
                        <TableCell>
                          <StatusBadge status={o.status} />
                        </TableCell>
                        <TableCell>
                          <RiskBadge risk={o.risk} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg font-bold tracking-tight">Revenue vs payroll</CardTitle>
                <CardDescription>Jan–Nov 2025, monthly.</CardDescription>
              </CardHeader>
              <CardContent>
                <RevenueChart />
                <p className="mt-3 text-xs text-muted-foreground">
                  Ledger coverage <span className="num text-foreground">94%</span>. December is still open.
                </p>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}
