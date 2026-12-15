import type { BoardEdge, BoardNode } from "./lab-board";
import { corporateTax } from "./tax-math";
import { BOOKS, baselineCash, baselineTax, type FlowLink } from "./trio";

export type BrickId =
  | "parent"
  | "cii"
  | "depreciation"
  | "merger"
  | "apport"
  | "lbo"
  | "treaty"
  | "vat"
  | "hidden"
  | "residency"
  | "workforce"
  | "abuse"
  | "creditfraud"
  | "andorra";

export type BrickTone = "good" | "warn" | "bad";

export type SimState = {
  active: BrickId[];
  dividends: number;
  ciiSpend: number;
  assetCost: number;
  assetYears: number;
  mergerLatent: number;
  mergerCost: number;
  mergerOps: number;
  mergerDefer: boolean;
  shareValue: number;
  shareCost: number;
  apportEligible: boolean;
  lboPrincipal: number;
  lboRate: number;
  lboYears: number;
  lboPrice: number;
  treatyCountry: string;
  treatyIncome: number;
  foreignTax: number;
  andorraOffence: boolean;
};

export const defaultSim: SimState = {
  active: [],
  dividends: 200_000,
  ciiSpend: 300_000,
  assetCost: 200_000,
  assetYears: 5,
  mergerLatent: 400_000,
  mergerCost: 30_000,
  mergerOps: 50_000,
  mergerDefer: true,
  shareValue: 800_000,
  shareCost: 200_000,
  apportEligible: true,
  lboPrincipal: 2_000_000,
  lboRate: 0.05,
  lboYears: 7,
  lboPrice: 2_000_000,
  treatyCountry: "Allemagne",
  treatyIncome: 500_000,
  foreignTax: 75_000,
  andorraOffence: false,
};

const CII_CAP = 400_000;
const CII_RATE = 0.2;
const QUOTE = 0.05;
const PERSONAL = 0.3;
export const ANDORRA_LOSS = 200_000;
export const ANDORRA_POCKET = 750_000;

export const bricks: { id: BrickId; tone: BrickTone; title: string; note: string; loss?: number; pocket?: number }[] = [
  { id: "parent", tone: "good", title: "Régime mère-fille", note: "Quote-part de 5 % à l'impôt de la holding." },
  { id: "cii", tone: "good", title: "Crédit d'impôt innovation", note: "20 % des dépenses, plafond 400 000 €." },
  { id: "depreciation", tone: "good", title: "Amortissement", note: "Charge de l'année, pas une recette." },
  { id: "merger", tone: "warn", title: "Fusion", note: "Impôt immédiat ou reporté. Des conditions s'appliquent." },
  { id: "apport", tone: "warn", title: "Apport-cession", note: "Report d'impôt personnel, pas une exonération." },
  { id: "lbo", tone: "warn", title: "Acquisition à crédit", note: "L'intérêt économise de l'impôt et coûte du cash." },
  { id: "treaty", tone: "warn", title: "Convention fiscale", note: "Activité réelle. Crédit d'impôt étranger simplifié." },
  { id: "vat", tone: "bad", title: "Carrousel de TVA", note: "La TVA manquante se retrouve chez Camille.", loss: 350_000, pocket: 350_000 },
  { id: "hidden", tone: "bad", title: "Chiffre dissimulé", note: "Elle garde les recettes absentes de la déclaration.", loss: 150_000, pocket: 600_000 },
  { id: "residency", tone: "bad", title: "Fausse résidence", note: "Le revenu du dossier n'est pas imposé où elle vit.", loss: 220_000, pocket: 880_000 },
  { id: "workforce", tone: "bad", title: "Travail dissimulé", note: "Du cash sort des comptes sans déclaration sociale.", loss: 90_000, pocket: 420_000 },
  { id: "abuse", tone: "bad", title: "Abus de biens sociaux", note: "La société paie des dépenses qui sont les siennes.", loss: 75_000, pocket: 310_000 },
  { id: "creditfraud", tone: "bad", title: "Fraude au crédit d'impôt", note: "Un crédit sans dépenses arrive sur son cash.", loss: 180_000, pocket: 180_000 },
  { id: "andorra", tone: "bad", title: "Holding andorrane", note: "Rouge seulement si le dossier fictif contient une infraction." },
];

export function brickMeta(id: BrickId) {
  const found = bricks.find((item) => item.id === id);
  if (!found) throw new Error(id);
  return found;
}

