"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  BookOpen,
  CalendarClock,
  Cpu,
  Globe,
  LayoutDashboard,
  Menu,
  Network,
  Play,
  Radar,
  Scale,
  Settings,
  Store,
  X,
} from "lucide-react";
import { Logo } from "@/components/brand";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { thHref } from "@/taxhacker/lib/base";
import { demoSteps } from "@/taxhacker/lib/demo-steps";
import { useTaxHacker } from "@/taxhacker/state/store";

/** Outline button on the ink demo bar. */
const ON_INK = "border-background/45 bg-transparent text-background hover:bg-background/10 hover:text-background";

const NAV = [
  { href: thHref("/"), label: "Terminal", icon: LayoutDashboard },
  { href: thHref("/lab"), label: "Lab", icon: Globe },
  { href: thHref("/structure"), label: "Structure", icon: Network },
  { href: thHref("/strategy"), label: "Strategy", icon: Cpu },
  { href: thHref("/redteam"), label: "Red team", icon: Scale },
  { href: thHref("/intel"), label: "Intel", icon: Radar },
  { href: thHref("/knowledge"), label: "Knowledge", icon: BookOpen },
  { href: thHref("/marketplace"), label: "Connectors", icon: Store },
  { href: thHref("/automations"), label: "Monday", icon: CalendarClock },
  { href: thHref("/settings"), label: "Settings", icon: Settings },
];

function isActive(pathname: string, href: string) {
  if (href === thHref("/")) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { data, demoOn, demoIndex, setDemoOn, setDemoIndex } = useTaxHacker();
  const [open, setOpen] = useState(false);
  const step = demoSteps[demoIndex];

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="th-shell">
      {open && <button className="th-scrim" type="button" aria-label="Close menu" onClick={() => setOpen(false)} />}
      <aside className="th-rail" data-open={open}>
        <Button
          variant="outline"
          className="hidden self-end border-sidebar-foreground/40 bg-transparent text-sidebar-foreground hover:bg-sidebar-foreground/10 hover:text-sidebar-foreground max-[1080px]:inline-flex"
          onClick={() => setOpen(false)}
          aria-label="Close menu"
        >
          <X /> Close
        </Button>
        <Link href={thHref("/")} className="th-mark" onClick={() => setOpen(false)}>
          <Logo />
          <span>Reverse-engineer</span>
        </Link>
        <nav className="th-nav">
          {NAV.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                data-active={isActive(pathname, item.href)}
                onClick={() => setOpen(false)}
              >
                <Icon />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="th-rail-foot">
          Sample file
          <div>
            <em>{data.settings.companyDisplay}</em>
          </div>
          {data.company.siren} · {data.company.fy}
        </div>
      </aside>
      <div className="th-main">
        <header className="th-top">
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <Button
              variant="outline"
              size="icon"
              className="hidden max-[1080px]:inline-flex"
              onClick={() => setOpen((v) => !v)}
              aria-label="Menu"
              aria-expanded={open}
            >
              {open ? <X /> : <Menu />}
            </Button>
            <div className="th-top-meta">
              <strong>
                {data.settings.companyDisplay} · {data.company.contact.role}
              </strong>
              <span>
                {data.company.hq} · {data.settings.timezone}
              </span>
            </div>
          </div>
          <div className="th-top-actions">
            <Badge variant="outline" className="max-[1080px]:hidden">
              Demo data
            </Badge>
            <Button
              variant={demoOn ? "outline" : "default"}
              onClick={() => {
                setDemoOn(true);
                setDemoIndex(0);
              }}
            >
              <Play data-icon="inline-start" />
              <span className="th-demo-label-full">3-minute demo</span>
              <span className="th-demo-label-short">Demo</span>
            </Button>
          </div>
        </header>
        <div className="th-body">{children}</div>
        {demoOn && step && (
          <div className="th-demo" role="region" aria-label="Demo guide">
            <div>
              <strong>
                {demoIndex + 1} / {demoSteps.length} · {step.title}
              </strong>
              <p style={{ margin: "6px 0 0", color: "var(--th-fog)", maxWidth: "72ch" }}>{step.body}</p>
              <ol>
                {demoSteps.map((s, i) => (
                  <li key={s.id} data-on={i <= demoIndex} />
                ))}
              </ol>
            </div>
            <div className="th-demo-actions" style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <Button asChild className="shadow-none">
                <Link href={step.href}>Open step</Link>
              </Button>
              <Button
                variant="outline"
                className={ON_INK}
                disabled={demoIndex === 0}
                onClick={() => setDemoIndex(Math.max(0, demoIndex - 1))}
              >
                Back
              </Button>
              {demoIndex < demoSteps.length - 1 ? (
                <Button className="shadow-none" onClick={() => setDemoIndex(demoIndex + 1)}>
                  Next
                </Button>
              ) : (
                <Button variant="outline" className={ON_INK} onClick={() => setDemoOn(false)}>
                  Close
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
