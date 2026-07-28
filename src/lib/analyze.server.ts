import { generateText, NoObjectGeneratedError, Output } from "ai";
import { z } from "zod";

import { createLovableAiGatewayProvider } from "./ai-gateway.server";
import { collectDomainSignals, type DomainSignals } from "./domain-intel.server";

const AgentReportSchema = z.object({
  score: z.number(),
  summary: z.string(),
  findings: z.array(z.string()),
});

export const AnalysisSchema = z.object({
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
    registration: AgentReportSchema,
    history: AgentReportSchema,
    seo: AgentReportSchema,
    security: AgentReportSchema,
    brand: AgentReportSchema,
    technical: AgentReportSchema,
    valuation: AgentReportSchema,
  }),
  timeline: z.array(z.object({ year: z.number(), event: z.string() })),
});

export const DomainInputSchema = z.object({ domain: z.string().min(3).max(253) });

export type Analysis = z.infer<typeof AnalysisSchema>;
export type AnalysisResult = {
  signals: DomainSignals;
  analysis: Analysis;
  creditsRemaining?: number;
  searchCount?: number;
  isAdmin?: boolean;
};

function clampScore(score: number) {
  return Math.max(1, Math.min(100, Math.round(score)));
}

function normalizeDomain(rawDomain: string) {
  return rawDomain
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "");
}

function domainParts(domain: string) {
  const parts = domain.split(".").filter(Boolean);
  const tld = parts.length > 1 ? parts[parts.length - 1] : "";
  const name = parts.length > 1 ? parts.slice(0, -1).join("") : domain;
  return { name, tld };
}

function buildPrompt(signals: DomainSignals) {
  return [
    `You are a senior domain-investment analyst. Analyze the domain "${signals.domain}" using only the supplied due-diligence signals plus general naming, branding, SEO, security, and valuation knowledge. Be cautious where a data source is sparse or unavailable.`,
    "",
    "Signals (JSON):",
    "```json",
    JSON.stringify(signals, null, 2),
    "```",
    "",
    "Scoring rubric (0-100). Be discriminating — most domains are 40-70.",
    "- registration: infrastructure legitimacy and domain setup maturity",
    "- history: length and continuity of public web presence",
    "- seo: public discoverability and content quality indicators",
    "- security: HTTPS, transport security, browser protection headers, and reputation risks",
    "- brand: memorability, length, pronunciation, category clarity, and TLD strength",
    "- technical: reachability, redirect health, server/CDN signals, and implementation quality",
    "- valuation: realistic commercial potential and aftermarket fit",
    "",
    "For estimatedValueUsd give a realistic aftermarket range in USD. Findings should be concise bullets (max ~12 words each). Provide 3-8 items per array. Timeline should be 3-6 key public lifecycle events.",
  ].join("\n");
}