export function priceSim(state: SimState) {
  const on = (id: BrickId) => state.active.includes(id);
  const depreciation = on("depreciation") ? Math.round(state.assetCost / Math.max(state.assetYears, 1)) : 0;
  const interest = on("lbo") ? Math.round(state.lboPrincipal * state.lboRate) : 0;
  const profitAfter = Math.max(0, BOOKS.profit - depreciation);
  const deductible = Math.min(interest, Math.round(profitAfter * BOOKS.interestCap));
  const denied = interest - deductible;
  const cii = on("cii") ? Math.round(Math.min(Math.max(state.ciiSpend, 0), CII_CAP) * CII_RATE) : 0;
  const treatyFrench = on("treaty") ? Math.round(Math.max(state.treatyIncome, 0) * BOOKS.rate) : 0;
  const treatyCredit = on("treaty") ? Math.min(Math.max(state.foreignTax, 0), treatyFrench) : 0;
  const foreignPaid = on("treaty") ? Math.max(state.foreignTax, 0) : 0;
  const taxable = Math.max(0, BOOKS.profit - depreciation - deductible);
  const tax = Math.max(0, corporateTax(taxable, BOOKS.rate) - cii - treatyCredit);
  const mergerCost = on("merger") ? Math.max(state.mergerCost, 0) : 0;
  const mergerOps = on("merger") ? Math.max(state.mergerOps, 0) : 0;
  const latentTax = on("merger") ? Math.round(Math.max(state.mergerLatent, 0) * BOOKS.rate) : 0;
  const mergerNow = on("merger") && !state.mergerDefer ? latentTax : 0;
  const mergerLater = on("merger") && state.mergerDefer ? latentTax : 0;
  const dividends = on("parent") ? Math.max(state.dividends, 0) : 0;
  const holdingTax = Math.round(dividends * QUOTE * BOOKS.rate);
  const holdingTaxFull = Math.round(dividends * BOOKS.rate);
  const gain = on("apport") ? Math.max(0, state.shareValue - state.shareCost) : 0;
  const personalTax = Math.round(gain * PERSONAL);
  const personalDeferred = state.apportEligible ? personalTax : 0;
  const personalDue = state.apportEligible ? 0 : personalTax;
  const repayment = on("lbo") && state.lboYears > 0 ? Math.round(state.lboPrincipal / state.lboYears) : 0;
  const debtLeft = on("lbo") ? Math.max(0, state.lboPrincipal - repayment) : 0;
  const acquisitionGap = on("lbo") ? Math.max(0, state.lboPrice - state.lboPrincipal) : 0;
  const interestShield = Math.round(deductible * BOOKS.rate);
  const cash = BOOKS.profit - interest - tax - foreignPaid - mergerCost - mergerNow - acquisitionGap + mergerOps;
  const red = state.active.filter((id) => {
    if (id === "andorra") return state.andorraOffence;
    return brickMeta(id).tone === "bad";
  });
  const prejudice = red.reduce((sum, id) => sum + (id === "andorra" ? ANDORRA_LOSS : brickMeta(id).loss ?? 0), 0);
  const pocket = red.reduce((sum, id) => sum + (id === "andorra" ? ANDORRA_POCKET : brickMeta(id).pocket ?? 0), 0);
  return {
    depreciation,
    interest,
    deductible,
    denied,
    interestShield,
    netInterestCost: interest - interestShield,
    cii,
    ciiCapped: on("cii") && state.ciiSpend > CII_CAP,
    treatyCredit,
    treatyFrench,
    foreignPaid,
    doubleTaxAvoided: treatyCredit,
    tax,
    holdingTax,
    holdingTaxFull,
    parentGap: holdingTaxFull - holdingTax,
    mergerNow,
    mergerLater,
    mergerCost,
    mergerOps,
    personalTax,
    personalDeferred,
    personalDue,
    repayment,
    debtLeft,
    acquisitionGap,
    cash,
    savings: cash - baselineCash,
    etr: BOOKS.profit === 0 ? 0 : tax / BOOKS.profit,
    prejudice,
    pocket,
    red,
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
    position: { x: 16 + (index % 2) * 230, y: 12 + Math.floor(index / 2) * 140 },
  }));
}

