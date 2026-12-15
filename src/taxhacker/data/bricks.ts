import { corporateTax } from "./tax-math";
import { BOOKS, type FlowLink } from "./trio";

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

export const SALARY = 180_000;
const EMPLOYER = 0.45;
const EMPLOYEE = 0.22;
const SALARY_TAX = 0.3;
const IS = BOOKS.rate;
const PFU = 0.3;
const VAT = 0.2;
const CII_CAP = 400_000;
const CII_RATE = 0.2;
const QUOTE = 0.05;

export const bricks: { id: BrickId; tone: BrickTone; title: string }[] = [
  { id: "parent", tone: "good", title: "Régime mère-fille" },
  { id: "cii", tone: "good", title: "Crédit d'impôt innovation" },
  { id: "depreciation", tone: "good", title: "Amortissement" },
  { id: "merger", tone: "warn", title: "Fusion" },
  { id: "apport", tone: "warn", title: "Apport-cession" },
  { id: "lbo", tone: "warn", title: "Acquisition à crédit" },
  { id: "treaty", tone: "warn", title: "Convention fiscale" },
  { id: "vat", tone: "bad", title: "Carrousel de TVA" },
  { id: "hidden", tone: "bad", title: "Chiffre dissimulé" },
  { id: "residency", tone: "bad", title: "Fausse résidence" },
  { id: "workforce", tone: "bad", title: "Travail dissimulé" },
  { id: "abuse", tone: "bad", title: "Abus de biens sociaux" },
  { id: "creditfraud", tone: "bad", title: "Fraude au crédit d'impôt" },
  { id: "andorra", tone: "bad", title: "Holding andorrane" },
];

export type Statement = {
  revenue: number;
  opex: number;
  salary: number;
  employerSocial: number;
  employeeSocial: number;
  salaryTax: number;
  netSalary: number;
  depreciation: number;
  interest: number;
  deductible: number;
  denied: number;
  repayment: number;
  debtLeft: number;
  gap: number;
  mergerCost: number;
  mergerOps: number;
  mergerNow: number;
  mergerLater: number;
  ebitda: number;
  taxable: number;
  corporateTax: number;
  cii: number;
  foreignTax: number;
  treatyCredit: number;
  holdingTax: number;
  dividends: number;
  holdingKept: number;
  assetSpend: number;
  netProfit: number;
  companyCash: number;
  apportCash: number;
  apportTaxDue: number;
  apportDeferred: number;
  founderIncome: number;
  founderWealth: number;
  vat: number;
  social: number;
  personalTax: number;
  government: number;
};

export type Finding = {
  id: BrickId;
  apparent: number;
  undeclared: number;
  unpaid: number;
  diverted: number;
  prejudice: number;
  text: string;
};

const BASE_OPEX = BOOKS.revenue - SALARY - Math.round(SALARY * EMPLOYER) - BOOKS.profit;

