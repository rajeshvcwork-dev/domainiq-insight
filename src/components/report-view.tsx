import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Shield,
  History,
  Search,
  Globe2,
  Sparkles,
  Cpu,
  Wallet,
  MessageSquare,
  Send,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  Loader2,
  Download,
  BadgeCheck,
  ChevronDown,
  Target,
  BarChart3,
  ListChecks,
  Building2,
} from "lucide-react";

import { chatAboutDomain, type AnalysisResult } from "@/lib/analyze.functions";
import { buildReportModel, type ReportModel } from "@/lib/report-model";
import { MetricLink, SupportingEvidence } from "@/components/report-decision";
import { RadarChart, Bar } from "@/components/report-sections";

type ChatMsg = { role: "user" | "assistant"; content: string };

const AGENT_META = {
  registration: { label: "Registration", icon: Globe2 },
  brand: { label: "Brand", icon: Sparkles },
  technical: { label: "Technical", icon: Cpu },
  seo: { label: "SEO", icon: Search },
  security: { label: "Security", icon: Shield },
  history: { label: "History", icon: History },
  valuation: { label: "Valuation", icon: Wallet },
} as const;

type AgentKey = keyof typeof AGENT_META;

const VERDICT_STYLE: Record<string, { dot: string; chip: string }> = {
  Buy: {
    dot: "🟢",
    chip: "bg-[oklch(0.72_0.18_155)]/15 text-[oklch(0.85_0.18_155)] border-[oklch(0.72_0.18_155)]/40",
  },
  "Consider Buying": {
    dot: "🟡",
    chip: "bg-[oklch(0.85_0.17_95)]/15 text-[oklch(0.9_0.17_95)] border-[oklch(0.85_0.17_95)]/40",
  },
  Hold: {
    dot: "🟠",
    chip: "bg-[oklch(0.78_0.16_60)]/15 text-[oklch(0.88_0.16_60)] border-[oklch(0.78_0.16_60)]/40",
  },
  Wait: { dot: "🔵", chip: "bg-primary/15 text-primary border-primary/40" },
  Avoid: { dot: "🔴", chip: "bg-destructive/15 text-destructive-foreground border-destructive/40" },
};

function scoreColor(score: number) {
  if (score >= 80) return "text-[oklch(0.75_0.18_155)]";
  if (score >= 60) return "text-primary";
  if (score >= 40) return "text-[oklch(0.78_0.16_75)]";
  return "text-destructive";
}

/* ---------------- shared primitives ---------------- */

