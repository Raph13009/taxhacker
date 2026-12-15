"use client";

import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { AlertTriangle, ChevronDown, Download, Play, ShieldCheck } from "lucide-react";
import { KpiCard, Logo, PageHeader, RiskBadge, StatusBadge } from "@/components/brand";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Slider } from "@/components/ui/slider";
import { Toaster } from "@/components/ui/sonner";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { opportunities } from "@/taxhacker/data/company";
import { eur } from "@/taxhacker/lib/format";
import { ExampleScreen, RevenueChart } from "./example-screen";

const COLORS: { group: string; tokens: { name: string; hex: string; use: string }[] }[] = [
  {
    group: "Surfaces",
    tokens: [
      { name: "background", hex: "#FAFAF7", use: "Page" },
      { name: "card", hex: "#FFFFFF", use: "Cards, popovers" },
      { name: "muted", hex: "#EFEFEA", use: "Quiet fills, neutral badges" },
      { name: "sidebar", hex: "#0A0A0A", use: "Navigation rail" },
    ],
  },
  {
    group: "Ink",
    tokens: [
      { name: "foreground", hex: "#0A0A0A", use: "Text, borders, hard shadows" },
      { name: "muted-foreground", hex: "#55554F", use: "Secondary text, labels" },
      { name: "border", hex: "#0A0A0A", use: "All outlines" },
    ],
  },
  {
    group: "Brand",
    tokens: [
      { name: "primary", hex: "#D4FF3A", use: "Logo, primary action, active nav" },
      { name: "secondary", hex: "#0A0A0A", use: "Inverted action" },
    ],
  },
  {
    group: "Status",
    tokens: [
      { name: "success", hex: "#138A3F", use: "Ready, low risk, savings" },
      { name: "warning", hex: "#C27400", use: "Needs evidence, medium risk" },
      { name: "destructive", hex: "#E8401F", use: "High risk, errors, audit items" },
    ],
  },
  {
    group: "Charts",
    tokens: [
      { name: "chart-1", hex: "#0A0A0A", use: "Main series" },
      { name: "chart-2", hex: "#B9B9B0", use: "Comparison series" },
      { name: "chart-3", hex: "#138A3F", use: "Positive" },
      { name: "chart-4", hex: "#E8401F", use: "Negative" },
      { name: "chart-5", hex: "#D4FF3A", use: "Highlight" },
    ],
  },
];

function Section({ id, title, lead, children }: { id: string; title: string; lead?: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-8 border-t-[1.5px] border-foreground pt-6">
      <div className="mb-5 flex items-baseline justify-between gap-6">
        <h2 className="font-heading text-2xl font-bold tracking-[-0.04em]">{title}</h2>
        {lead ? <p className="max-w-[56ch] text-right text-sm text-muted-foreground">{lead}</p> : null}
      </div>
      {children}
    </section>
  );
}