function fallbackAnalysis(signals: DomainSignals): Analysis {
  const domain = normalizeDomain(signals.domain);
  const { name, tld } = domainParts(domain);
  const lengthScore = name.length <= 8 ? 84 : name.length <= 12 ? 72 : name.length <= 18 ? 56 : 40;
  const tldScore = tld === "com" ? 90 : ["ai", "app", "io", "co", "net", "org"].includes(tld) ? 72 : 52;
  const registrationScore = clampScore(
    35 + signals.dns.a.length * 10 + signals.dns.ns.length * 5 + signals.dns.mx.length * 4 + (signals.dns.dnssec ? 12 : 0),
  );
  const historyScore = clampScore(35 + (signals.wayback.totalYearsIndexed ?? 0) * 5);
  const securityScore = clampScore(
    35 + (signals.tls.hasHttps ? 24 : 0) + (signals.tls.hstsEnabled ? 14 : 0) +
      Object.values(signals.http.securityHeaders ?? {}).filter(Boolean).length * 5,
  );
  const seoScore = clampScore(
    35 + (signals.http.reachable ? 18 : 0) + (signals.http.title ? 12 : 0) + (signals.http.excerpt ? 10 : 0) +
      Math.min(15, (signals.wayback.totalYearsIndexed ?? 0) * 2),
  );
  const brandScore = clampScore((lengthScore + tldScore) / 2 + (/^[a-z0-9-]+$/.test(name) ? 8 : 0));
  const technicalScore = clampScore(
    35 + (signals.http.reachable ? 20 : 0) + (signals.http.redirected ? 8 : 0) +
      (signals.http.server ? 8 : 0) + (signals.dns.a.length || signals.dns.aaaa.length ? 14 : 0),
  );
  const valuationScore = clampScore(brandScore * 0.45 + historyScore * 0.2 + seoScore * 0.15 + tldScore * 0.2);
  const overallScore = clampScore(
    registrationScore * 0.13 + historyScore * 0.14 + seoScore * 0.16 + securityScore * 0.13 +
      brandScore * 0.19 + technicalScore * 0.1 + valuationScore * 0.15,
  );
  const recommendation: Analysis["recommendation"] =
    overallScore >= 82 ? "Strong Buy" : overallScore >= 68 ? "Buy" : overallScore >= 52 ? "Hold" : overallScore >= 35 ? "Avoid" : "Strong Avoid";
  const valueLow = Math.max(50, Math.round((overallScore * overallScore * (tld === "com" ? 1.4 : 0.8)) / 10) * 10);
  const valueHigh = Math.max(valueLow + 100, Math.round(valueLow * (overallScore >= 70 ? 4.2 : 2.4)));
  const timeline = signals.wayback.sampleTimeline
    .slice(0, 6)
    .map((entry) => ({ year: entry.year, event: "Public archive snapshot indicates visible web presence." }));

  return {
    overallScore,
    recommendation,
    headline: `${domain} shows ${overallScore >= 68 ? "solid" : overallScore >= 52 ? "mixed" : "limited"} domain-investment potential based on public due-diligence signals.`,
    executiveSummary: `${domain} was reviewed across registration, public history, discoverability, security, brand, technical, and valuation dimensions. The strongest signals are ${brandScore >= 65 ? "brandability" : "basic availability of public infrastructure"}, while the main caution is ${historyScore < 55 ? "limited visible history" : securityScore < 55 ? "security posture gaps" : "valuation uncertainty common to domain acquisitions"}. Treat this as a screening report and verify legal, trademark, and transaction details before purchase.`,
    strengths: [
      tld === "com" ? "Strong .com extension improves resale appeal" : "Recognizable extension for niche buyers",
      signals.http.reachable ? "Website resolves and can be inspected" : "DNS data available for baseline review",
      brandScore >= 65 ? "Name is relatively concise and brandable" : "Name can support a focused niche use case",
    ],
    weaknesses: [
      historyScore < 55 ? "Limited public archive continuity" : "History still needs manual review",
      securityScore < 60 ? "Security headers or HTTPS posture need improvement" : "Technical posture requires buyer-side verification",
      "No trademark clearance included in this report",
    ],
    risks: [
      "Aftermarket demand can change quickly",
      "Past use may affect reputation",
      "Trademark and legal clearance required before purchase",
    ],
    opportunities: [
      "Use as a focused microsite or lead-generation asset",
      "Improve technical setup before resale",
      "Package with content and backlinks for higher value",
    ],
    suggestedIndustries: tld === "app" ? ["SaaS", "Developer tools", "Mobile apps"] : ["Digital marketing", "SaaS", "Content publishing", "Lead generation"],
    estimatedValueUsd: {
      low: valueLow,
      high: valueHigh,
      reasoning: "The range reflects extension quality, name length, visible history, technical posture, and likely buyer demand. It is an indicative screening estimate, not a guaranteed sale price.",
    },
    agents: {
      registration: { score: registrationScore, summary: "Registration and DNS maturity were assessed from public infrastructure signals.", findings: ["DNS records reviewed", signals.dns.ns.length ? "Nameservers detected" : "Nameservers not clearly detected", signals.dns.mx.length ? "Mail records present" : "Mail records absent"] },
      history: { score: historyScore, summary: "Public archive continuity gives a directional view of domain lifecycle maturity.", findings: [`${signals.wayback.totalYearsIndexed ?? 0} archive years indexed`, signals.wayback.firstSnapshot ? "Historical snapshots available" : "Limited archive visibility", "Manual content review recommended"] },
      seo: { score: seoScore, summary: "Discoverability is inferred from public page and history indicators.", findings: [signals.http.title ? "Page title detected" : "Page title unavailable", signals.http.excerpt ? "Public content excerpt found" : "Limited visible content", "Backlink depth requires specialist verification"] },
      security: { score: securityScore, summary: "Security posture is based on transport and browser-protection signals.", findings: [signals.tls.hasHttps ? "HTTPS detected" : "HTTPS not confirmed", signals.tls.hstsEnabled ? "HSTS enabled" : "HSTS not detected", "Reputation checks advised before purchase"] },
      brand: { score: brandScore, summary: "Brand score reflects memorability, extension strength, and practical commercial use.", findings: [`${name.length} character core name`, tld ? `.${tld} extension` : "Extension unclear", brandScore >= 65 ? "Good naming potential" : "Naming appeal is niche"] },
      technical: { score: technicalScore, summary: "Technical quality reflects reachability, redirects, server clues, and DNS readiness.", findings: [signals.http.reachable ? "HTTP endpoint reachable" : "HTTP endpoint unreachable", signals.http.redirected ? "Redirect path detected" : "No redirect chain detected", signals.http.server ? "Server header visible" : "Server stack not visible"] },
      valuation: { score: valuationScore, summary: "Valuation blends brand appeal, extension, history, and commercial fit.", findings: [`Indicative range $${valueLow.toLocaleString()}–$${valueHigh.toLocaleString()}`, recommendation, "Verify comparable sales manually"] },
    },
    timeline: timeline.length ? timeline : [{ year: new Date().getUTCFullYear(), event: "Current public infrastructure reviewed for due diligence." }],
  };
}