function Step({
  n,
  title,
  question,
  icon,
  children,
  accent = false,
}: {
  n: number;
  title: string;
  question?: string;
  icon: ReactNode;
  children: ReactNode;
  accent?: boolean;
}) {
  return (
    <section className={`panel p-6 ${accent ? "border-primary/30" : ""}`}>
      <div className="mb-5 flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          {icon}
        </div>
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Step {n}
          </div>
          <h3 className="font-display text-xl font-semibold">{title}</h3>
          {question && <p className="mt-0.5 text-xs text-muted-foreground">{question}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function Stat({ label, value, metric }: { label: string; value: ReactNode; metric?: string }) {
  return (
    <div className="rounded-lg border border-border bg-card/50 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</span>
        <MetricLink metric={metric} />
      </div>
      <div className="mt-1 text-sm font-semibold text-foreground/90">{value}</div>
    </div>
  );
}

function Disclosure({
  title,
  subtitle,
  children,
  defaultOpen = false,
}: {
  title: ReactNode;
  subtitle?: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details open={defaultOpen} className="group rounded-xl border border-border bg-card/40">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5">
        <div>
          <div className="text-sm font-semibold text-foreground">{title}</div>
          {subtitle && <div className="text-xs text-muted-foreground">{subtitle}</div>}
        </div>
        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition group-open:rotate-180" />
      </summary>
      <div className="border-t border-border/60 px-5 py-4">{children}</div>
    </details>
  );
}

function BulletList({ icon, title, items }: { icon: ReactNode; title: string; items: string[] }) {
  if (!items?.length) return null;
  return (
    <div>
      <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {icon}
        {title}
      </div>
      <ul className="space-y-1.5 text-sm">
        {items.map((it, i) => (
          <li key={i} className="flex gap-2">
            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-border" />
            <span className="text-foreground/85">{it}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="space-y-1.5 text-sm">
      {items.map((t, i) => (
        <li key={i} className="flex gap-2 text-foreground/85">
          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary" />
          {t}
        </li>
      ))}
    </ul>
  );
}

/* ---------------- report ---------------- */

export function ReportView({ result }: { result: AnalysisResult }) {
  const { signals, analysis } = result;
  const [exporting, setExporting] = useState(false);
  const model = useMemo(() => buildReportModel(result), [result]);

  async function onExport() {
    setExporting(true);
    try {
      const { downloadReportPdf } = await import("@/lib/report-pdf");
      downloadReportPdf(result, result.searchCount);
    } finally {
      setExporting(false);
    }
  }

  const verdictStyle = VERDICT_STYLE[model.verdict] ?? VERDICT_STYLE.Hold;

  return (
    <div className="mt-12 space-y-6">
      {/* toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {typeof result.searchCount === "number" && result.searchCount > 1 && (
            <span className="rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              Analyzed {result.searchCount}× by you
            </span>
          )}
          {typeof result.creditsRemaining === "number" && (
            <span className="rounded-full border border-border bg-card/60 px-3 py-1 text-xs text-muted-foreground">
              {result.isAdmin ? "Admin — unlimited" : `${result.creditsRemaining} credits left`}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/60 px-3 py-1 text-xs text-muted-foreground">
            <Globe2 className="h-3.5 w-3.5" /> Domain intelligence report
          </span>
        </div>
        <button
          type="button"
          onClick={onExport}
          disabled={exporting}
          className="inline-flex items-center gap-1.5 rounded-full bg-gradient-brand px-4 py-1.5 text-xs font-semibold text-primary-foreground shadow transition hover:opacity-95 disabled:opacity-60"
        >
          <Download className="h-3.5 w-3.5" />
          {exporting ? "Preparing…" : "Download PDF"}
        </button>
      </div>

      {/* STEP 1 */}
      <Step
        n={1}
        title="Is this domain available?"
        question="Immediate decision information"
        icon={<BadgeCheck className="h-4 w-4" />}
      >
        <h2 className="break-all font-display text-3xl font-semibold md:text-4xl">
          {model.domain}
        </h2>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Stat label="Domain name" value={model.domain} />
          <Stat label="Extension" value={`.${model.tld || "—"}`} />
          <Stat
            label="Availability status"
            value={model.availability.label}
            metric="availability"
          />
          <Stat label="Registrar" value={model.registration.registrar} metric="whois" />
          <Stat label="Expiry date" value={model.registration.expiryDate} />
          <Stat label="Domain age" value={model.registration.domainAge} metric="domain-age" />
        </div>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          {model.availability.detail}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Acquisition path:{" "}
          <span className="text-foreground/80">{model.availability.acquisitionPath}</span>
        </p>
      </Step>

      {/* STEP 2 */}
      <Step
        n={2}
        title="Should I buy this domain?"
        question="The AI recommendation and the price range"
        icon={<Target className="h-4 w-4" />}
        accent
      >
        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`rounded-full border px-4 py-1.5 font-display text-lg font-semibold ${verdictStyle.chip}`}
          >
            {verdictStyle.dot} {model.verdict}
          </span>
          <MetricLink metric="recommendation" />
        </div>
        <p className="mt-4 text-sm font-medium text-foreground/90">{model.finalVerdict.headline}</p>

        <h4 className="mt-6 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Why?
        </h4>
        <div className="mt-2">
          <Bullets items={model.verdictReasons} />
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat
            label="Decision confidence"
            value={`${model.decisionValue.confidence}% · ${model.decisionValue.confidenceLabel}`}
            metric="confidence"
          />
          <Stat
            label="Estimated market value"
            value={model.decisionValue.estimated}
            metric="valuation"
          />
          <Stat label="Suggested purchase price" value={model.decisionValue.purchaseRange} />
          <Stat label="Suggested maximum offer" value={model.decisionValue.walkAway} />
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-border/40">
          <div
            className="h-full rounded-full bg-gradient-brand"
            style={{ width: `${model.decisionValue.confidence}%` }}
          />
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground">
          {model.decisionValue.confidenceBasis}
        </p>
      </Step>

      {/* STEP 3 */}
      <Step
        n={3}
        title="Why is this recommendation being made?"
        question="Executive summary"
        icon={<ListChecks className="h-4 w-4" />}
      >
        <p className="text-sm leading-relaxed text-foreground/90">{analysis.executiveSummary}</p>
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <BulletList
            icon={<CheckCircle2 className="h-4 w-4 text-[oklch(0.72_0.18_155)]" />}
            title="Strengths"
            items={analysis.strengths}
          />
          <BulletList
            icon={<AlertTriangle className="h-4 w-4 text-destructive" />}
            title="Weaknesses"
            items={analysis.weaknesses}
          />
          <BulletList
            icon={<AlertTriangle className="h-4 w-4 text-[oklch(0.78_0.16_75)]" />}
            title="Risks"
            items={analysis.risks}
          />
          <BulletList
            icon={<TrendingUp className="h-4 w-4 text-primary" />}
            title="Opportunities"
            items={analysis.opportunities}
          />
        </div>
        <div className="mt-6 rounded-lg border border-primary/25 bg-primary/5 p-5">
          <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-primary">
            AI conclusion
          </h4>
          <p className="text-sm text-foreground/90">{model.executiveConclusion.aiRecommendation}</p>
          <p className="mt-2 text-sm text-muted-foreground">
            {model.executiveConclusion.brandStrength}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {model.executiveConclusion.investmentPotential}
          </p>
        </div>
      </Step>

      {/* STEP 4 */}
      <Step
        n={4}
        title="Show me the evidence"
        question="Executive dashboard and due diligence"
        icon={<BarChart3 className="h-4 w-4" />}
      >
        <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(Object.keys(AGENT_META) as AgentKey[]).map((key) => {
            const meta = AGENT_META[key];
            const agent = analysis.agents[key];
            const Icon = meta.icon;
            return (
              <div key={key} className="rounded-xl border border-border/70 bg-card/40 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground">
                    <Icon className="h-3.5 w-3.5" /> {meta.label}
                  </span>
                  <span className={`font-display text-lg font-semibold ${scoreColor(agent.score)}`}>
                    {agent.score}
                  </span>
                </div>
                <div className="mt-2">
                  <Bar value={agent.score} />
                </div>
              </div>
            );
          })}
        </div>

        <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Overall score" value={`${Math.round(analysis.overallScore)}/100`} />
          <Stat label="Investment rating" value={model.investmentRating} />
          <Stat label="Domain status" value={model.domainStatus} />
          <Stat label="Analysis date" value={model.generatedAt.toLocaleString()} />
        </div>

        <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Due diligence
        </h4>
        <div className="space-y-3">
          {(Object.keys(AGENT_META) as AgentKey[]).map((key) => {
            const meta = AGENT_META[key];
            const agent = analysis.agents[key];
            return (
              <Disclosure
                key={key}
                title={`${meta.label} — ${agent.score}/100`}
                subtitle={agent.summary}
              >
                <Bullets items={agent.findings} />
                {key === "registration" && (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <Stat label="Registrar" value={model.registration.registrar} />
                    <Stat label="Registration date" value={model.registration.registrationDate} />
                    <Stat label="Expiry date" value={model.registration.expiryDate} />
                    <Stat
                      label="WHOIS privacy"
                      value={model.registration.whoisPrivacy}
                      metric="whois"
                    />
                    <Stat
                      label="DNS status"
                      value={`${model.registration.dnsStatus} · DNSSEC ${model.registration.dnssec}`}
                      metric="dnssec"
                    />
                    <Stat label="Nameservers" value={model.registration.nameservers.join(", ")} />
                  </div>
                )}
                {key === "brand" && (
                  <div className="mt-4">
                    <div className="text-xs uppercase tracking-wider text-muted-foreground">
                      Best-fit use cases
                    </div>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      {model.useCases.map((u) => (
                        <div
                          key={u.name}
                          className="flex items-center justify-between rounded-lg border border-border bg-card/50 px-4 py-2 text-sm"
                        >
                          <span>{u.name}</span>
                          <span className="text-primary">{u.starLabel}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {key === "technical" && (
                  <div className="mt-4 grid gap-6 md:grid-cols-2">
                    <div>
                      <div className="mb-2 text-xs uppercase tracking-wider text-muted-foreground">
                        Weighted score breakdown
                      </div>
                      <div className="space-y-3">
                        {model.breakdown.map((b) => (
                          <div key={b.key}>
                            <div className="mb-1 flex items-center justify-between text-xs">
                              <span className="font-medium">
                                {b.label}{" "}
                                <span className="text-muted-foreground">({b.weight}%)</span>
                              </span>
                              <span className="font-mono text-muted-foreground">{b.score}/100</span>
                            </div>
                            <Bar value={b.score} />
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="mb-2 text-xs uppercase tracking-wider text-muted-foreground">
                        Strength radar
                      </div>
                      <RadarChart data={model.radar} />
                    </div>
                  </div>
                )}
                {key === "security" && (
                  <div className="mt-4">
                    <div className="grid gap-3 md:grid-cols-2">
                      {model.riskMatrix.map((r) => (
                        <div
                          key={r.label}
                          className="rounded-lg border border-border bg-card/50 p-4"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-semibold">{r.label}</span>
                            <span className="text-xs text-muted-foreground">{r.level}</span>
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground">{r.note}</p>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 text-xs uppercase tracking-wider text-muted-foreground">
                      Legal recommendations
                    </div>
                    <div className="mt-2">
                      <Bullets items={model.legalRecommendations} />
                    </div>
                  </div>
                )}
                {key === "history" && model.lifecycle.length > 0 && (
                  <ol className="relative mt-4 space-y-4 border-l border-border pl-6">
                    {model.lifecycle.map((t, i) => (
                      <li key={i} className="relative">
                        <span className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full bg-gradient-brand" />
                        <div className="font-mono text-xs text-primary">
                          {t.year} · {t.kind}
                        </div>
                        <div className="text-sm">{t.event}</div>
                      </li>
                    ))}
                  </ol>
                )}
                {key === "valuation" && (
                  <div className="mt-4 space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      <Stat
                        label="Estimated value"
                        value={model.pricing.estimatedValue}
                        metric="valuation"
                      />
                      <Stat
                        label="Suggested purchase price"
                        value={model.pricing.suggestedPurchase}
                      />
                      <Stat
                        label="Probability of overpaying"
                        value={model.pricing.overpayProbability}
                      />
                    </div>
                    <div>
                      <div className="mb-2 text-xs uppercase tracking-wider text-muted-foreground">
                        Value improvement plan · uplift {model.improvementPlan.estimatedUplift}
                      </div>
                      <div className="space-y-2">
                        {model.improvementPlan.items.map((i) => (
                          <div
                            key={i.action}
                            className="flex items-center justify-between rounded-lg border border-border bg-card/50 px-4 py-2 text-sm"
                          >
                            <span className={i.done ? "text-muted-foreground line-through" : ""}>
                              {i.action}
                            </span>
                            <span className="text-xs text-primary">
                              {i.done ? "Already in place" : `+${i.impact}`}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </Disclosure>
            );
          })}
        </div>

        <div className="mt-6">
          <SupportingEvidence model={model} />
        </div>
      </Step>

      {/* STEP 5 */}
      <Step
        n={5}
        title="Market intelligence & acquisition strategy"
        question="Comparables, liquidity, demand, pricing and negotiation"
        icon={<TrendingUp className="h-4 w-4" />}
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Estimated value" value={model.pricing.estimatedValue} metric="valuation" />
          <Stat label="Recommended initial offer" value={model.negotiation.firstOffer} />
          <Stat label="Maximum offer" value={model.negotiation.maximumOffer} />
          <Stat label="Buyer demand" value={model.demand} />
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Stat label="Resale liquidity" value={`${model.liquidity.score}/10`} metric="liquidity" />
          <Stat
            label="Negotiation difficulty"
            value={model.negotiation.difficulty}
            metric="negotiation"
          />
          <Stat label="Expected success rate" value={model.negotiation.successRate} />
          <Stat label="Expected negotiation range" value={model.pricing.negotiationRange} />
          <Stat label="Suggested listing price" value={model.pricing.suggestedListing} />
          <Stat label="AI fair value" value={model.negotiation.fairValue} />
        </div>
        <p className="mt-3 text-sm text-muted-foreground">{model.liquidity.explanation}</p>

        <div className="mt-6 space-y-3">
          <Disclosure title="Comparable sales" subtitle="AI-modelled aftermarket comparables">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="pb-2 pr-4">Domain</th>
                    <th className="pb-2 pr-4">Sold price</th>
                    <th className="pb-2 pr-4">Sale date</th>
                    <th className="pb-2">Reason for similarity</th>
                  </tr>
                </thead>
                <tbody>
                  {model.comparables.map((c) => (
                    <tr key={c.domain} className="border-t border-border/60">
                      <td className="py-2 pr-4 font-mono text-xs">{c.domain}</td>
                      <td className="py-2 pr-4 font-semibold">{c.price}</td>
                      <td className="py-2 pr-4 text-muted-foreground">{c.date}</td>
                      <td className="py-2 text-xs text-muted-foreground">{c.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">{model.comparablesNote}</p>
          </Disclosure>

          <Disclosure title="Buyer demand & personas" subtitle="Who is most likely to buy, and why">
            <div className="grid gap-3 md:grid-cols-2">
              {model.buyers.map((b) => (
                <div key={b.persona} className="rounded-lg border border-border bg-card/50 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">{b.persona}</span>
                    <span className="text-xs text-primary">
                      {"★".repeat(b.fit)}
                      {"☆".repeat(5 - b.fit)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{b.why}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {model.industries.map((i) => (
                <span
                  key={i}
                  className="rounded-md border border-border bg-card/60 px-3 py-1 text-xs"
                >
                  {i}
                </span>
              ))}
            </div>
          </Disclosure>

          <Disclosure title="AI negotiation strategy" subtitle="How to open, concede and close">
            <Bullets items={model.negotiation.tips} />
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Stat label="Current asking price" value={model.negotiation.askingPrice} />
              <Stat label="Suggested first offer" value={model.negotiation.firstOffer} />
              <Stat label="Walk away above" value={model.negotiation.maximumOffer} />
            </div>
          </Disclosure>

          <Disclosure title="Historical value trend" subtitle="Modelled category price drift">
            <div className="flex flex-wrap items-end gap-4">
              {model.trend.map((t) => {
                const max = Math.max(...model.trend.map((x) => x.value));
                return (
                  <div key={t.year} className="flex flex-1 flex-col items-center gap-2">
                    <span className="text-sm font-semibold">${t.value.toLocaleString()}</span>
                    <div
                      className="w-full rounded-t-md bg-gradient-brand"
                      style={{ height: `${Math.max(12, (t.value / max) * 140)}px` }}
                    />
                    <span className="font-mono text-xs text-muted-foreground">{t.year}</span>
                  </div>
                );
              })}
            </div>
          </Disclosure>
        </div>
      </Step>

      {/* STEP 6 */}
      <Step
        n={6}
        title="Final decision"
        question="End of report"
        icon={<Target className="h-4 w-4" />}
        accent
      >
        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`rounded-full border px-4 py-1.5 font-display text-lg font-semibold ${verdictStyle.chip}`}
          >
            {verdictStyle.dot} {model.verdict}
          </span>
          <span className="text-sm text-muted-foreground">
            {model.decisionValue.confidence}% confidence · {model.decisionValue.confidenceLabel}
          </span>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Stat label="Recommendation" value={model.verdict} metric="recommendation" />
          <Stat
            label="Confidence"
            value={`${model.decisionValue.confidence}%`}
            metric="confidence"
          />
          <Stat label="Investment rating" value={model.investmentRating} />
        </div>
        <h4 className="mt-6 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Key risks
        </h4>
        <div className="mt-2">
          <Bullets
            items={
              analysis.risks.length
                ? analysis.risks.slice(0, 3)
                : ["No dominant risk isolated — trademark clearance still required."]
            }
          />
        </div>
        <h4 className="mt-6 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Next action
        </h4>
        <p className="mt-2 text-sm leading-relaxed text-foreground/90">
          Acquire below {model.decisionValue.walkAway}, targeting{" "}
          {model.decisionValue.purchaseRange}. Conduct a trademark search before payment and
          transact through escrow.
        </p>
        <div className="mt-4">
          <Bullets items={model.nextSteps.slice(0, 4)} />
        </div>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          {model.finalVerdict.body}
        </p>
      </Step>

      {/* Advanced technical details */}
      <Disclosure
        title="Advanced technical details"
        subtitle="Raw signals, DNS, headers, archive history, metadata and methodology"
      >
        <div className="grid gap-2 md:grid-cols-2">
          {model.rawSignals.map((r) => (
            <div
              key={r.label}
              className="flex items-start justify-between gap-3 rounded-lg border border-border bg-card/50 px-3 py-2 text-xs"
            >
              <span className="shrink-0 uppercase tracking-wider text-muted-foreground">
                {r.label}
              </span>
              <span className="break-all text-right font-mono text-foreground/85">{r.value}</span>
            </div>
          ))}
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {model.metadata.map((m) => (
            <Stat key={m.label} label={m.label} value={m.value} />
          ))}
        </div>

        <div className="mt-6 space-y-4">
          <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <Building2 className="h-3.5 w-3.5" /> Methodology &amp; disclaimer
          </h4>
          {model.methodology.map((m) => (
            <div key={m.heading}>
              <div className="text-sm font-semibold">{m.heading}</div>
              <p className="mt-1 text-sm text-muted-foreground">{m.body}</p>
            </div>
          ))}
        </div>

        <details className="mt-6 rounded-lg border border-border bg-background/50 p-3">
          <summary className="cursor-pointer text-xs text-primary">Raw JSON payload</summary>
          <pre className="mt-3 max-h-96 overflow-auto text-xs">
            {JSON.stringify(signals, null, 2)}
          </pre>
        </details>
      </Disclosure>

      {/* Ask the analyst */}
      <ChatPanel result={result} model={model} />
    </div>
  );
}

function ChatPanel({ result, model }: { result: AnalysisResult; model: ReportModel }) {
  const chat = useServerFn(chatAboutDomain);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");

  const suggestions = useMemo(
    () => [
      "Why is this score low?",
      "Is this domain worth investing in?",
      "Explain the trademark risk.",
      "How can I improve the value?",
      "What businesses suit this domain?",
    ],
    [],
  );

  const mutation = useMutation({
    mutationFn: async (userMsg: string) => {
      const history = messages;
      const res = await chat({ data: { report: result, history, message: userMsg } });
      return res.text;
    },
    onSuccess: (text, userMsg) => {
      setMessages((m) => [
        ...m,
        { role: "user", content: userMsg },
        { role: "assistant", content: text },
      ]);
    },
  });

  function send(text: string) {
    if (!text.trim() || mutation.isPending) return;
    setInput("");
    mutation.mutate(text.trim());
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    send(input);
  }

  return (
    <div className="panel p-6">
      <div className="mb-1 flex items-center gap-2">
        <MessageSquare className="h-5 w-5 text-primary" />
        <h3 className="font-display text-xl font-semibold">Ask the analyst</h3>
      </div>
      <p className="mb-4 text-xs text-muted-foreground">
        Follow-up questions about {model.domain}, answered from this report.
      </p>

      {messages.length === 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {suggestions.map((s) => (
            <button
              key={s}
              onClick={() => send(s)}
              className="rounded-md border border-border bg-card/60 px-3 py-1.5 text-xs text-foreground/80 transition hover:border-primary/60 hover:text-primary"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      <div className="mb-4 space-y-4">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                m.role === "user"
                  ? "bg-gradient-brand text-primary-foreground"
                  : "border border-border bg-card/60"
              }`}
            >
              {m.role === "assistant" ? (
                <div className="prose prose-invert prose-sm max-w-none">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
                </div>
              ) : (
                m.content
              )}
            </div>
          </div>
        ))}
        {mutation.isPending && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Analyzing…
          </div>
        )}
      </div>

      <form
        onSubmit={onSubmit}
        className="flex items-center gap-2 rounded-lg border border-border bg-card/60 p-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about this domain…"
          className="w-full bg-transparent px-3 py-2 text-sm outline-none placeholder:text-muted-foreground"
          disabled={mutation.isPending}
        />
        <button
          type="submit"
          disabled={mutation.isPending || !input.trim()}
          className="inline-flex items-center gap-1 rounded-md bg-gradient-brand px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