export function simulate(state: SimState): Statement {
  const on = (id: BrickId) => state.active.includes(id);
  const salary = SALARY;
  const employerSocial = Math.round(salary * EMPLOYER);
  const employeeSocial = Math.round(salary * EMPLOYEE);
  const salaryTax = Math.round((salary - employeeSocial) * SALARY_TAX);
  const netSalary = salary - employeeSocial - salaryTax;
  const depreciation = on("depreciation") ? Math.round(state.assetCost / Math.max(state.assetYears, 1)) : 0;
  const assetSpend = on("depreciation") ? Math.max(state.assetCost, 0) : 0;
  const interest = on("lbo") ? Math.round(state.lboPrincipal * state.lboRate) : 0;
  const ebitdaPreview = BOOKS.revenue - (BASE_OPEX - (on("merger") ? Math.max(state.mergerOps, 0) : 0)) - salary - employerSocial;
  const deductible = Math.min(interest, Math.round(Math.max(ebitdaPreview - depreciation, 0) * BOOKS.interestCap));
  const denied = interest - deductible;
  const mergerOps = on("merger") ? Math.max(state.mergerOps, 0) : 0;
  const mergerCost = on("merger") ? Math.max(state.mergerCost, 0) : 0;
  const opex = BASE_OPEX - mergerOps;
  const ebitda = BOOKS.revenue - opex - salary - employerSocial;
  const taxable = Math.max(0, ebitda - depreciation - deductible - mergerCost);
  const cii = on("cii") ? Math.round(Math.min(Math.max(state.ciiSpend, 0), CII_CAP) * CII_RATE) : 0;
  const treatyFrench = on("treaty") ? Math.round(Math.max(state.treatyIncome, 0) * IS) : 0;
  const foreignTax = on("treaty") ? Math.max(state.foreignTax, 0) : 0;
  const treatyCredit = on("treaty") ? Math.min(foreignTax, treatyFrench) : 0;
  const corporate = Math.max(0, corporateTax(taxable, IS) - cii - treatyCredit);
  const latent = on("merger") ? Math.round(Math.max(state.mergerLatent, 0) * IS) : 0;
  const mergerNow = on("merger") && !state.mergerDefer ? latent : 0;
  const mergerLater = on("merger") && state.mergerDefer ? latent : 0;
  const pbt = ebitda - depreciation - interest - mergerCost;
  const netProfit = pbt - corporate - mergerNow - foreignTax;
  const repayment = on("lbo") && state.lboYears > 0 ? Math.round(state.lboPrincipal / state.lboYears) : 0;
  const debtLeft = on("lbo") ? Math.max(0, state.lboPrincipal - repayment) : 0;
  const gap = on("lbo") ? Math.max(0, state.lboPrice - state.lboPrincipal) : 0;
  const cashBeforeDividend = netProfit + depreciation - assetSpend - repayment - gap;
  const dividends = on("parent") ? Math.min(Math.max(state.dividends, 0), Math.max(cashBeforeDividend, 0)) : 0;
  const holdingTax = Math.round(dividends * QUOTE * IS);
  const holdingKept = dividends - holdingTax;
  const companyCash = cashBeforeDividend - dividends;
  const gain = on("apport") ? Math.max(0, state.shareValue - state.shareCost) : 0;
  const apportTax = Math.round(gain * PFU);
  const apportTaxDue = on("apport") && !state.apportEligible ? apportTax : 0;
  const apportDeferred = on("apport") && state.apportEligible ? apportTax : 0;
  const apportCash = on("apport") ? Math.max(state.shareValue, 0) - apportTaxDue : 0;
  const founderIncome = netSalary + apportCash;
  const founderWealth = netSalary + holdingKept - apportDeferred;
  const vat = Math.round(BOOKS.revenue * VAT);
  const social = employerSocial + employeeSocial;
  const personalTax = salaryTax + apportTaxDue;
  const government = corporate + mergerNow + holdingTax + foreignTax + personalTax + social + vat;
  return {
    revenue: BOOKS.revenue,
    opex,
    salary,
    employerSocial,
    employeeSocial,
    salaryTax,
    netSalary,
    depreciation,
    interest,
    deductible,
    denied,
    repayment,
    debtLeft,
    gap,
    mergerCost,
    mergerOps,
    mergerNow,
    mergerLater,
    ebitda,
    taxable,
    corporateTax: corporate,
    cii,
    foreignTax,
    treatyCredit,
    holdingTax,
    dividends,
    holdingKept,
    assetSpend,
    netProfit,
    companyCash,
    apportCash,
    apportTaxDue,
    apportDeferred,
    founderIncome,
    founderWealth,
    vat,
    social,
    personalTax,
    government,
  };
}

export const baseline = simulate(defaultSim);

export function without(state: SimState, id: BrickId): SimState {
  return { ...state, active: state.active.filter((item) => item !== id) };
}

export function flowOf(row: Statement, pocket = 0): FlowLink[] {
  return [
    { source: "Chiffre d'affaires", target: "Charges", value: row.opex },
    { source: "Chiffre d'affaires", target: "Camille", value: row.netSalary },
    { source: "Chiffre d'affaires", target: "Cotisations", value: row.social },
    { source: "Chiffre d'affaires", target: "Impôt salaire", value: row.salaryTax },
    { source: "Chiffre d'affaires", target: "Impôt société", value: row.corporateTax + row.mergerNow + row.holdingTax },
    { source: "Chiffre d'affaires", target: "Impôt étranger", value: row.foreignTax },
    { source: "Chiffre d'affaires", target: "Intérêts", value: row.interest },
    { source: "Chiffre d'affaires", target: "Remboursement", value: row.repayment + row.gap },
    { source: "Chiffre d'affaires", target: "Investissement", value: row.assetSpend },
    { source: "Chiffre d'affaires", target: "Coût de fusion", value: row.mergerCost },
    { source: "Chiffre d'affaires", target: "Holding", value: row.holdingKept },
    { source: "Chiffre d'affaires", target: "Trésorerie", value: Math.max(row.companyCash, 0) },
    { source: "Hors déclaration", target: "Camille", value: pocket },
  ].filter((link) => link.value > 0);
}