export function simBoard(state: SimState, price: ReturnType<typeof priceSim>) {
  const on = (id: BrickId) => state.active.includes(id);
  const nodes: BoardNode[] = [
    piece("founders", "Fondateurs", "France", "Camille 62 % · Marc 38 %", "Impôt personnel à part", "Hors de l'impôt société", "neutral"),
  ];
  const edges: BoardEdge[] = [];
  if (on("parent")) {
    nodes.push(piece("hold", "Holding française", "Paris", "Détient la société", "Mère-fille", `Impôt ${price.holdingTax.toLocaleString("fr-FR")} €`, "good"));
    edges.push({ id: "fh", source: "founders", target: "hold", label: "parts", sourceHandle: "out", targetHandle: "in" });
    edges.push({ id: "hs", source: "hold", target: "sas", label: "dividendes", sourceHandle: "out", targetHandle: "in" });
  } else {
    edges.push({ id: "fs", source: "founders", target: "sas", label: "parts", sourceHandle: "out", targetHandle: "in" });
  }
  nodes.push(
    piece(
      "sas",
      "Nordlys SAS",
      "Paris",
      "Société opérationnelle",
      "Impôt sur les sociétés 25 %",
      on("cii") ? "Crédit d'innovation déduit" : "Situation de départ",
      on("cii") || on("depreciation") ? "good" : "neutral",
    ),
  );
  nodes.push(piece("customers", "Clients", "France et voisins", "Abonnements", "Chiffre déclaré", "Encaissé à Paris", "neutral"));
  edges.push({ id: "cs", source: "customers", target: "sas", label: "ventes", sourceHandle: "up", targetHandle: "bin" });
  if (on("depreciation")) {
    nodes.push(piece("asset", "Investissement", "Paris", "Bien amortissable", "Linéaire", `${price.depreciation.toLocaleString("fr-FR")} € / an`, "good"));
    edges.push({ id: "as", source: "asset", target: "sas", label: "dotation", sourceHandle: "side-out", targetHandle: "side-in" });
  }
  if (on("merger")) {
    nodes.push(
      piece(
        "fjord",
        "Fjord SAS",
        "Lyon",
        "Société absorbée",
        state.mergerDefer ? "Impôt reporté" : "Impôt immédiat",
        state.mergerDefer ? "À payer plus tard" : "Dû maintenant",
        "warn",
      ),
    );
    edges.push({ id: "ms", source: "fjord", target: "sas", label: "fusion", sourceHandle: "side-out", targetHandle: "side-in" });
  }
  if (on("apport")) {
    nodes.push(
      piece(
        "shares",
        "Titres apportés",
        "France",
        "Plus-value personnelle",
        state.apportEligible ? "Impôt en report" : "Impôt dû",
        "Pas une exonération",
        "warn",
      ),
    );
    edges.push({ id: "ps", source: "founders", target: "shares", label: "apport", sourceHandle: "side-out", targetHandle: "side-in" });
  }
  if (on("lbo")) {
    nodes.push(piece("bank", "Banque", "France", "Prêteur tiers", "Plafond 30 % du résultat", price.denied > 0 ? "Part non déductible" : "Dans le plafond", price.denied > 0 ? "warn" : "good"));
    edges.push({ id: "bs", source: "bank", target: "sas", label: "emprunt", sourceHandle: "side-out", targetHandle: "side-in" });
  }
  if (on("treaty")) {
    nodes.push(piece("foreign", state.treatyCountry, "Activité réelle", "Établissement avec du personnel", "Convention", "Crédit d'impôt simplifié", "warn"));
    edges.push({ id: "ts", source: "foreign", target: "sas", label: "activité", sourceHandle: "side-out", targetHandle: "side-in" });
  }
  if (on("andorra")) {
    const hot = state.andorraOffence;
    nodes.push(
      piece(
        "andorra",
        "Holding andorrane",
        "Andorre",
        hot ? "Sans personnel ni déclaration" : "Substance à examiner",
        hot ? "Infraction dans le dossier fictif" : "Pas illégal en soi",
        hot ? "Préjudice fictif" : "Convention et coopération",
        hot ? "bad" : "warn",
      ),
    );
    edges.push({ id: "an", source: "andorra", target: "sas", label: hot ? "signal" : "à lire", sourceHandle: "side-out", targetHandle: "side-in" });
  }
  if (on("vat")) {
    nodes.push(piece("vat-a", "Société tampon", "Dossier fictif", "Aucune activité propre", "Anomalie de TVA", "Taxe collectée non reversée", "bad"));
    nodes.push(piece("vat-b", "Société relais", "Dossier fictif", "Factures sans livraison", "Anomalie de TVA", "Chaîne incohérente", "bad"));
    edges.push({ id: "va", source: "sas", target: "vat-a", label: "signal", sourceHandle: "side-out", targetHandle: "side-in" });
    edges.push({ id: "vb", source: "vat-a", target: "vat-b", label: "circuit", sourceHandle: "side-out", targetHandle: "side-in" });
  }
  const flags: [BrickId, string, string][] = [
    ["hidden", "Écart d'encaissements", "Recettes constatées > déclarées"],
    ["residency", "Résidence contredite", "Déclarée ici, vécue ailleurs"],
    ["workforce", "Effectif absent", "Travail sans déclaration sociale"],
    ["abuse", "Dépenses personnelles", "Payées par la société"],
    ["creditfraud", "Crédit sans dépenses", "Demande non justifiée"],
  ];
  for (const [id, title, effect] of flags) {
    if (!on(id)) continue;
    nodes.push(piece(id, title, "Dossier fictif", "Constat d'enquête", "Préjudice fictif", effect, "bad"));
    edges.push({ id: `f-${id}`, source: "sas", target: id, label: "signal", sourceHandle: "side-out", targetHandle: "side-in" });
  }
  return { nodes: place(nodes), edges };
}