export async function runAnalysis(domain: string): Promise<AnalysisResult> {
  const signals = await collectDomainSignals(domain);
  const key = process.env.LOVABLE_API_KEY;
  if (!key) return { signals, analysis: fallbackAnalysis(signals) };

  const gateway = createLovableAiGatewayProvider(key, { structuredOutputs: true });
  const model = gateway("openai/gpt-4o-mini");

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
        return { signals, analysis: fallbackAnalysis(signals) };
      }
    }
    console.error("Domain analysis AI fallback used", error instanceof Error ? error.message : error);
    return { signals, analysis: fallbackAnalysis(signals) };
  }
}

export async function chatAboutAnalysis(input: {
  report: unknown;
  history: { role: "user" | "assistant"; content: string }[];
  message: string;
}) {
  const key = process.env.LOVABLE_API_KEY;
  if (!key) {
    return {
      text: "I can summarize this report from the visible figures: focus on the overall score, recommendation, valuation range, and the risk bullets before deciding whether to buy.",
    };
  }

  try {
    const gateway = createLovableAiGatewayProvider(key);
    const model = gateway("openai/gpt-4o-mini");
    const { text } = await generateText({
      model,
      messages: [
        {
          role: "system",
          content: `You are DomainIQ, an AI domain-investment advisor. Answer the user's questions about the following analysis. Be concise, specific, and cite the numbers from the report. Report JSON:\n\n${JSON.stringify(input.report).slice(0, 12000)}`,
        },
        ...input.history,
        { role: "user", content: input.message },
      ],
    });
    return { text };
  } catch (error) {
    console.error("Domain analysis chat fallback used", error instanceof Error ? error.message : error);
    return {
      text: "The chat analyst is temporarily unavailable, but the report is still usable. Review the score, recommendation, valuation range, strengths, weaknesses, and risks shown above before taking action.",
    };
  }
}