/** Fictional file: a year of personal living paid by the Andorra company. */
export const ANDORRA_LIFE = 1_800_000;

export function findings(state: SimState): Finding[] {
  const on = (id: BrickId) => state.active.includes(id);
  const rows: Finding[] = [];
  if (on("vat")) {
    rows.push({
      id: "vat",
      apparent: 350_000,
      undeclared: 0,
      unpaid: 350_000,
      diverted: 0,
      prejudice: 350_000,
      text: "Le dossier montre 350 000 € de TVA collectée qui n'est pas reversée. Le même montant apparaît chez Camille. Rien n'est ajouté au bénéfice déclaré.",
    });
  }
  if (on("hidden")) {
    rows.push({
      id: "hidden",
      apparent: 600_000,
      undeclared: 600_000,
      unpaid: 150_000,
      diverted: 0,
      prejudice: 150_000,
      text: "600 000 € d'encaissements ne sont pas dans le chiffre déclaré. L'impôt manquant du dossier est 150 000 €.",
    });
  }
  if (on("residency")) {
    rows.push({
      id: "residency",
      apparent: 220_000,
      undeclared: 880_000,
      unpaid: 220_000,
      diverted: 0,
      prejudice: 220_000,
      text: "880 000 € de revenus sont rattachés à une résidence contredite par les faits. L'impôt non payé du dossier est 220 000 €.",
    });
  }
  if (on("workforce")) {
    rows.push({
      id: "workforce",
      apparent: 0,
      undeclared: 420_000,
      unpaid: 90_000,
      diverted: 420_000,
      prejudice: 90_000,
      text: "420 000 € sortent des comptes sans déclaration sociale. Les cotisations manquantes du dossier sont 90 000 €.",
    });
  }
  if (on("abuse")) {
    rows.push({
      id: "abuse",
      apparent: 310_000,
      undeclared: 0,
      unpaid: 75_000,
      diverted: 310_000,
      prejudice: 75_000,
      text: "310 000 € de dépenses personnelles sont payées par la société. Le préjudice fictif retenu est 75 000 €.",
    });
  }
  if (on("creditfraud")) {
    rows.push({
      id: "creditfraud",
      apparent: 180_000,
      undeclared: 0,
      unpaid: 180_000,
      diverted: 0,
      prejudice: 180_000,
      text: "Un crédit de 180 000 € est dans le dossier sans les dépenses qui le justifieraient.",
    });
  }
  if (on("andorra")) {
    rows.push({
      id: "andorra",
      apparent: ANDORRA_LIFE,
      undeclared: ANDORRA_LIFE,
      unpaid: 450_000,
      diverted: ANDORRA_LIFE,
      prejudice: 450_000,
      text: "Camille fait passer sa vie sur la holding. 1 800 000 € de dépenses personnelles sont payées par la société. Détenir une société en Andorre n'est pas, à lui seul, une infraction.",
    });
  }
  return rows;
}

export function findingTotals(rows: Finding[]) {
  return rows.reduce(
    (sum, row) => ({
      apparent: sum.apparent + row.apparent,
      undeclared: sum.undeclared + row.undeclared,
      unpaid: sum.unpaid + row.unpaid,
      diverted: sum.diverted + row.diverted,
      prejudice: sum.prejudice + row.prejudice,
    }),
    { apparent: 0, undeclared: 0, unpaid: 0, diverted: 0, prejudice: 0 },
  );
}

/** What the fictional file places with the person. Apparent and diverted are the same euros when both are set. */
export function fraudsterPocket(rows: Finding[]) {
  return rows.reduce((sum, row) => sum + (row.apparent > 0 ? row.apparent : row.diverted), 0);
}
