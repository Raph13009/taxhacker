import { books, currentTax, price, scenarios, sources, type Source } from "./engine";

export type BoardId = "current" | "ledger" | "phoenix" | "atlas" | "hydra";

export type Verdict = "baseline" | "needs-file" | "uncertain" | "no-gain";

export type EntityData = {
  title: string;
  country: string;
  role: string;
  regime: string;
  effect: string;
  tone: "neutral" | "good" | "warn" | "bad";
};

export type BoardNode = { id: string; position: { x: number; y: number }; data: EntityData };
export type BoardEdge = {
  id: string;
  source: string;
  target: string;
  label: string;
  sourceHandle?: string;
  targetHandle?: string;
};

const priced = Object.fromEntries(scenarios.map((scenario) => [scenario.id, price(scenario)]));

const founders: BoardNode = {
  id: "founders",
  position: { x: 250, y: 0 },
  data: {
    title: "Founders",
    country: "France",
    role: "Camille 62% · Marc 38%",
    regime: "Personal tax, not modeled",
    effect: "Dividends are outside this drawing",
    tone: "neutral",
  },
};

const customers: BoardNode = {
  id: "customers",
  position: { x: 250, y: 420 },
  data: {
    title: "Customers",
    country: "FR · DE · NL · US",
    role: "Buy a subscription",
    regime: "Not a licence",
    effect: "Cash arrives at Paris",
    tone: "neutral",
  },
};

function sas(effect: string, tone: EntityData["tone"], regime: string): BoardNode {
  return {
    id: "sas",
    position: { x: 230, y: 200 },
    data: {
      title: "Nordlys SAS",
      country: "Paris",
      role: "Operating company",
      regime,
      effect,
      tone,
    },
  };
}

const software = (tone: EntityData["tone"], effect: string, regime: string): BoardNode => ({
  id: "ip",
  position: { x: 540, y: 200 },
  data: {
    title: "Software",
    country: "Held in Paris",
    role: "Copyright, no separate company",
    regime,
    effect,
    tone,
  },
});

export const boards: Record<BoardId, { nodes: BoardNode[]; edges: BoardEdge[] }> = {
  current: {
    nodes: [
      founders,
      sas("Taxed at 25% on €1.7m", "neutral", "Corporate tax 25%"),
      software("neutral", "No election on the books", "Copyright inside the SAS"),
      customers,
    ],
    edges: [
      { id: "e1", source: "founders", target: "sas", label: "shares", sourceHandle: "out", targetHandle: "in" },
      { id: "e2", source: "sas", target: "ip", label: "owns", sourceHandle: "side-out", targetHandle: "side-in" },
      { id: "e3", source: "customers", target: "sas", label: "subscriptions", sourceHandle: "up", targetHandle: "bin" },
    ],
  },
  ledger: {
    nodes: [
      founders,
      sas("Credit only if the lab notes exist", "good", "25%, minus a research credit"),
      software("good", "The file is the product", "Experimental work, not tickets"),
      customers,
    ],
    edges: [
      { id: "e1", source: "founders", target: "sas", label: "shares", sourceHandle: "out", targetHandle: "in" },
      { id: "e2", source: "sas", target: "ip", label: "research notes", sourceHandle: "side-out", targetHandle: "side-in" },
      { id: "e3", source: "customers", target: "sas", label: "subscriptions", sourceHandle: "up", targetHandle: "bin" },
    ],
  },
  phoenix: {
    nodes: [
      founders,
      sas("Licence theory is rejected", "warn", "25% until a licence is real"),
      software("warn", "Election dies on subscriptions", "Article 238 only if it is a licence"),
      customers,
    ],
    edges: [
      { id: "e1", source: "founders", target: "sas", label: "shares", sourceHandle: "out", targetHandle: "in" },
      { id: "e2", source: "sas", target: "ip", label: "claimed election", sourceHandle: "side-out", targetHandle: "side-in" },
      { id: "e3", source: "customers", target: "sas", label: "subscriptions, not royalties", sourceHandle: "up", targetHandle: "bin" },
    ],
  },
  atlas: {
    nodes: [
      founders,
      {
        id: "hold",
        position: { x: 230, y: 170 },
        data: {
          title: "Nordlys Holding",
          country: "Paris",
          role: "New owner of the shares",
          regime: "No rate cut by itself",
          effect: "Costs €45k to create",
          tone: "warn",
        },
      },
      {
        id: "sas",
        position: { x: 230, y: 370 },
        data: {
          title: "Nordlys SAS",
          country: "Paris",
          role: "Operating company",
          regime: "Still 25%",
          effect: "Profit stays here",
          tone: "neutral",
        },
      },
      { ...software("neutral", "Stays in the operating company", "Do not move it upstairs"), position: { x: 540, y: 370 } },
    ],
    edges: [
      { id: "e1", source: "founders", target: "hold", label: "shares", sourceHandle: "out", targetHandle: "in" },
      { id: "e2", source: "hold", target: "sas", label: "100%", sourceHandle: "out", targetHandle: "in" },
      { id: "e3", source: "sas", target: "ip", label: "owns", sourceHandle: "side-out", targetHandle: "side-in" },
    ],
  },
  hydra: {
    nodes: [
      { ...founders, position: { x: 80, y: 0 } },
      {
        ...sas("French tax unchanged", "neutral", "Residual profit stays in France"),
        position: { x: 40, y: 190 },
      },
      {
        id: "gmbh",
        position: { x: 420, y: 190 },
        data: {
          title: "Nordlys GmbH",
          country: "Berlin",
          role: "Employs the six people",
          regime: "Cost-plus service fee",
          effect: "Closes a permanent-establishment risk",
          tone: "good",
        },
      },
      { ...software("neutral", "Code and customers stay in Paris", "No profit parked abroad"), position: { x: 40, y: 400 } },
    ],
    edges: [
      { id: "e1", source: "founders", target: "sas", label: "shares", sourceHandle: "out", targetHandle: "in" },
      { id: "e2", source: "sas", target: "gmbh", label: "owns", sourceHandle: "side-out", targetHandle: "side-in" },
      { id: "e3", source: "gmbh", target: "sas", label: "payroll recharge", sourceHandle: "out", targetHandle: "bin" },
      { id: "e4", source: "sas", target: "ip", label: "owns", sourceHandle: "out", targetHandle: "in" },
    ],
  },
};

