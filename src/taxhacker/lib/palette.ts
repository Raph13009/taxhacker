/**
 * Chart and canvas colours for the TaxHacker identity.
 * Mirrors the tokens in src/app/globals.css for libraries that cannot read CSS
 * variables (ECharts, React Flow props). Change both places together.
 */
export const PALETTE = {
  ink: "#0a0a0a", // foreground: text, outlines, main series
  muted: "#55554f", // muted-foreground: axis labels, secondary text
  grid: "#dcdcd5", // light rules behind data
  paper: "#fafaf7", // background
  card: "#ffffff", // card
  neutral: "#b9b9b0", // chart-2: comparison series, costs
  accent: "#d4ff3a", // primary: highlight only
  success: "#138a3f", // savings, cash kept, lawful
  warning: "#c27400", // tax paid, uncertain
  danger: "#e8401f", // red flags, losses
} as const;
