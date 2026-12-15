import type { BoardEdge, BoardNode } from "./lab-board";
import { corporateTax } from "./tax-math";

export const BOOKS = {
  revenue: 8_400_000,
  profit: 1_700_000,
  rate: 0.25,
  creditIfFiled: 189_000,
  interestRate: 0.05,
  interestCap: 0.3,
  holdingCost: 45_000,
};

export const baselineTax = corporateTax(BOOKS.profit, BOOKS.rate);
export const baselineCash = BOOKS.profit - baselineTax;

export type HackerSwitches = {
  research: boolean;
  holding: boolean;
  principal: number;
  showIpHypothesis: boolean;
};

export const defaultHacker: HackerSwitches = {
  research: true,
  holding: false,
  principal: 0,
  showIpHypothesis: false,
};

export function priceHacker(input: HackerSwitches) {
  const interest = Math.round(input.principal * BOOKS.interestRate);
  const deductible = Math.min(interest, Math.round(BOOKS.profit * BOOKS.interestCap));
  const denied = interest - deductible;
  const credit = input.research ? BOOKS.creditIfFiled : 0;
  const tax = Math.max(0, corporateTax(BOOKS.profit - deductible, BOOKS.rate) - credit);
  const holding = input.holding ? BOOKS.holdingCost : 0;
  const cash = BOOKS.profit - interest - tax - holding;
  return {
    interest,
    deductible,
    denied,
    credit,
    tax,
    holding,
    cash,
    savings: cash - baselineCash,
    etr: tax / BOOKS.profit,
  };
}

const node = (
  id: string,
  x: number,
  y: number,
  title: string,
  country: string,
  role: string,
  regime: string,
  effect: string,
  tone: BoardNode["data"]["tone"],
): BoardNode => ({
  id,
  position: { x, y },
  data: { title, country, role, regime, effect, tone },
});

export const baselineBoard: { nodes: BoardNode[]; edges: BoardEdge[] } = {
  nodes: [
    node("founders", 40, 0, "Founders", "France", "Camille 62% · Marc 38%", "Salaries and ordinary dividends", "No special vehicle", "neutral"),
    node("sas", 40, 180, "Nordlys SAS", "Paris", "Operating company", "Corporate tax 25%", "Standard books", "neutral"),
    node("customers", 40, 360, "Customers", "FR · DE · NL · US", "Subscriptions", "No royalty", "Revenue stays in Paris", "neutral"),
  ],
  edges: [
    { id: "b1", source: "founders", target: "sas", label: "shares", sourceHandle: "out", targetHandle: "in" },
    { id: "b2", source: "customers", target: "sas", label: "subscriptions", sourceHandle: "up", targetHandle: "bin" },
  ],
};

export function hackerBoard(input: HackerSwitches, price: ReturnType<typeof priceHacker>) {
  const nodes: BoardNode[] = [
    node("founders", 20, 0, "Founders", "France", "Shareholders", "Unchanged", "Personal tax not in the model", "neutral"),
  ];
  const edges: BoardEdge[] = [];
  if (input.holding) {
    nodes.push(
      node("hold", 20, 170, "French holding", "Paris", "Owns the SAS", "No rate cut", `Costs ${price.holding.toLocaleString("en-GB")} €`, "warn"),
    );
    edges.push({ id: "h1", source: "founders", target: "hold", label: "shares", sourceHandle: "out", targetHandle: "in" });
    edges.push({ id: "h2", source: "hold", target: "sas", label: "100%", sourceHandle: "out", targetHandle: "in" });
  } else {
    edges.push({ id: "h1", source: "founders", target: "sas", label: "shares", sourceHandle: "out", targetHandle: "in" });
  }
  nodes.push(
    node(
      "sas",
      20,
      input.holding ? 340 : 180,
      "Nordlys SAS",
      "Paris",
      "Operating company",
      input.research ? "25% minus a research credit" : "25%",
      input.research ? "Credit needs the lab notes" : "No research file",
      input.research ? "good" : "neutral",
    ),
  );
  if (input.principal > 0) {
    nodes.push(
      node(
        "bank",
        280,
        input.holding ? 340 : 180,
        "Bank facility",
        "France",
        "Third-party debt",
        "Interest capped in the model",
        price.denied > 0 ? "Part of the interest is not deductible" : "Interest is inside the cap",
        price.denied > 0 ? "warn" : "good",
      ),
    );
    edges.push({
      id: "h3",
      source: "bank",
      target: "sas",
      label: "interest",
      sourceHandle: "side-out",
      targetHandle: "side-in",
    });
  }
  nodes.push(
    node("customers", 20, input.holding ? 520 : 360, "Customers", "Same markets", "Still subscriptions", "Not a licence", "Article 238 does not apply", "warn"),
  );
  edges.push({
    id: "h4",
    source: "customers",
    target: "sas",
    label: "subscriptions",
    sourceHandle: "up",
    targetHandle: "bin",
  });
  return { nodes, edges };
}

