import { Link } from "@tanstack/react-router";
import {
  BadgeCheck,
  BookOpen,
  CheckCircle2,
  CircleSlash,
  Gauge,
  HelpCircle,
  ListChecks,
  ShieldQuestion,
  Target,
} from "lucide-react";

import { METRIC_ARTICLES } from "@/lib/knowledge-shared";
import type { ReportModel } from "@/lib/report-model";

/** Deep-links a report metric to the Knowledge Center article that explains it. */
export function MetricLink({ metric, className = "" }: { metric?: string; className?: string }) {
  if (!metric) return null;
  const entry = METRIC_ARTICLES[metric];
  if (!entry) return null;
  return (
    <Link
      to="/knowledge/$slug"
      params={{ slug: entry.slug }}
      title={entry.label}
      aria-label={`Learn more: ${entry.label}`}
      className={`inline-flex items-center gap-1 text-[11px] text-muted-foreground transition hover:text-primary ${className}`}
    >
      <HelpCircle className="h-3 w-3" />
      Learn
    </Link>
  );
}

const VERDICT_STYLES: Record<string, string> = {
  Buy: "bg-[oklch(0.72_0.18_155)]/15 text-[oklch(0.85_0.18_155)] border-[oklch(0.72_0.18_155)]/40",
  "Consider Buying": "bg-primary/15 text-primary border-primary/40",
  Hold: "bg-[oklch(0.78_0.16_75)]/15 text-[oklch(0.88_0.16_75)] border-[oklch(0.78_0.16_75)]/40",
  Wait: "bg-[oklch(0.78_0.16_45)]/15 text-[oklch(0.88_0.16_45)] border-[oklch(0.78_0.16_45)]/40",
  Avoid: "bg-destructive/15 text-destructive-foreground border-destructive/40",
};

const AVAILABILITY_ICON = {
  registered_active: BadgeCheck,
  registered_idle: ShieldQuestion,
  likely_available: CircleSlash,
} as const;

