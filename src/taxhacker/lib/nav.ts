import { Building2, FileText, FlaskConical, Network, Scale, Settings, type LucideIcon } from "lucide-react";
import { thHref } from "./base";

export type NavTab = { href: string; label: string };
export type NavSection = { href: string; label: string; icon: LucideIcon; tabs?: NavTab[] };

/**
 * Six sections in the rail. A section with tabs shows them above the page;
 * its first tab is the section's own URL.
 */
export const NAV: NavSection[] = [
  {
    href: thHref("/"),
    label: "Company",
    icon: Building2,
    tabs: [
      { href: thHref("/"), label: "Overview" },
      { href: thHref("/agents"), label: "Agents" },
      { href: thHref("/frontier"), label: "Frontier" },
      { href: thHref("/audit"), label: "Audit trail" },
    ],
  },
  { href: thHref("/documents"), label: "Documents", icon: FileText },
  {
    href: thHref("/scenarios"),
    label: "Scenarios",
    icon: Network,
    tabs: [
      { href: thHref("/scenarios"), label: "Compare" },
      { href: thHref("/scenarios/structure"), label: "Structure" },
      { href: thHref("/scenarios/red-team"), label: "Red team" },
    ],
  },
  { href: thHref("/lab"), label: "Lab", icon: FlaskConical },
  {
    href: thHref("/law"),
    label: "Law",
    icon: Scale,
    tabs: [
      { href: thHref("/law"), label: "Sources" },
      { href: thHref("/law/search"), label: "Search" },
    ],
  },
  {
    href: thHref("/settings"),
    label: "Settings",
    icon: Settings,
    tabs: [
      { href: thHref("/settings"), label: "General" },
      { href: thHref("/settings/automations"), label: "Automations" },
    ],
  },
];

/** A tab owns its URL and, unless it is a section root, everything below it (/agents/hacker). */
function tabMatches(pathname: string, tab: NavTab, section: NavSection) {
  if (pathname === tab.href) return true;
  if (tab.href === section.href) return false;
  return pathname.startsWith(`${tab.href}/`);
}

export function activeTab(pathname: string, section: NavSection): NavTab | undefined {
  return section.tabs?.find((t) => tabMatches(pathname, t, section));
}

export function activeSection(pathname: string): NavSection | undefined {
  return NAV.find((s) =>
    s.tabs ? Boolean(activeTab(pathname, s)) : pathname === s.href || pathname.startsWith(`${s.href}/`),
  );
}
