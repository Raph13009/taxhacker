export const RATES = {
  corporate: 0.25,
  ip: 0.1,
  cir: 0.3,
  dividend: 0.3,
} as const;

export const books = {
  revenue: 8_400_000,
  profitBeforeTax: 1_700_000,
  rdPayroll: 2_100_000,
  experimentalShare: 0.3,
  ipNetIncome: 900_000,
  nexus: 0.8,
};

export type Mode = "domestic" | "restructure" | "global" | "maximum";

export type Constraints = {
  complexity: "low" | "medium" | "high";
  budget: number;
  mobility: "france" | "eu";
  distribution: "retain" | "distribute";
};

export const defaultConstraints: Constraints = {
  complexity: "high",
  budget: 80_000,
  mobility: "eu",
  distribution: "retain",
};

const complexityRank = { low: 0, medium: 1, high: 2 };

export type Source = {
  id: string;
  title: string;
  published: string;
  effective: string;
  url: string;
  note: string;
};

export const sources: Source[] = [
  {
    id: "mesr-cir-2025",
    title: "Guide du crédit d'impôt recherche 2025 — MESR",
    published: "2025 (PDF path dated 2025-10)",
    effective: "The guide says it has no regulatory force.",
    url: "https://www.enseignementsup-recherche.gouv.fr/fr/guide-du-credit-d-impot-recherche-2025-100247",
    note: "Nordlys can only claim software work that meets the Frascati uncertainty test. Timesheets are the file.",
  },
  {
    id: "bofip-cir",
    title: "BOI-BIC-RICI-10-10",
    published: "2025-08-13",
    effective: "Publication date of this BOFiP version.",
    url: "https://bofip.impots.gouv.fr/bofip/4678-PGP.html/identifiant%3DBOI-BIC-RICI-10-10-20250813",
    note: "This version cites finance law n° 2025-127 of 14 Feb 2025 on CIR operating costs. This POC does not recompute that formula.",
  },
  {
    id: "bofip-rd",
    title: "BOI-BIC-RICI-10-10-10-20 — what counts as R&D",
    published: "2021-07-13",
    effective: "Publication date of this BOFiP version.",
    url: "https://bofip.impots.gouv.fr/bofip/6486-PGP.html/identifiant%3DBOI-BIC-RICI-10-10-10-20-20210713",
    note: "Digital work qualifies only with novelty, creativity, uncertainty, a systematic method, and transferable results.",
  },
  {
    id: "cgi-238",
    title: "CGI article 238 — licence income election",
    published: "Légifrance version in force since 31 Dec 2023",
    effective: "31 Dec 2023 (version consulted)",
    url: "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000041468432",
    note: "Covers a real licence of protected software, after the nexus ratio. A SaaS subscription may not be that income.",
  },
  {
    id: "cgi-219",
    title: "CGI article 219 — 25% rate, 10% on article 238 income",
    published: "2026-02-21",
    effective: "Version consulted on Légifrance.",
    url: "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000053542939",
    note: "Normal corporate tax is 25%. The article 238 net result is taxed separately at 10%.",
  },
  {
    id: "bofip-238",
    title: "BOI-BIC-BASE-110-20 — how the IP election is made",
    published: "2023-05-03",
    effective: "2023-05-03",
    url: "https://bofip.impots.gouv.fr/bofip/11727-PGP.html/identifiant%3DBOI-BIC-BASE-110-20-20230503",
    note: "The election is per asset or product family and has to stay consistent. It is not a group-wide switch.",
  },
  {
    id: "irs-w8",
    title: "IRS Form W-8BEN-E",
    published: "IRS form page",
    effective: "Current form instructions.",
    url: "https://www.irs.gov/forms-pubs/about-form-w-8ben-e",
    note: "US customers default to 30% withholding without the form. Collecting it is compliance, not a new structure.",
  },
];

export const dossier = {
  name: "Nordlys SAS",
  siren: "912 458 331",
  hq: "Paris",
  objective: "Series A in 2026. No structure a buyer would unwind.",
  shareholders: [
    { name: "Camille Restrepo", stake: "62%", role: "CEO" },
    { name: "Marc Adler", stake: "38%", role: "CTO" },
  ],
  people: "32 employees in Paris. 6 contractors in Berlin, on Nordlys email, closing DACH deals.",
  customers: "France 61% · Germany 22% · Netherlands 11% · United States 6%.",
  ip: "Copyright in the company. No patent. Customers buy a subscription, not a separate software licence.",
  profit: books.profitBeforeTax,
  revenue: books.revenue,
};