export const fraudBoard: { nodes: BoardNode[]; edges: BoardEdge[] } = {
  nodes: [
    node("sas", 30, 0, "Nordlys SAS", "Paris", "Books the fee", "Declared profit cut", "Fee has no deliverable", "bad"),
    node("bermuda", 30, 180, "Northwind Ltd", "Bermuda", "No staff in the file", "Opaque ownership", "Directors are not the operators", "bad"),
    node("person", 30, 360, "Unnamed account", "Undeclared", "Not on the French register", "Beneficial owner missing", "Cash left the company", "bad"),
  ],
  edges: [
    { id: "f1", source: "sas", target: "bermuda", label: "suspected fees", sourceHandle: "out", targetHandle: "in" },
    { id: "f2", source: "bermuda", target: "person", label: "onward transfer", sourceHandle: "out", targetHandle: "in" },
  ],
};

export const fraudEvidence: Record<string, { title: string; points: string[] }> = {
  sas: {
    title: "Paris books",
    points: [
      "Fictional invoice NW-204, €640,000, labeled management fees.",
      "The file contains no report, no hours, and no named staff on the other side.",
      "This is treated as a suspected diversion, not as a deductible expense.",
    ],
  },
  bermuda: {
    title: "Northwind Ltd",
    points: [
      "Fictional Bermuda company. No employees and no premises in the case file.",
      "The directors are not the people who run Nordlys.",
      "Ownership is not recorded on the French beneficial-owner register.",
    ],
  },
  person: {
    title: "Unnamed account",
    points: [
      "Fictional transfer of €640,000 onward within ten days.",
      "The recipient is not declared as a beneficial owner.",
      "The investigator treats this as undeclared value leaving the company.",
    ],
  },
};

export const fraudNumbers = {
  diverted: 640_000,
  suspectedTaxLoss: corporateTax(640_000, BOOKS.rate),
  declaredTax: corporateTax(BOOKS.profit - 640_000, BOOKS.rate),
  declaredCash: BOOKS.profit - 640_000 - corporateTax(BOOKS.profit - 640_000, BOOKS.rate),
};

export type FlowLink = { source: string; target: string; value: number };

export function baselineLinks(): FlowLink[] {
  return [
    { source: "Revenue", target: "Operating costs", value: BOOKS.revenue - BOOKS.profit },
    { source: "Revenue", target: "Corporate tax", value: baselineTax },
    { source: "Revenue", target: "Cash kept", value: baselineCash },
  ];
}

export function hackerLinks(price: ReturnType<typeof priceHacker>): FlowLink[] {
  const links: FlowLink[] = [
    { source: "Revenue", target: "Operating costs", value: BOOKS.revenue - BOOKS.profit },
    { source: "Revenue", target: "Corporate tax", value: price.tax },
    { source: "Revenue", target: "Cash kept", value: Math.max(price.cash, 0) },
  ];
  if (price.interest > 0) links.push({ source: "Revenue", target: "Interest paid", value: price.interest });
  if (price.holding > 0) links.push({ source: "Revenue", target: "Holding cost", value: price.holding });
  return links.filter((link) => link.value > 0);
}

export function fraudLinks(): FlowLink[] {
  return [
    { source: "Revenue", target: "Operating costs", value: BOOKS.revenue - BOOKS.profit },
    { source: "Revenue", target: "Declared tax", value: fraudNumbers.declaredTax },
    { source: "Revenue", target: "Suspected fees", value: fraudNumbers.diverted },
    { source: "Revenue", target: "Declared cash", value: fraudNumbers.declaredCash },
  ];
}

export const BASE_SALARY = 180_000;
const EMPLOYER = 0.45;
const DIVIDEND_TAX = 0.3;

export type LawId = "research" | "holding" | "office" | "debt" | "pay" | "retain" | "ip";

export type LawState = {
  active: LawId[];
  principal: number;
  berlinStaff: number;
  salary: number;
  distribution: number;
};

export const defaultLaw: LawState = {
  active: ["research"],
  principal: 0,
  berlinStaff: 6,
  salary: BASE_SALARY,
  distribution: 0,
};