export type CardModel = {
  id: BoardId;
  letter: string;
  name: string;
  verdict: Verdict;
  verdictLabel: string;
  tone: "neutral" | "good" | "warn" | "bad";
  etr: number;
  annualSavings: number;
  fiveYear: number;
  complexity: string;
  uncertainty: string;
  rejectedLine?: string;
  challenge: string;
  substance: string;
  sourceIds: string[];
  tax: number;
  setup: number;
};

const ledger = priced.ledger;
const phoenix = priced.phoenix;
const atlas = priced.atlas;
const hydra = priced.hydra;

export const cards: CardModel[] = [
  {
    id: "ledger",
    letter: "A",
    name: "Project Ledger",
    verdict: "needs-file",
    verdictLabel: "Needs documentation",
    tone: "good",
    etr: ledger.etrSurviving,
    annualSavings: ledger.survivingSaving,
    fiveYear: ledger.fiveYearSurviving,
    complexity: "Low",
    uncertainty: "Medium",
    challenge: ledger.inspector,
    substance: ledger.substance,
    sourceIds: ledger.sourceIds,
    tax: ledger.survivingTax,
    setup: ledger.cost,
  },
  {
    id: "phoenix",
    letter: "B",
    name: "Project Phoenix",
    verdict: "uncertain",
    verdictLabel: "High uncertainty",
    tone: "warn",
    etr: phoenix.etrSurviving,
    annualSavings: phoenix.survivingSaving,
    fiveYear: phoenix.fiveYearSurviving,
    complexity: "High",
    uncertainty: "High",
    rejectedLine: `Licence stack at ${(phoenix.etrUpper * 100).toFixed(1)}% is rejected. Customers do not pay a royalty.`,
    challenge: phoenix.inspector,
    substance: phoenix.substance,
    sourceIds: phoenix.sourceIds,
    tax: phoenix.survivingTax,
    setup: phoenix.cost,
  },
  {
    id: "atlas",
    letter: "C",
    name: "Project Atlas",
    verdict: "no-gain",
    verdictLabel: "No tax gain",
    tone: "warn",
    etr: atlas.etrSurviving,
    annualSavings: atlas.survivingSaving,
    fiveYear: atlas.fiveYearSurviving,
    complexity: "Medium",
    uncertainty: "Medium",
    challenge: atlas.inspector,
    substance: atlas.substance,
    sourceIds: atlas.sourceIds,
    tax: atlas.survivingTax,
    setup: atlas.cost,
  },
  {
    id: "hydra",
    letter: "D",
    name: "Project Hydra",
    verdict: "no-gain",
    verdictLabel: "Risk closed, rate unchanged",
    tone: "warn",
    etr: hydra.etrSurviving,
    annualSavings: hydra.survivingSaving,
    fiveYear: hydra.fiveYearSurviving,
    complexity: "High",
    uncertainty: "Medium",
    rejectedLine: "Moving profit to Berlin without the customers or the code would be rejected. This drawing does not do that.",
    challenge: hydra.inspector,
    substance: hydra.substance,
    sourceIds: hydra.sourceIds,
    tax: hydra.survivingTax,
    setup: hydra.cost,
  },
];

export const currentCard: CardModel = {
  id: "current",
  letter: "Now",
  name: "Nordlys today",
  verdict: "baseline",
  verdictLabel: "Current structure",
  tone: "neutral",
  etr: currentTax / books.profitBeforeTax,
  annualSavings: 0,
  fiveYear: 0,
  complexity: "None",
  uncertainty: "Low",
  challenge: "Nothing has been redesigned. Tax is 25% of the mock profit. An empty company with no staff would be rejected, and it is not on this board.",
  substance: "32 people and the copyright are already in Paris.",
  sourceIds: ["cgi-219"],
  tax: currentTax,
  setup: 0,
};

export function boardCard(id: BoardId) {
  return id === "current" ? currentCard : cards.find((card) => card.id === id)!;
}

export function boardSources(id: BoardId): Source[] {
  const ids = new Set(boardCard(id).sourceIds);
  return sources.filter((source) => ids.has(source.id));
}

export const flowBooks = {
  revenue: books.revenue,
  costs: books.revenue - books.profitBeforeTax,
  profit: books.profitBeforeTax,
};