export type GraphNode = { id: string; label: string; sub: string; x: number; y: number; tone: "person" | "co" | "asset" | "risk" };
export type GraphEdge = { from: string; to: string; label: string };

export type Scenario = {
  id: string;
  codename: string;
  mode: Mode;
  modeLabel: string;
  thesis: string;
  substance: string;
  uncertainty: "low" | "medium" | "high";
  validated: false;
  minComplexity: Constraints["complexity"];
  minBudget: number;
  needsEu: boolean;
  cost: number;
  annualAdmin: number;
  sourceIds: string[];
  graph: { nodes: GraphNode[]; edges: GraphEdge[] };
  hacker: string;
  inspector: string;
  quant: string;
  tax: (stackIp: boolean) => number;
};

const cirCredit = Math.round(books.rdPayroll * books.experimentalShare * RATES.cir);

function ipSliceTax() {
  const eligible = books.ipNetIncome * books.nexus * RATES.ip;
  const residual = books.ipNetIncome * (1 - books.nexus) * RATES.corporate;
  const rest = (books.profitBeforeTax - books.ipNetIncome) * RATES.corporate;
  return Math.round(eligible + residual + rest);
}

export const currentTax = Math.round(books.profitBeforeTax * RATES.corporate);

const baseNodes: GraphNode[] = [
  { id: "camille", label: "Camille", sub: "62%", x: 18, y: 16, tone: "person" },
  { id: "marc", label: "Marc", sub: "38%", x: 42, y: 16, tone: "person" },
  { id: "sas", label: "Nordlys SAS", sub: "Paris · opco", x: 30, y: 48, tone: "co" },
  { id: "ip", label: "Software", sub: "copyright, no licence", x: 68, y: 40, tone: "asset" },
  { id: "customers", label: "Customers", sub: "FR · DE · NL · US", x: 30, y: 80, tone: "asset" },
  { id: "berlin", label: "Berlin 6", sub: "contractors", x: 68, y: 76, tone: "risk" },
];

const baseEdges: GraphEdge[] = [
  { from: "camille", to: "sas", label: "shares" },
  { from: "marc", to: "sas", label: "shares" },
  { from: "sas", to: "ip", label: "owns" },
  { from: "customers", to: "sas", label: "subscriptions" },
  { from: "berlin", to: "sas", label: "unsigned PE risk" },
];

