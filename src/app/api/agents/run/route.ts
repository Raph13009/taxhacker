import { freshRun } from "@/taxhacker/data/agents";
import { llmAvailable } from "@/taxhacker/data/bootstrap";
import { getSeed } from "@/taxhacker/data/seed";
import { groundFindings } from "@/lib/grounding";
import { persistAgentRun } from "@/lib/data/company-data";
import type { AgentFinding, AgentId } from "@/taxhacker/data/types";

export const dynamic = "force-dynamic";

const AGENTS: AgentId[] = ["hacker", "inspector", "cfo"];

const RISKS = ["low", "medium", "high"] as const;
const STATUSES = ["identified", "needs-evidence", "ready", "dismissed"] as const;

const SYSTEM = `You are TaxHacker, an agent that supports French finance teams with LEGAL tax optimisation only.
You receive (1) a draft agent run for a company and (2) KNOWLEDGE: structured tax rules retrieved from official French sources (BOFiP, CGI), grouped by finding id.
Your job: rewrite each finding so it is grounded in that knowledge.
Hard rules:
- Use ONLY the provided rules for legal claims. Never invent articles, rates, thresholds or conditions. If the knowledge does not cover a point, say it must be verified.
- Keep every finding id and every estimatedImpactEur exactly as given. Do not add or remove findings.
- If a rule shows a condition the company file does not yet meet (missing evidence, wrong activity, cumulation limit), lower confidence, raise risk if warranted, set status "needs-evidence", and put the missing item in nextAction.
- Never raise confidence above the draft value, and never set status "ready" unless the draft already is "ready" and no rule contradicts it.
- legalBasis: cite the precise legalRef values of the rules you rely on.
- evidence: keep the draft's document/ledger evidence and add up to 3 entries {"type":"knowledge","ref":"<rule id>","excerpt":"<short paraphrase of the rule>"} using ONLY rule ids provided.
- Write title, summary and nextAction as the final text a finance team will read: direct, concrete, in English. Never mention "draft", "knowledge", "retrieved rules" or the prompt itself; cite the law (e.g. "CGI art. 244 quater B") instead. Say plainly what is missing or must be verified.
- Never suggest fraud, concealment, fake documents or artificial structures.
Return your answer by calling the submit_run tool.`;

const SUBMIT_TOOL = {
  name: "submit_run",
  description: "Submit the grounded agent run.",
  input_schema: {
    type: "object",
    required: ["headline", "findings"],
    properties: {
      headline: { type: "string" },
      findings: {
        type: "array",
        items: {
          type: "object",
          required: ["id", "title", "summary", "legalBasis", "confidence", "risk", "status", "evidence", "nextAction"],
          properties: {
            id: { type: "string" },
            title: { type: "string" },
            summary: { type: "string" },
            legalBasis: { type: "string" },
            confidence: { type: "number" },
            risk: { type: "string", enum: ["low", "medium", "high"] },
            status: { type: "string", enum: ["identified", "needs-evidence", "ready", "dismissed"] },
            nextAction: { type: "string" },
            evidence: {
              type: "array",
              items: {
                type: "object",
                required: ["type", "ref", "excerpt"],
                properties: {
                  type: { type: "string", enum: ["document", "knowledge", "ledger"] },
                  ref: { type: "string" },
                  excerpt: { type: "string" },
                },
              },
            },
          },
        },
      },
    },
  },
};

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { agent?: string };
  const agent = AGENTS.includes(body.agent as AgentId) ? (body.agent as AgentId) : "hacker";
  const mode = llmAvailable() ? "llm" : "mock";

  if (mode === "llm") {
    try {
      const seeded = freshRun(agent, "llm");
      let grounding: Awaited<ReturnType<typeof groundFindings>> = {};
      try {
        grounding = await groundFindings(agent, seeded.findings);
      } catch (e) {
        console.error("[agents/run] grounding failed, continuing ungrounded:", e);
      }
      const grounded = Object.keys(grounding).length > 0;
      const { company } = getSeed();

      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "x-api-key": process.env.ANTHROPIC_API_KEY || "",
          "anthropic-version": "2023-06-01",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          model: process.env.TAXHACKER_LLM_MODEL || "claude-haiku-5-5",
          max_tokens: 4000,
          system: SYSTEM,
          tools: [SUBMIT_TOOL],
          tool_choice: { type: "tool", name: "submit_run" },
          messages: [
            {
              role: "user",
              content: JSON.stringify({
                agent,
                company: { name: company.name, sector: company.sector, employees: company.employees, regime: company.regime, jeiUntil: company.jeiUntil, fy: company.fy },
                draftRun: { headline: seeded.headline, findings: seeded.findings },
                knowledge: grounding,
              }),
            },
          ],
        }),
      });
      if (!res.ok) console.error("[agents/run] Anthropic", res.status, (await res.text()).slice(0, 300));
      if (res.ok) {
        const payload = (await res.json()) as { content?: { type: string; input?: unknown }[] };
        const parsed = (payload.content?.find((c) => c.type === "tool_use")?.input ?? {}) as {
          headline?: string;
          findings?: Partial<AgentFinding>[];
        };
        const known = new Set(Object.values(grounding).flat().map((r) => r.id));
        const findings = seeded.findings.map((draft) => {
          const p = parsed.findings?.find((f) => f.id === draft.id);
          if (!p) return draft;
          const evidence = Array.isArray(p.evidence)
            ? p.evidence.filter((e) => e && (e.type !== "knowledge" || known.has(e.ref))).slice(0, 8)
            : draft.evidence;
          return {
            ...draft,
            title: typeof p.title === "string" ? p.title : draft.title,
            summary: typeof p.summary === "string" ? p.summary : draft.summary,
            legalBasis: typeof p.legalBasis === "string" ? p.legalBasis : draft.legalBasis,
            nextAction: typeof p.nextAction === "string" ? p.nextAction : draft.nextAction,
            confidence: typeof p.confidence === "number" ? Math.min(draft.confidence, Math.max(0, p.confidence)) : draft.confidence,
            risk: RISKS.includes(p.risk as (typeof RISKS)[number]) ? (p.risk as AgentFinding["risk"]) : draft.risk,
            // the model can downgrade a status, never promote one to "ready"
            status:
              STATUSES.includes(p.status as (typeof STATUSES)[number]) && (p.status !== "ready" || draft.status === "ready")
                ? (p.status as AgentFinding["status"])
                : draft.status,
            evidence: evidence.length ? evidence : draft.evidence,
            estimatedImpactEur: draft.estimatedImpactEur,
            notTaxAdvice: true as const,
          };
        });
        const result = {
          ...seeded,
          headline: parsed.headline || seeded.headline,
          findings,
          mode: "llm" as const,
          grounded,
          sources: Object.values(grounding).flat().map((r) => ({ id: r.id, scheme: r.scheme, legalRef: r.legalRef, url: r.url })),
        };
        await persistAgentRun(result);
        return Response.json(result);
      }
    } catch (e) {
      console.error("[agents/run] LLM path failed, falling back to mock:", e);
    }
  }

  await new Promise((r) => setTimeout(r, 420));
  const mock = freshRun(agent, "mock");
  await persistAgentRun(mock);
  return Response.json(mock);
}
