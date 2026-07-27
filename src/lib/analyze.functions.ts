import { createServerFn } from "@tanstack/react-start";
import { getRequest, setResponseHeader } from "@tanstack/react-start/server";
import { generateText, Output, NoObjectGeneratedError } from "ai";
import { z } from "zod";

import { collectDomainSignals, type DomainSignals } from "./domain-intel.server";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const AgentReport = z.object({
  score: z.number(),
  summary: z.string(),
  findings: z.array(z.string()),
});

const AnalysisSchema = z.object({
  overallScore: z.number(),
  recommendation: z.enum(["Strong Buy", "Buy", "Hold", "Avoid", "Strong Avoid"]),
  headline: z.string(),
  executiveSummary: z.string(),
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  risks: z.array(z.string()),
  opportunities: z.array(z.string()),
  suggestedIndustries: z.array(z.string()),
  estimatedValueUsd: z.object({
    low: z.number(),
    high: z.number(),
    reasoning: z.string(),
  }),
  agents: z.object({
    registration: AgentReport,
    history: AgentReport,
    seo: AgentReport,
    security: AgentReport,
    brand: AgentReport,
    technical: AgentReport,
    valuation: AgentReport,
  }),
  timeline: z.array(z.object({ year: z.number(), event: z.string() })),
});

export type Analysis = z.infer<typeof AnalysisSchema>;
export type AnalysisResult = {
  signals: DomainSignals;
  analysis: Analysis;
  creditsRemaining?: number;
  searchCount?: number;
  isAdmin?: boolean;
};


function buildPrompt(signals: DomainSignals) {
  return [
    `You are a senior domain-investment analyst. Analyze the domain "${signals.domain}" using ONLY the signals below plus general knowledge about naming, branding, and web infrastructure. Where a data source is missing (e.g. WHOIS, backlinks), reason cautiously and reflect that uncertainty in your scores.`,
    "",
    "Signals (JSON):",
    "```json",
    JSON.stringify(signals, null, 2),
    "```",
    "",
    "Scoring rubric (0-100). Be discriminating — most domains are 40-70.",
    "- registration: infrastructure legitimacy (DNS, NS, MX presence, DNSSEC)",
    "- history: length and continuity of Wayback timeline; earlier first snapshot = higher",
    "- seo: inferred from reachability, content quality, structured HTML",
    "- security: HTTPS, HSTS, CSP, other security headers, no obvious spam/malware signals",
    "- brand: name memorability, length, pronounceability, TLD strength (.com > others)",
    "- technical: server stack, CDN hints, redirect health",
    "- valuation: commercial potential",
    "",
    "For estimatedValueUsd give a realistic aftermarket range in USD. Findings should be concise bullets (max ~12 words each). Provide 3-8 items per array. Timeline should be 3-6 key events derived from Wayback years and inferred purpose changes.",
  ].join("\n");
}

async function runAnalysis(domain: string): Promise<AnalysisResult> {
  const key = process.env.LOVABLE_API_KEY;
  if (!key) throw new Error("LOVABLE_API_KEY not configured");

  const signals = await collectDomainSignals(domain);
  const gateway = createLovableAiGatewayProvider(key, { structuredOutputs: true });
  const model = gateway("openai/gpt-5.5");

  try {
    const { output } = await generateText({
      model,
      output: Output.object({ schema: AnalysisSchema }),
      prompt: buildPrompt(signals),
    });
    return { signals, analysis: output };
  } catch (error) {
    if (NoObjectGeneratedError.isInstance(error)) {
      try {
        const parsed = JSON.parse(error.text ?? "{}");
        return { signals, analysis: AnalysisSchema.parse(parsed) };
      } catch {
        /* fall through */
      }
    }
    throw error;
  }
}

const PREVIEW_COOKIE = "domainiq_preview_used";

/** Anonymous single-shot preview. Cookie-gated (30 days). */
export const analyzeDomainPreview = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z.object({ domain: z.string().min(3).max(253) }).parse(input),
  )
  .handler(async ({ data }): Promise<AnalysisResult> => {
    const req = getRequest();
    const cookieHeader = req?.headers.get("cookie") ?? "";
    if (cookieHeader.includes(`${PREVIEW_COOKIE}=1`)) {
      throw new Error(
        "Free preview already used. Please sign up to continue analyzing domains.",
      );
    }
    const result = await runAnalysis(data.domain);
    setResponseHeader(
      "Set-Cookie",
      `${PREVIEW_COOKIE}=1; Path=/; Max-Age=2592000; SameSite=Lax; Secure; HttpOnly`,
    );
    return result;
  });

/** Authenticated analysis. Consumes 1 credit (or unlimited for admins). */
export const analyzeDomain = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ domain: z.string().min(3).max(253) }).parse(input),
  )
  .handler(async ({ data, context }): Promise<AnalysisResult> => {
    // Atomically debit credit before running analysis (RPC also checks status).
    const { data: remaining, error: rpcError } = await context.supabase.rpc(
      "consume_credit",
      { _domain: data.domain },
    );
    if (rpcError) {
      const msg = rpcError.message ?? "";
      if (msg.includes("payment_required")) throw new Error("PAYMENT_REQUIRED");
      if (msg.includes("insufficient_credits")) throw new Error("INSUFFICIENT_CREDITS");
      throw new Error(rpcError.message);
    }
    const normalized = data.domain.trim().toLowerCase();
    const [result, countRes] = await Promise.all([
      runAnalysis(data.domain),
      context.supabase
        .from("domain_searches")
        .select("search_count")
        .eq("user_id", context.userId)
        .eq("domain", normalized)
        .maybeSingle(),
    ]);
    return {
      ...result,
      creditsRemaining: remaining as number,
      searchCount: countRes.data?.search_count ?? 1,
      isAdmin: (remaining as number) === 999999,
    };
  });

/** Lightweight account snapshot used to gate the analyze button. */
export const getAnalyzeAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [profileRes, rolesRes] = await Promise.all([
      context.supabase
        .from("profiles")
        .select("credits, status, email")
        .eq("user_id", context.userId)
        .maybeSingle(),
      context.supabase.from("user_roles").select("role").eq("user_id", context.userId),
    ]);
    const roles = (rolesRes.data ?? []).map((r) => r.role as string);
    return {
      email: profileRes.data?.email ?? null,
      credits: profileRes.data?.credits ?? 0,
      status: profileRes.data?.status ?? "pending_payment",
      isAdmin: roles.includes("admin"),
    };
  });


export const chatAboutDomain = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        report: z.unknown(),
        history: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string() })),
        message: z.string().min(1),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("LOVABLE_API_KEY not configured");
    const gateway = createLovableAiGatewayProvider(key);
    const model = gateway("openai/gpt-5.5");

    const { text } = await generateText({
      model,
      messages: [
        {
          role: "system",
          content: `You are DomainIQ, an AI domain-investment advisor. Answer the user's questions about the following analysis. Be concise, specific, and cite the numbers from the report. Report JSON:\n\n${JSON.stringify(data.report).slice(0, 12000)}`,
        },
        ...data.history,
        { role: "user", content: data.message },
      ],
    });
    return { text };
  });
