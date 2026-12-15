import { thHref } from "./base";

export type DemoStep = {
  id: string;
  title: string;
  body: string;
  href: string;
};

export const demoSteps: DemoStep[] = [
  {
    id: "company",
    title: "Open the company",
    body: "Nordlys SAS. €8.4m revenue, two founders, Paris staff, Berlin contractors, subscriptions rather than a software licence.",
    href: thHref("/"),
  },
  {
    id: "scan",
    title: "Run the fiscal scan",
    body: "The scan reads the seeded MESR guide, the August 2025 BOFiP, and CGI articles 219 and 238. It does not invent a citation.",
    href: thHref("/"),
  },
  {
    id: "law",
    title: "Read what it found",
    body: "Each source has a publication line, an effective line, and the original URL.",
    href: thHref("/law"),
  },
  {
    id: "drawings",
    title: "Switch the architecture",
    body: "Ledger, Atlas, Hydra, Phoenix. The graph and the tax number move together. The number is an upper bound.",
    href: thHref("/scenarios/structure"),
  },
  {
    id: "debate",
    title: "Let them fight",
    body: "Hacker proposes. Inspector attacks characterisation and missing evidence. Quant prices both outcomes.",
    href: thHref("/scenarios/red-team?scenario=phoenix"),
  },
  {
    id: "compare",
    title: "Compare rates",
    body: "25% today. 7.5% is the Phoenix upper bound. The case that survives the inspector is the research file, and even that is not validated.",
    href: thHref("/scenarios"),
  },
  {
    id: "ambitious",
    title: "Open Phoenix anyway",
    body: "Same company, no offshore shell. The licence election dies if customers are only buying subscriptions.",
    href: thHref("/scenarios/structure"),
  },
  {
    id: "monday",
    title: "Leave it running",
    body: "Monday 08:00 Paris reruns the scan when new notes or a new BOFiP version show up. The brief is on Automations.",
    href: thHref("/settings/automations"),
  },
];