export const scenarios: Scenario[] = [
  {
    id: "ledger",
    codename: "Project Ledger",
    mode: "domestic",
    modeLabel: "Domestic",
    thesis: "Keep the company. Finish the research file. Do not invent a new entity.",
    substance: "The people and the code already sit in Paris. The missing piece is contemporaneous lab notes.",
    uncertainty: "medium",
    validated: false,
    minComplexity: "low",
    minBudget: 18_000,
    needsEu: false,
    cost: 18_000,
    annualAdmin: 0,
    sourceIds: ["mesr-cir-2025", "bofip-cir", "bofip-rd"],
    graph: { nodes: baseNodes, edges: baseEdges },
    hacker: `If 30% of the €${books.rdPayroll.toLocaleString("en-GB")} R&D payroll is real experimental work, a 30% credit is €${cirCredit.toLocaleString("en-GB")}. That rate is the long-standing headline. The 2025 operating-cost change is not in this number.`,
    inspector: "BOFiP requires novelty, uncertainty and a systematic method. Sprint tickets are not a research file. Without timesheets this credit is zero. I do not clear it.",
    quant: `Tax if the file holds: €${(currentTax - cirCredit).toLocaleString("en-GB")} instead of €${currentTax.toLocaleString("en-GB")}. Tax if the inspector is right: unchanged. Setup €18,000. This is not a validated saving.`,
    tax: () => currentTax - cirCredit,
  },
  {
    id: "atlas",
    codename: "Project Atlas",
    mode: "restructure",
    modeLabel: "Restructuring",
    thesis: "Drop the shares into a French holding so a future sale and dividends have a documented owner.",
    substance: "The holding needs a real board and its own decisions. An empty shell added the week before a round fails that test.",
    uncertainty: "medium",
    validated: false,
    minComplexity: "medium",
    minBudget: 45_000,
    needsEu: false,
    cost: 45_000,
    annualAdmin: 12_000,
    sourceIds: ["cgi-219"],
    graph: {
      nodes: [
        { id: "camille", label: "Camille", sub: "62%", x: 18, y: 14, tone: "person" },
        { id: "marc", label: "Marc", sub: "38%", x: 42, y: 14, tone: "person" },
        { id: "hold", label: "Nordlys Holding", sub: "Paris · new", x: 30, y: 40, tone: "co" },
        { id: "sas", label: "Nordlys SAS", sub: "opco", x: 30, y: 66, tone: "co" },
        { id: "ip", label: "Software", sub: "stays in opco", x: 68, y: 66, tone: "asset" },
      ],
      edges: [
        { from: "camille", to: "hold", label: "shares" },
        { from: "marc", to: "hold", label: "shares" },
        { from: "hold", to: "sas", label: "100%" },
        { from: "sas", to: "ip", label: "owns" },
      ],
    },
    hacker: "A holding is the clean owner for a Series A and for dividends. It does not, by itself, cut corporate tax.",
    inspector: "Contribution of shares has its own tax analysis. A holding with no staff and no decisions is substance theatre. I do not treat it as a tax saving.",
    quant: "French tax on the operating profit stays €425,000. Year-one cost €45,000, then €12,000 a year. Net cash is worse, not better.",
    tax: () => currentTax,
  },
  {
    id: "hydra",
    codename: "Project Hydra",
    mode: "global",
    modeLabel: "Global",
    thesis: "Turn the Berlin contractors into a real German employer. Customers and IP stay in Paris.",
    substance: "Six people already work in Berlin and sell. Employ them there. Do not park profit in a company that does not sell or build.",
    uncertainty: "medium",
    validated: false,
    minComplexity: "high",
    minBudget: 70_000,
    needsEu: true,
    cost: 70_000,
    annualAdmin: 24_000,
    sourceIds: ["irs-w8"],
    graph: {
      nodes: [
        { id: "camille", label: "Camille", sub: "62%", x: 16, y: 16, tone: "person" },
        { id: "marc", label: "Marc", sub: "38%", x: 38, y: 16, tone: "person" },
        { id: "sas", label: "Nordlys SAS", sub: "Paris · IP and customers", x: 26, y: 48, tone: "co" },
        { id: "gmbh", label: "Nordlys GmbH", sub: "Berlin · employer", x: 70, y: 48, tone: "co" },
        { id: "ip", label: "Software", sub: "stays in Paris", x: 26, y: 80, tone: "asset" },
      ],
      edges: [
        { from: "camille", to: "sas", label: "shares" },
        { from: "marc", to: "sas", label: "shares" },
        { from: "sas", to: "gmbh", label: "owns" },
        { from: "gmbh", to: "sas", label: "cost-plus services" },
        { from: "sas", to: "ip", label: "owns" },
      ],
    },
    hacker: "A dependent-agent permanent establishment is the live risk. A real German employer with a service contract names it, instead of pretending the contractors are invisible.",
    inspector: "Cost-plus only holds if the fee matches the work. Moving profit to Berlin without moving customers or code would be the arrangement I attack. This drawing does not do that.",
    quant: "Residual profit stays in France, so French tax stays €425,000. You pay €70,000 to open the company and €24,000 a year to run it. The gain is a closed risk, not a lower rate.",
    tax: () => currentTax,
  },
  {
    id: "phoenix",
    codename: "Project Phoenix",
    mode: "maximum",
    modeLabel: "Maximum legal",
    thesis: "Stack a documented research credit and an article 238 election on software the company actually built. No offshore shell.",
    substance: "R&D and the copyright already sit in Paris, so the nexus ratio can be high. The customers must be paying for a licence, not only a subscription.",
    uncertainty: "high",
    validated: false,
    minComplexity: "high",
    minBudget: 55_000,
    needsEu: false,
    cost: 55_000,
    annualAdmin: 8_000,
    sourceIds: ["cgi-238", "cgi-219", "bofip-238", "mesr-cir-2025", "bofip-cir"],
    graph: {
      nodes: [
        { id: "camille", label: "Camille", sub: "62%", x: 18, y: 16, tone: "person" },
        { id: "marc", label: "Marc", sub: "38%", x: 42, y: 16, tone: "person" },
        { id: "sas", label: "Nordlys SAS", sub: "same company", x: 30, y: 46, tone: "co" },
        { id: "ip", label: "Art. 238 election", sub: "only if it is a licence", x: 70, y: 36, tone: "asset" },
        { id: "cir", label: "Research file", sub: "only with notes", x: 70, y: 64, tone: "asset" },
        { id: "customers", label: "Customers", sub: "subscriptions today", x: 30, y: 80, tone: "risk" },
      ],
      edges: [
        { from: "camille", to: "sas", label: "shares" },
        { from: "marc", to: "sas", label: "shares" },
        { from: "sas", to: "ip", label: "election" },
        { from: "sas", to: "cir", label: "credit" },
        { from: "customers", to: "sas", label: "maybe not a licence" },
      ],
    },
    hacker: `Article 238 taxes a qualifying net licence result at 10% instead of 25%, after an in-house nexus of ${books.nexus}. Stacking the research credit on that drawing puts tax at €${(ipSliceTax() - cirCredit).toLocaleString("en-GB")}.`,
    inspector: "The customers buy subscriptions. Article 238 is a licence of protected software. I reject that characterisation. I also refuse to stack the credit on the same R&D spend without a nexus redo. What survives, if the notes exist, is the research credit alone.",
    quant: `Upper bound, if both survive: tax €${(ipSliceTax() - cirCredit).toLocaleString("en-GB")} (ETR ${(((ipSliceTax() - cirCredit) / books.profitBeforeTax) * 100).toFixed(1)}%). After the inspector's cut: tax €${(currentTax - cirCredit).toLocaleString("en-GB")}, same as Project Ledger, and still not validated.`,
    tax: (stackIp) => (stackIp ? ipSliceTax() - cirCredit : currentTax - cirCredit),
  },
];