function Spec({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[180px_minmax(0,1fr)] items-baseline gap-6 border-b border-foreground/15 py-4 last:border-b-0">
      <code className="text-label text-muted-foreground normal-case">{label}</code>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

const NAV = [
  ["colors", "Colors"],
  ["type", "Type"],
  ["buttons", "Buttons"],
  ["badges", "Badges"],
  ["forms", "Forms"],
  ["cards", "Cards & KPIs"],
  ["data", "Table & chart"],
  ["overlays", "Overlays"],
  ["feedback", "Feedback"],
  ["example", "Example screen"],
] as const;

export function DesignSystem() {
  const [autoRun, setAutoRun] = useState(true);
  const [budget, setBudget] = useState(80000);
  const [mode, setMode] = useState("all");

  return (
    <TooltipProvider>
      <div className="min-h-dvh bg-background font-sans text-sm tracking-normal text-foreground">
        <div className="mx-auto grid max-w-[1360px] grid-cols-[200px_minmax(0,1fr)] gap-10 px-8 py-10">
          <aside className="sticky top-10 flex h-fit flex-col gap-6">
            <Logo />
            <nav className="flex flex-col gap-1">
              {NAV.map(([id, label]) => (
                <a key={id} href={`#${id}`} className="px-2 py-1 text-[13px] hover:bg-primary">
                  {label}
                </a>
              ))}
            </nav>
            <p className="text-xs text-muted-foreground">
              Tokens in <code className="num">globals.css</code>. Brand components in{" "}
              <code className="num">components/brand</code>.
            </p>
          </aside>

          <main className="flex min-w-0 flex-col gap-14">
            <PageHeader title="TaxHacker identity" tag="design system · v0.1">
              Off-white, pure black, acid yellow, hard edges. Built on shadcn/ui: every component reads the tokens
              below, so changing a token restyles the whole app.
            </PageHeader>

            <Section id="colors" title="Colors" lead="Use the token name in Tailwind: bg-primary, text-success, border-border…">
              <div className="flex flex-col gap-6">
                {COLORS.map((g) => (
                  <div key={g.group}>
                    <div className="text-label mb-2 text-muted-foreground">{g.group}</div>
                    <div className="grid grid-cols-5 gap-3">
                      {g.tokens.map((t) => (
                        <div key={t.name} className="border-[1.5px] border-foreground bg-card">
                          <div className="h-16 border-b-[1.5px] border-foreground" style={{ background: `var(--${t.name})` }} />
                          <div className="p-2.5">
                            <div className="text-[13px] font-medium">{t.name}</div>
                            <div className="num text-xs text-muted-foreground">{t.hex}</div>
                            <div className="mt-1 text-xs text-muted-foreground">{t.use}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </Section>

            <Section id="type" title="Type" lead="Three families, each with one job. Never mix them inside the same role.">
              <Spec label="Display · font-heading">
                <div className="font-heading text-[44px] leading-none font-bold tracking-[-0.04em]">Close file, Nordlys SAS</div>
                <div className="mt-1 text-xs text-muted-foreground">Space Grotesk 700, −0.04em. Page titles.</div>
              </Spec>
              <Spec label="Title · font-heading">
                <div className="font-heading text-2xl font-bold tracking-[-0.04em]">Opportunity ledger</div>
                <div className="mt-1 text-xs text-muted-foreground">Space Grotesk 700. Section and card titles.</div>
              </Spec>
              <Spec label="Body · font-sans">
                <p className="max-w-[62ch]">
                  Inspector will not clear CIR without timesheets. Reconstructing hours from git after year-end is a
                  common reason for a proposed reassessment.
                </p>
                <div className="mt-1 text-xs text-muted-foreground">Inter 400 / 500. Paragraphs, table cells, UI text.</div>
              </Spec>
              <Spec label="Label · text-label">
                <div className="text-label">Legal savings identified</div>
                <div className="mt-1 text-xs text-muted-foreground">
                  JetBrains Mono 500, 10.5px, uppercase, +0.06em. Kickers, KPI labels, table headers.
                </div>
              </Spec>
              <Spec label="Number · num">
                <div className="num text-[32px] leading-none">{eur(150000)}</div>
                <div className="num mt-2">94% · 912 458 331 · 15 Dec 2025 08:00</div>
                <div className="mt-1 text-xs text-muted-foreground">
                  JetBrains Mono 500, tabular figures. Amounts, rates, ids, dates.
                </div>
              </Spec>
              <Spec label="Logo · <Logo />">
                <div className="flex items-end gap-4">
                  <Logo size="sm" />
                  <Logo />
                  <Logo size="lg" />
                </div>
              </Spec>
            </Section>

            <Section id="buttons" title="Buttons" lead="One yellow button per view: the action the demo should click next.">
              <Spec label="variant">
                <div className="flex flex-wrap items-center gap-3">
                  <Button>
                    <Play data-icon="inline-start" />
                    Run Hacker
                  </Button>
                  <Button variant="secondary">Secondary</Button>
                  <Button variant="outline">Outline</Button>
                  <Button variant="ghost">Ghost</Button>
                  <Button variant="destructive">Destructive</Button>
                  <Button variant="link">Link</Button>
                </div>
              </Spec>
              <Spec label="size">
                <div className="flex flex-wrap items-center gap-3">
                  <Button size="xs">Extra small</Button>
                  <Button size="sm">Small</Button>
                  <Button>Default</Button>
                  <Button size="lg">Large</Button>
                  <Button size="icon" aria-label="Download">
                    <Download />
                  </Button>
                </div>
              </Spec>
              <Spec label="state">
                <div className="flex flex-wrap items-center gap-3">
                  <Button disabled>Running…</Button>
                  <Button variant="outline" disabled>
                    Disabled
                  </Button>
                </div>
              </Spec>
            </Section>

            <Section id="badges" title="Badges" lead="Status is filled, risk is outlined, so both can sit side by side.">
              <Spec label="<StatusBadge />">
                <div className="flex flex-wrap gap-2">
                  <StatusBadge status="ready" />
                  <StatusBadge status="needs-evidence" />
                  <StatusBadge status="identified" />
                  <StatusBadge status="dismissed" />
                </div>
              </Spec>
              <Spec label="<RiskBadge />">
                <div className="flex flex-wrap gap-2">
                  <RiskBadge risk="low" />
                  <RiskBadge risk="medium" />
                  <RiskBadge risk="high" />
                </div>
              </Spec>
              <Spec label="<Badge />">
                <div className="flex flex-wrap gap-2">
                  <Badge>Default</Badge>
                  <Badge variant="secondary">Secondary</Badge>
                  <Badge variant="outline">Demo data</Badge>
                  <Badge variant="destructive">Destructive</Badge>
                </div>
              </Spec>
              <Spec label='<Badge variant="success | warning | risk | muted" />'>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="success">live upload</Badge>
                  <Badge variant="warning">Not validated</Badge>
                  <Badge variant="risk">abuse</Badge>
                  <Badge variant="muted">FR · 2025</Badge>
                </div>
              </Spec>
            </Section>

            <Section id="forms" title="Forms">
              <div className="grid grid-cols-2 gap-6">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="ds-q">Question</Label>
                  <Input id="ds-q" placeholder="Is CIR compatible with expired JEI?" />
                </div>
                <div className="flex flex-col gap-2">
                  <Label>Jurisdiction</Label>
                  <Select defaultValue="fr">
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="fr">France</SelectItem>
                      <SelectItem value="uk">United Kingdom</SelectItem>
                      <SelectItem value="de">Germany</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-2 flex flex-col gap-2">
                  <Label htmlFor="ds-note">Note to Inspector</Label>
                  <Textarea id="ds-note" placeholder="Timesheets for Q3 sprints attached." />
                </div>
                <div className="flex items-center gap-3">
                  <Switch id="ds-auto" checked={autoRun} onCheckedChange={setAutoRun} />
                  <Label htmlFor="ds-auto">Run every Monday 08:00 Europe/Paris</Label>
                </div>
                <div className="flex flex-col gap-3">
                  <Label>Budget {eur(budget)}</Label>
                  <Slider min={0} max={120000} step={5000} value={[budget]} onValueChange={([v]) => setBudget(v)} aria-label="Budget" />
                </div>
                <div className="flex flex-col gap-2">
                  <Label>Mode</Label>
                  <ToggleGroup type="single" variant="outline" value={mode} onValueChange={(v) => v && setMode(v)} aria-label="Mode">
                    <ToggleGroupItem value="all">All modes</ToggleGroupItem>
                    <ToggleGroupItem value="domestic">Domestic</ToggleGroupItem>
                    <ToggleGroupItem value="global">Global</ToggleGroupItem>
                  </ToggleGroup>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="ds-err">SIREN</Label>
                  <Input id="ds-err" defaultValue="912 458 33" aria-invalid />
                  <p className="text-xs text-destructive">A SIREN has 9 digits.</p>
                </div>
              </div>
            </Section>

            <Section id="cards" title="Cards & KPIs" lead="Cards get the black outline and 5px offset shadow automatically.">
              <div className="grid grid-cols-4 gap-3">
                <KpiCard label="Legal savings identified" value={eur(150000)} hint="Not booked." tone="ledger" />
                <KpiCard label="Blocked on evidence" value={eur(94200)} hint="CIR needs timesheets." tone="amber" />
                <KpiCard label="Open audit items" value="7" hint="UK PE question first." tone="risk" />
                <KpiCard label="Ledger coverage" value="94%" hint="December still open." />
              </div>
              <div className="mt-6 grid grid-cols-2 gap-3">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg font-bold tracking-tight">Hacker</CardTitle>
                    <CardDescription>Finds credits, timing and classification changes the file supports.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="text-label text-muted-foreground">Last run</div>
                    <div className="num mt-1">15 Dec 2025 08:00 · 1 240 ms</div>
                  </CardContent>
                  <CardFooter className="gap-2 border-t pt-(--card-spacing)">
                    <Button size="sm">Run mock scan</Button>
                    <Button size="sm" variant="ghost">
                      View JSON
                    </Button>
                  </CardFooter>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg font-bold tracking-tight">Tabs</CardTitle>
                    <CardDescription>Switch between views of the same object.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Tabs defaultValue="findings">
                      <TabsList>
                        <TabsTrigger value="findings">Findings</TabsTrigger>
                        <TabsTrigger value="memo">Memo</TabsTrigger>
                        <TabsTrigger value="json">JSON</TabsTrigger>
                      </TabsList>
                      <TabsContent value="findings" className="pt-3 text-muted-foreground">
                        4 legal paths, {eur(150000)} gross.
                      </TabsContent>
                      <TabsContent value="memo" className="pt-3 text-muted-foreground">
                        Board note drafted by CFO.
                      </TabsContent>
                      <TabsContent value="json" className="num pt-3 text-xs">
                        {'{ "agent": "hacker", "mode": "mock" }'}
                      </TabsContent>
                    </Tabs>
                  </CardContent>
                </Card>
              </div>
            </Section>

            <Section id="data" title="Table & chart" lead="Amounts right-aligned in num. Headers in text-label. Charts read --chart-*.">
              <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-3">
                <Card>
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
                        {opportunities.slice(0, 4).map((o) => (
                          <TableRow key={o.id}>
                            <TableCell className="font-medium whitespace-normal">{o.title}</TableCell>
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
                  </CardHeader>
                  <CardContent>
                    <RevenueChart />
                  </CardContent>
                </Card>
              </div>
            </Section>

            <Section id="overlays" title="Overlays">
              <div className="flex flex-wrap items-center gap-3">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline">Open dialog</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle className="font-bold tracking-tight">File the VAT reverse charge fix?</DialogTitle>
                      <DialogDescription>
                        Inspector cleared it. This writes a draft entry, nothing is sent to the tax office.
                      </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                      <DialogClose asChild>
                        <Button variant="outline">Cancel</Button>
                      </DialogClose>
                      <DialogClose asChild>
                        <Button>Create draft</Button>
                      </DialogClose>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline">
                      Export
                      <ChevronDown data-icon="inline-end" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuLabel>Export as</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem>Board memo (PDF)</DropdownMenuItem>
                    <DropdownMenuItem>Findings (CSV)</DropdownMenuItem>
                    <DropdownMenuItem>Raw JSON</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon" aria-label="Why blocked">
                      <AlertTriangle />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Blocked: missing timesheets for Q3.</TooltipContent>
                </Tooltip>

                <Button variant="secondary" onClick={() => toast("Hacker run complete", { description: "4 findings, €150,000 gross." })}>
                  Show toast
                </Button>
              </div>
            </Section>

            <Section id="feedback" title="Feedback">
              <div className="grid grid-cols-2 gap-3">
                <Alert>
                  <ShieldCheck />
                  <AlertTitle>Demo mode</AlertTitle>
                  <AlertDescription>No API keys required. Persistence is this browser session only.</AlertDescription>
                </Alert>
                <Alert variant="destructive">
                  <AlertTriangle />
                  <AlertTitle>Not tax advice</AlertTitle>
                  <AlertDescription>Agents refuse concealment, fake invoices and PE workarounds.</AlertDescription>
                </Alert>
                <div className="flex flex-col gap-2">
                  <div className="flex justify-between">
                    <span className="text-label text-muted-foreground">Ledger coverage</span>
                    <span className="num">94%</span>
                  </div>
                  <Progress value={94} />
                </div>
                <div className="flex flex-col gap-2">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              </div>
            </Section>

          </main>
        </div>
        {/* Full width: the example is a desktop screen and needs the room. */}
        <div className="mx-auto max-w-[1360px] px-8 pb-16">
            <Section id="example" title="Example screen" lead="Overview rebuilt with these pieces. Reference for migrating the real views.">
              <ExampleScreen />
            </Section>
        </div>
        <Toaster theme="light" />
      </div>
    </TooltipProvider>
  );
}
