# TaxHacker

Standalone Next.js hackathon POC: tax-intelligence copilot for European finance teams (sample company Nordlys SAS). English UI. No database. Demo works with empty env.

This is **not** the BoostAI Consulting marketing site. Agency homepage stays on [Raph13009/codeBase3](https://github.com/Raph13009/codeBase3).

## Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## 3-minute demo

1. Overview — Nordlys SAS sample ledger.
2. Run **Hacker**, then **Inspector**, then **CFO**. Each returns structured JSON.
3. Tax Frontier — euros vs audit risk.
4. Knowledge explorer — try “Is CIR compatible with expired JEI?”
5. Marketplace — drop a CSV (session only). Other connectors stay **Demo**.
6. Automations — Monday 08:00 Europe/Paris.

Nothing in the product is tax advice. Agents refuse concealment, fake invoices, and PE workarounds.

## Optional credentials

Copy `.env.example`. Demo works with every variable empty.

| Variable | Effect if set |
| --- | --- |
| `TAXHACKER_LLM=1` + `OPENAI_API_KEY` | Agent run may rewrite the mock JSON via OpenAI. Falls back to mock on error. |
| `TAXHACKER_LLM_MODEL` | OpenAI model id (default `gpt-4o-mini`). |
| `APIFY_TOKEN` | Flagged in Settings. Not used for scraping in this POC. |

## Layout

| Path | What |
| --- | --- |
| `src/app/(app)/` | App routes at `/` |
| `src/app/api/` | Bootstrap, agent run, knowledge, upload |
| `src/taxhacker/` | Types, seed, UI |