/** Steps 1–5 of the mandatory decision hierarchy. */
export function DecisionHeader({ model }: { model: ReportModel }) {
  const AvailIcon = AVAILABILITY_ICON[model.availability.status];
  return (
    <div className="panel overflow-hidden">
      <div className="grid gap-6 p-6 md:p-8 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
            <span className="font-mono">01</span> Domain identification
          </div>
          <h2 className="mt-1 break-all font-display text-3xl font-semibold md:text-4xl">
            {model.domain}
          </h2>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/60 px-3 py-1 text-xs">
              <AvailIcon className="h-3.5 w-3.5 text-primary" /> {model.availability.label}
            </span>
            <MetricLink metric="availability" />
          </div>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {model.availability.detail}
          </p>

          <div className="mt-6 border-t border-border/60 pt-5">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
              <span className="font-mono">03</span> Investment recommendation
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <span
                className={`rounded-full border px-4 py-1.5 font-display text-lg font-semibold ${VERDICT_STYLES[model.verdict]}`}
              >
                {model.verdict}
              </span>
              <MetricLink metric="recommendation" />
            </div>
            <p className="mt-3 text-sm font-medium text-foreground/90">
              {model.finalVerdict.headline}
            </p>

            <div className="mt-4 text-xs uppercase tracking-wider text-muted-foreground">
              <span className="font-mono">04</span> Why
            </div>
            <ul className="mt-2 space-y-1.5 text-sm">
              {model.verdictReasons.map((r, i) => (
                <li key={i} className="flex gap-2 text-foreground/85">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary" />
                  {r}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="rounded-xl border border-border/70 bg-card/40 p-5">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
            <span className="font-mono">05</span> Estimated market value
            <MetricLink metric="valuation" />
          </div>
          <div className="mt-2 font-display text-2xl font-semibold text-gradient-brand md:text-3xl">
            {model.decisionValue.estimated}
          </div>

          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex items-start justify-between gap-3 border-t border-border/60 pt-3">
              <dt className="text-muted-foreground">Suggested purchase range</dt>
              <dd className="text-right font-medium">{model.decisionValue.purchaseRange}</dd>
            </div>
            <div className="flex items-start justify-between gap-3 border-t border-border/60 pt-3">
              <dt className="text-muted-foreground">Walk away above</dt>
              <dd className="text-right font-medium">{model.decisionValue.walkAway}</dd>
            </div>
            <div className="flex items-start justify-between gap-3 border-t border-border/60 pt-3">
              <dt className="flex items-center gap-1 text-muted-foreground">
                Decision confidence <MetricLink metric="confidence" />
              </dt>
              <dd className="text-right font-medium">
                {model.decisionValue.confidence}% · {model.decisionValue.confidenceLabel}
              </dd>
            </div>
          </dl>

          <div className="mt-4 h-2 overflow-hidden rounded-full bg-border/40">
            <div
              className="h-full rounded-full bg-gradient-brand"
              style={{ width: `${model.decisionValue.confidence}%` }}
            />
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">
            {model.decisionValue.confidenceBasis}
          </p>
        </div>
      </div>
    </div>
  );
}

/** Step 6 — the Executive Dashboard. */
export function ExecutiveDashboard({ model }: { model: ReportModel }) {
  return (
    <section className="panel p-6">
      <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
        <Gauge className="h-4 w-4" />
        <span className="font-mono">06</span> Executive dashboard
      </h3>
      <p className="mt-1 text-xs text-muted-foreground">
        The business, branding, SEO, legal and technical metrics that drive the recommendation.
      </p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {model.dashboard.map((item) => (
          <div key={item.label} className="rounded-xl border border-border/70 bg-card/40 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                {item.label}
              </span>
              <MetricLink metric={item.metric} />
            </div>
            <div className="mt-1.5 font-display text-base font-semibold text-foreground">
              {item.value}
            </div>
            {typeof item.score === "number" && (
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border/40">
                <div
                  className="h-full rounded-full bg-gradient-brand"
                  style={{ width: `${item.score}%` }}
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

/** Step 9 — Supporting evidence behind every score. */
export function SupportingEvidence({ model }: { model: ReportModel }) {
  return (
    <section className="panel p-6">
      <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
        <ListChecks className="h-4 w-4" />
        Supporting evidence
      </h3>
      <p className="mt-1 text-xs text-muted-foreground">
        Every claim in this report traces back to an observed signal collected at scan time.
      </p>
      <div className="mt-5 divide-y divide-border/60 rounded-xl border border-border/70 bg-card/30">
        {model.evidence.map((e, i) => (
          <div key={i} className="px-5 py-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2 text-sm font-medium text-foreground">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[oklch(0.72_0.18_155)]" />
                {e.claim}
              </div>
              <MetricLink metric={e.metric} />
            </div>
            <ul className="mt-2 space-y-1 pl-6 text-xs text-muted-foreground">
              {e.support.filter(Boolean).map((s, j) => (
                <li key={j} className="break-words font-mono">
                  {s}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Step 10 — the final investment conclusion. */
export function FinalVerdict({ model }: { model: ReportModel }) {
  return (
    <section className="panel border-primary/30 p-6">
      <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
        <Target className="h-4 w-4" />
        <span className="font-mono">10</span> Final verdict
      </h3>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <span
          className={`rounded-full border px-4 py-1.5 font-display text-lg font-semibold ${VERDICT_STYLES[model.verdict]}`}
        >
          {model.verdict}
        </span>
        <span className="text-sm text-muted-foreground">
          {model.decisionValue.confidence}% decision confidence ·{" "}
          {model.decisionValue.confidenceLabel}
        </span>
      </div>
      <p className="mt-4 text-sm leading-relaxed text-foreground/90">{model.finalVerdict.body}</p>
      <Link
        to="/knowledge"
        className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
      >
        <BookOpen className="h-3.5 w-3.5" /> Learn how to interpret this report in the Knowledge
        Center
      </Link>
    </section>
  );
}