export function cirCreditValue() {
  return cirCredit;
}

export function allowed(s: Scenario, c: Constraints) {
  if (complexityRank[c.complexity] < complexityRank[s.minComplexity]) return false;
  if (c.budget < s.minBudget) return false;
  if (s.needsEu && c.mobility !== "eu") return false;
  return true;
}

export type Priced = Scenario & {
  upperTax: number;
  survivingTax: number;
  upperSaving: number;
  survivingSaving: number;
  fiveYearSurviving: number;
  etrUpper: number;
  etrSurviving: number;
};

export function price(s: Scenario): Priced {
  const upperTax = s.tax(true);
  const survivingTax = s.id === "phoenix" || s.id === "ledger" ? currentTax - cirCredit : s.tax(false);
  const upperSaving = currentTax - upperTax;
  const survivingSaving = currentTax - survivingTax;
  const fiveYearSurviving = survivingSaving * 5 - s.cost - s.annualAdmin * 4;
  return {
    ...s,
    upperTax,
    survivingTax,
    upperSaving,
    survivingSaving,
    fiveYearSurviving,
    etrUpper: upperTax / books.profitBeforeTax,
    etrSurviving: survivingTax / books.profitBeforeTax,
  };
}

export function rank(c: Constraints) {
  return scenarios
    .map(price)
    .map((s) => ({ ...s, open: allowed(s, c) }))
    .sort((a, b) => b.fiveYearSurviving - a.fiveYearSurviving);
}

export const scanScript = [
  "Reading Nordlys: €8.4m revenue, €1.7m profit, 32 people in Paris, 6 contractors in Berlin.",
  "MESR Guide CIR 2025 — software qualifies only with a stated uncertainty. No timesheets on file.",
  "BOFiP BOI-BIC-RICI-10-10, published 13 Aug 2025 — 2025 finance law changed operating costs. Formula not recomputed.",
  "CGI art. 219 consulted — 25% normal rate, 10% on an article 238 result.",
  "CGI art. 238 — licence of protected software plus nexus. Subscriptions may not qualify.",
  "Rejected: empty IP company, treaty shopping, and any Berlin profit shift without customers or code.",
  "Priced four architectures. None is marked validated.",
];

export const weeklyBrief = [
  "Company: December subscriptions are still deferred revenue. Do not treat them as extra profit.",
  "Law: the August 2025 BOFiP on CIR is the newest seeded source. The operating-cost change is unread by this model.",
  "Strategies: Project Ledger is the only path the inspector does not kill on characterisation.",
  "Phoenix stays an upper bound until a lawyer says the contracts are licences.",
  "Monday job: attach timesheets, then rerun. The credit stays at zero until they exist.",
];