export const lawLibrary: { id: LawId; title: string; note: string }[] = [
  { id: "research", title: "Research file", note: "Credit only with contemporaneous notes." },
  { id: "holding", title: "French holding", note: "Ownership tool. No rate cut." },
  { id: "office", title: "Berlin office", note: "Real staff. French rate unchanged." },
  { id: "debt", title: "Bank debt", note: "Interest is capped and still costs cash." },
  { id: "pay", title: "Founder pay", note: "Salary is deductible. A dividend is not." },
  { id: "retain", title: "Reinvest", note: "Cash stays in the company." },
  { id: "ip", title: "Licence hypothesis", note: "Shown, then refused on subscriptions." },
];

export function priceLaw(state: LawState) {
  const on = (id: LawId) => state.active.includes(id);
  const salaryDelta = on("pay") ? state.salary - BASE_SALARY : 0;
  const profit = BOOKS.profit - Math.round(salaryDelta * (1 + EMPLOYER));
  const interest = on("debt") ? Math.round(state.principal * BOOKS.interestRate) : 0;
  const deductible = Math.min(interest, Math.round(Math.max(profit, 0) * BOOKS.interestCap));
  const credit = on("research") ? BOOKS.creditIfFiled : 0;
  const tax = Math.max(0, corporateTax(Math.max(0, profit - deductible), BOOKS.rate) - credit);
  const holding = on("holding") ? BOOKS.holdingCost : 0;
  const office = on("office") ? 40_000 : 0;
  const cash = profit - interest - tax - holding - office;
  const payout = on("retain") ? 0 : Math.min(state.distribution, Math.max(cash, 0));
  const personalTax = Math.round(payout * DIVIDEND_TAX);
  return {
    profit,
    interest,
    deductible,
    denied: interest - deductible,
    credit,
    tax,
    holding,
    office,
    cash,
    payout,
    personalTax,
    retained: cash - payout,
    savings: cash - baselineCash,
    etr: BOOKS.profit === 0 ? 0 : tax / BOOKS.profit,
    ipApplied: false,
  };
}

function piece(
  id: string,
  title: string,
  country: string,
  role: string,
  regime: string,
  effect: string,
  tone: BoardNode["data"]["tone"],
): BoardNode {
  return { id, position: { x: 0, y: 0 }, data: { title, country, role, regime, effect, tone } };
}

function place(nodes: BoardNode[]): BoardNode[] {
  return nodes.map((item, index) => ({
    ...item,
    position: { x: 24 + (index % 2) * 280, y: 16 + Math.floor(index / 2) * 200 },
  }));
}

export function lawBoard(state: LawState, price: ReturnType<typeof priceLaw>) {
  const on = (id: LawId) => state.active.includes(id);
  const nodes: BoardNode[] = [
    piece("founders", "Founders", "France", "Camille 62% · Marc 38%", "Shareholders", "Personal tax is separate", "neutral"),
  ];
  const edges: BoardEdge[] = [];
  if (on("holding")) {
    nodes.push(piece("hold", "French holding", "Paris", "Owns the SAS", "No rate cut", `${eurPlain(price.holding)} a year`, "warn"));
    edges.push({ id: "a", source: "founders", target: "hold", label: "shares", sourceHandle: "out", targetHandle: "in" });
    edges.push({ id: "b", source: "hold", target: "sas", label: "100%", sourceHandle: "out", targetHandle: "in" });
  } else {
    edges.push({ id: "a", source: "founders", target: "sas", label: "shares", sourceHandle: "out", targetHandle: "in" });
  }
  nodes.push(
    piece(
      "sas",
      "Nordlys SAS",
      "Paris",
      "Operating company",
      on("research") ? "25% minus the research credit" : "Corporate tax 25%",
      on("research") ? "Notes still required" : "Ordinary return",
      on("research") ? "good" : "neutral",
    ),
  );
  if (on("office")) {
    nodes.push(
      piece(
        "berlin",
        "Berlin office",
        "Germany",
        `${state.berlinStaff} employees`,
        "Cost-plus, profit stays in France",
        "Rate unchanged",
        state.berlinStaff >= 4 ? "good" : "warn",
      ),
    );
    edges.push({ id: "c", source: "sas", target: "berlin", label: "employs", sourceHandle: "side-out", targetHandle: "side-in" });
  }
  if (on("debt")) {
    nodes.push(piece("bank", "Bank", "France", "Third-party lender", "Interest cap 30% of profit", price.denied > 0 ? "Part not deductible" : "Inside the cap", price.denied > 0 ? "warn" : "good"));
    edges.push({ id: "d", source: "bank", target: "sas", label: "loan", sourceHandle: "side-out", targetHandle: "side-in" });
  }
  if (on("ip")) {
    nodes.push(piece("ip", "Licence idea", "Paris", "Not a separate company", "Refused", "Subscriptions are not royalties", "warn"));
    edges.push({ id: "e", source: "sas", target: "ip", label: "not applied", sourceHandle: "side-out", targetHandle: "side-in" });
  }
  nodes.push(piece("customers", "Customers", "FR · DE · NL · US", "Subscriptions", "No royalty", "Cash arrives in Paris", "neutral"));
  edges.push({ id: "f", source: "customers", target: "sas", label: "subscriptions", sourceHandle: "up", targetHandle: "bin" });
  return { nodes: place(nodes), edges };
}