export function simLinks(price: ReturnType<typeof priceSim>): FlowLink[] {
  const cash = Math.max(0, BOOKS.profit - price.interest - price.tax - price.foreignPaid - price.mergerCost - price.mergerNow);
  return [
    { source: "Chiffre d'affaires", target: "Charges", value: BOOKS.revenue - BOOKS.profit },
    { source: "Chiffre d'affaires", target: "Impôt société", value: price.tax },
    { source: "Chiffre d'affaires", target: "Impôt de fusion", value: price.mergerNow },
    { source: "Chiffre d'affaires", target: "Intérêts", value: price.interest },
    { source: "Chiffre d'affaires", target: "Impôt étranger", value: price.foreignPaid },
    { source: "Chiffre d'affaires", target: "Coût de fusion", value: price.mergerCost },
    { source: "Chiffre d'affaires", target: "Trésorerie", value: cash },
  ].filter((link) => link.value > 0);
}

export function investigator(state: SimState, price: ReturnType<typeof priceSim>) {
  if (price.red.length === 0) {
    return "Aucun signal. Une société à l'étranger, une convention ou une dette bancaire ne forment pas un dossier.";
  }
  const lines: string[] = [];
  if (price.red.includes("vat")) lines.push("La TVA collectée ne revient pas, sur des sociétés du dossier qui ne livrent rien.");
  if (price.red.includes("hidden")) lines.push("Les encaissements dépassent le chiffre déclaré.");
  if (price.red.includes("residency")) lines.push("La résidence fiscale déclarée ne colle pas à la présence réelle.");
  if (price.red.includes("workforce")) lines.push("Des gens travaillent sans ligne correspondante dans les déclarations sociales.");
  if (price.red.includes("abuse")) lines.push("Des dépenses personnelles sont dans les comptes de la société.");
  if (price.red.includes("creditfraud")) lines.push("Un crédit d'impôt figure au dossier sans les dépenses qui le justifieraient.");
  if (price.red.includes("andorra")) {
    lines.push("La holding andorrane du dossier n'a ni personnel, ni locaux, ni déclaration. Détenir une société en Andorre n'est pas, à lui seul, une infraction.");
  }
  lines.push("Ce cash est chez Camille dans le dossier. Le préjudice est la perte du Trésor. La suite est un redressement, des pénalités, et éventuellement des poursuites.");
  return lines.join(" ");
}

export const CEO_SALARY = 180_000;

export type Score = {
  revenue: number;
  ebitda: number;
  tax: number;
  etr: number;
  net: number;
  cash: number;
  ceo: number;
  prejudice: number;
};

export function scoreOf(state: SimState, price: ReturnType<typeof priceSim>): Score {
  const ebitda = BOOKS.profit + price.mergerOps;
  const beforeTax = ebitda - price.depreciation - price.interest - price.mergerCost;
  const net = beforeTax - price.tax - price.foreignPaid - price.mergerNow;
  const apportCash = state.active.includes("apport") ? Math.max(0, state.shareValue - price.personalDue) : 0;
  return {
    revenue: BOOKS.revenue,
    ebitda,
    tax: price.tax,
    etr: ebitda === 0 ? 0 : price.tax / ebitda,
    net,
    cash: price.cash,
    ceo: CEO_SALARY + apportCash + price.pocket,
    prejudice: price.prejudice,
  };
}

export const baselineScore: Score = {
  revenue: BOOKS.revenue,
  ebitda: BOOKS.profit,
  tax: baselineTax,
  etr: BOOKS.rate,
  net: baselineCash,
  cash: baselineCash,
  ceo: CEO_SALARY,
  prejudice: 0,
};

export { baselineCash, baselineTax };