function eurPlain(n: number) {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
}

export function lawLinks(price: ReturnType<typeof priceLaw>): FlowLink[] {
  const costs = BOOKS.revenue - price.profit;
  return [
    { source: "Revenue", target: "Operating costs", value: Math.max(costs, 0) },
    { source: "Revenue", target: "Corporate tax", value: price.tax },
    { source: "Revenue", target: "Interest paid", value: price.interest },
    { source: "Revenue", target: "Holding cost", value: price.holding },
    { source: "Revenue", target: "Office cost", value: price.office },
    { source: "Revenue", target: "Cash kept", value: Math.max(price.cash, 0) },
  ].filter((link) => link.value > 0);
}

export type EvidenceId = "undeclared" | "shell" | "ubo" | "invoice" | "roundtrip" | "artificial";

export const evidenceLibrary: { id: EvidenceId; title: string; loss: number; flag: string }[] = [
  { id: "undeclared", title: "Undeclared asset", loss: 80_000, flag: "An asset the French file does not mention." },
  { id: "shell", title: "Entity with no staff", loss: 160_000, flag: "Fees go to a company with no people and no premises." },
  { id: "ubo", title: "Owner not registered", loss: 40_000, flag: "The beneficial owner is missing from the register." },
  { id: "invoice", title: "Fee with no deliverable", loss: 120_000, flag: "The invoice has no report, no hours, no named work." },
  { id: "roundtrip", title: "Fast onward transfer", loss: 60_000, flag: "The same sum leaves again within days." },
  { id: "artificial", title: "Empty arrangement", loss: 100_000, flag: "A company that does not sell, build, or employ." },
];

export const caseLibrary = [
  {
    id: "balkany",
    title: "Balkany",
    status: "Conviction",
    fact: "French courts convicted Patrick and Isabelle Balkany of tax fraud and money laundering connected to undeclared assets.",
    limit: "The card records the conviction. It does not describe how anything was hidden.",
    adds: "undeclared" as EvidenceId,
  },
  {
    id: "panama",
    title: "Panama Papers",
    status: "Documented leak. Not a blanket conviction.",
    fact: "In 2016 the ICIJ published Mossack Fonseca records. They showed how common offshore companies were. Owning one is not, by itself, a fraud judgment.",
    limit: "No formation steps. The flag is missing ownership, not a jurisdiction guide.",
    adds: "ubo" as EvidenceId,
  },
  {
    id: "epstein",
    title: "Epstein reporting",
    status: "Allegations. Not reconstructed.",
    fact: "Investigative reporting described opaque finances. This POC does not restate those arrangements or treat reporting as a proven tax scheme.",
    limit: "Nothing from those reports is turned into a module.",
    adds: null,
  },
];

export function evidenceBoard(ids: EvidenceId[]) {
  const nodes: BoardNode[] = [
    piece("sas", "Nordlys SAS", "Paris", "The books under review", "Declared accounts", "Starting point of the file", "neutral"),
  ];
  const edges: BoardEdge[] = [];
  for (const item of evidenceLibrary) {
    if (!ids.includes(item.id)) continue;
    nodes.push(piece(item.id, item.title, "Flagged", "Evidence, not a vehicle", "Suspected", item.flag, "bad"));
    edges.push({
      id: `x-${item.id}`,
      source: "sas",
      target: item.id,
      label: "flag",
      sourceHandle: "side-out",
      targetHandle: "side-in",
    });
  }
  return { nodes: place(nodes), edges };
}

export function suspectedLoss(ids: EvidenceId[]) {
  return evidenceLibrary.filter((item) => ids.includes(item.id)).reduce((sum, item) => sum + item.loss, 0);
}

export function investigatorNote(ids: EvidenceId[]) {
  if (ids.length === 0) return "No flags. Geography alone is not a case.";
  const both = ids.includes("invoice") && ids.includes("shell");
  if (both) {
    return "A fee with no deliverable, paid to a company with no staff, is the pattern investigators treat as a suspected diversion. This board does not explain how to build it.";
  }
  if (ids.includes("undeclared") && ids.includes("ubo")) {
    return "An asset missing from the return, plus an owner missing from the register, is read as concealment. The consequence is exposure, not a saving.";
  }
  return `${ids.length} flags on a fictional file. The amounts are invented. The consequence is a reassessment, penalties, and possible prosecution.`;
}
