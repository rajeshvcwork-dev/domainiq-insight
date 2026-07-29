import {
  Gauge,
  Radar as RadarIcon,
  Users,
  Layers,
  BarChart3,
  Droplets,
  Handshake,
  Wrench,
  ShieldAlert,
  TrendingUp,
  ListChecks,
  FileText,
  BookOpen,
  Building2,
} from "lucide-react";

import type { ReportModel, RiskLevel } from "@/lib/report-model";

/* ---------- shared primitives ---------- */

export function SectionCard({
  n,
  title,
  icon,
  subtitle,
  children,
}: {
  n: number;
  title: string;
  icon: React.ReactNode;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="panel p-6">
      <div className="mb-5 flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          {icon}
        </div>
        <div>
          <h3 className="font-display text-xl font-semibold">
            <span className="mr-2 font-mono text-sm text-muted-foreground">{String(n).padStart(2, "0")}</span>
            {title}
          </h3>
          {subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

export function Bar({ value, max = 100 }: { value: number; max?: number }) {
  const pct = Math.max(2, Math.min(100, (value / max) * 100));
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-foreground/10">
      <div className="h-full rounded-full bg-gradient-brand" style={{ width: `${pct}%` }} />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border bg-card/50 p-4">
      <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-1 text-sm font-semibold text-foreground/90">{value}</div>
    </div>
  );
}

function riskTone(level: RiskLevel) {
  if (level === "Low") return "bg-[oklch(0.72_0.18_155)]/15 text-[oklch(0.85_0.18_155)] border-[oklch(0.72_0.18_155)]/40";
  if (level === "Medium") return "bg-[oklch(0.78_0.16_75)]/15 text-[oklch(0.88_0.16_75)] border-[oklch(0.78_0.16_75)]/40";
  return "bg-destructive/15 text-destructive-foreground border-destructive/40";
}

/* ---------- radar chart ---------- */

export function RadarChart({ data }: { data: { axis: string; value: number }[] }) {
  const size = 300;
  const c = size / 2;
  const r = 104;
  const n = data.length;
  const point = (i: number, v: number) => {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2;
    const rad = (r * Math.max(4, Math.min(100, v))) / 100;
    return [c + rad * Math.cos(a), c + rad * Math.sin(a)] as const;
  };
  const poly = data.map((d, i) => point(i, d.value).join(",")).join(" ");
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="mx-auto h-72 w-72">
      {[25, 50, 75, 100].map((ring) => (
        <polygon
          key={ring}
          points={data.map((_, i) => point(i, ring).join(",")).join(" ")}
          fill="none"
          stroke="oklch(1 0 0 / 0.08)"
        />
      ))}
      {data.map((d, i) => {
        const [x, y] = point(i, 100);
        return <line key={d.axis} x1={c} y1={c} x2={x} y2={y} stroke="oklch(1 0 0 / 0.08)" />;
      })}
      <polygon points={poly} fill="oklch(0.68 0.2 240 / 0.25)" stroke="oklch(0.72 0.18 220)" strokeWidth="2" />
      {data.map((d, i) => {
        const [x, y] = point(i, 100);
        const lx = c + (x - c) * 1.16;
        const ly = c + (y - c) * 1.16;
        return (
          <text
            key={d.axis}
            x={lx}
            y={ly}
            textAnchor="middle"
            dominantBaseline="middle"
            className="fill-muted-foreground"
            fontSize="10"
          >
            {d.axis}
          </text>
        );
      })}
    </svg>
  );
}

/* ---------- section groups ---------- */

export function SummaryStrip({ model }: { model: ReportModel }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Stat label="Domain status" value={model.domainStatus} />
      <Stat label="Investment rating" value={model.investmentRating} />
      <Stat label="AI confidence" value={`${model.confidence}%`} />
      <Stat label="Analysis date" value={model.generatedAt.toLocaleString()} />
    </div>
  );
}

export function OwnershipSection({ model }: { model: ReportModel }) {
  const r = model.registration;
  return (
    <SectionCard n={2} title="Domain ownership & registration" icon={<Building2 className="h-4 w-4" />}>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Stat label="Registrar" value={r.registrar} />
        <Stat label="Registration date" value={r.registrationDate} />
        <Stat label="Expiry date" value={r.expiryDate} />
        <Stat label="Domain age" value={r.domainAge} />
        <Stat label="WHOIS privacy" value={r.whoisPrivacy} />
        <Stat label="DNS status" value={`${r.dnsStatus} · DNSSEC ${r.dnssec}`} />
        <Stat label="Nameservers" value={r.nameservers.join(", ")} />
        <Stat label="Mail records" value={r.mailRecords.join(", ")} />
        <Stat label="Days until expiry" value={r.daysUntilExpiry} />
      </div>
    </SectionCard>
  );
}

export function ConclusionBlock({ model }: { model: ReportModel }) {
  const c = model.executiveConclusion;
  return (
    <div className="mt-6 rounded-lg border border-primary/25 bg-primary/5 p-5">
      <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-primary">
        AI executive conclusion
      </h4>
      <dl className="space-y-3 text-sm">
        <div>
          <dt className="text-xs uppercase tracking-wider text-muted-foreground">Brand strength</dt>
          <dd className="text-foreground/90">{c.brandStrength}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wider text-muted-foreground">Investment potential</dt>
          <dd className="text-foreground/90">{c.investmentPotential}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wider text-muted-foreground">Major risks</dt>
          <dd className="text-foreground/90">{c.majorRisks.join(" · ")}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wider text-muted-foreground">Major opportunities</dt>
          <dd className="text-foreground/90">{c.majorOpportunities.join(" · ")}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wider text-muted-foreground">AI recommendation</dt>
          <dd className="font-semibold text-foreground">{c.aiRecommendation}</dd>
        </div>
      </dl>
    </div>
  );
}

export function BreakdownAndRadar({ model }: { model: ReportModel }) {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <SectionCard n={4} title="Score breakdown" icon={<Gauge className="h-4 w-4" />} subtitle="Weighted contribution to the composite score">
        <div className="space-y-4">
          {model.breakdown.map((b) => (
            <div key={b.key}>
              <div className="mb-1 flex items-center justify-between text-sm">
                <span className="font-medium">
                  {b.label} <span className="text-xs text-muted-foreground">({b.weight}%)</span>
                </span>
                <span className="font-mono text-xs text-muted-foreground">{b.score}/100</span>
              </div>
              <Bar value={b.score} />
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard n={5} title="Domain strength radar" icon={<RadarIcon className="h-4 w-4" />} subtitle="Seven-dimension profile, normalised 0–100">
        <RadarChart data={model.radar} />
      </SectionCard>
    </div>
  );
}

export function MarketAndBuyers({ model }: { model: ReportModel }) {
  return (
    <>
      <SectionCard n={7} title="Market demand" icon={<BarChart3 className="h-4 w-4" />}>
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-full border border-primary/40 bg-primary/10 px-4 py-1.5 text-sm font-semibold text-primary">
            Demand: {model.demand}
          </span>
          <span className="text-xs text-muted-foreground">Most suitable industries</span>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {model.industries.map((i) => (
            <span key={i} className="rounded-md border border-border bg-card/60 px-3 py-1 text-xs">
              {i}
            </span>
          ))}
        </div>
      </SectionCard>

      <SectionCard n={8} title="Buyer persona" icon={<Users className="h-4 w-4" />} subtitle="Who is most likely to buy this domain, and why">
        <div className="grid gap-3 md:grid-cols-2">
          {model.buyers.map((b) => (
            <div key={b.persona} className="rounded-lg border border-border bg-card/50 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">{b.persona}</span>
                <span className="text-xs text-primary">{"★".repeat(b.fit)}{"☆".repeat(5 - b.fit)}</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{b.why}</p>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard n={9} title="Domain use cases" icon={<Layers className="h-4 w-4" />}>
        <div className="grid gap-2 sm:grid-cols-2">
          {model.useCases.map((u) => (
            <div key={u.name} className="flex items-center justify-between rounded-lg border border-border bg-card/50 px-4 py-2.5 text-sm">
              <span>{u.name}</span>
              <span className="text-primary">{u.starLabel}</span>
            </div>
          ))}
        </div>
      </SectionCard>
    </>
  );
}

export function ValuationSections({ model }: { model: ReportModel }) {
  const p = model.pricing;
  const n = model.negotiation;
  return (
    <>
      <SectionCard n={10} title="Comparable domain sales" icon={<FileText className="h-4 w-4" />}>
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
      </SectionCard>

      <SectionCard n={11} title="Domain liquidity" icon={<Droplets className="h-4 w-4" />}>
        <div className="flex items-center gap-4">
          <div className="font-display text-4xl font-semibold text-gradient-brand">{model.liquidity.score}</div>
          <div className="flex-1">
            <Bar value={model.liquidity.score} max={10} />
            <p className="mt-2 text-sm text-muted-foreground">{model.liquidity.explanation}</p>
          </div>
        </div>
        <ul className="mt-4 space-y-1.5 text-sm">
          {model.liquidity.drivers.map((d) => (
            <li key={d} className="flex gap-2 text-foreground/85">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary" />
              {d}
            </li>
          ))}
        </ul>
      </SectionCard>

      <SectionCard n={12} title="Investment pricing guidance" icon={<TrendingUp className="h-4 w-4" />}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Stat label="Estimated value" value={p.estimatedValue} />
          <Stat label="Suggested purchase price" value={p.suggestedPurchase} />
          <Stat label="Suggested listing price" value={p.suggestedListing} />
          <Stat label="Expected negotiation range" value={p.negotiationRange} />
          <Stat label="Maximum recommended offer" value={p.maximumOffer} />
          <Stat label="Probability of overpaying" value={p.overpayProbability} />
        </div>
      </SectionCard>

      <SectionCard n={13} title="AI negotiation strategy" icon={<Handshake className="h-4 w-4" />}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Stat label="Current asking price" value={n.askingPrice} />
          <Stat label="AI fair value" value={n.fairValue} />
          <Stat label="Suggested first offer" value={n.firstOffer} />
          <Stat label="Maximum offer" value={n.maximumOffer} />
          <Stat label="Negotiation difficulty" value={n.difficulty} />
          <Stat label="Expected success rate" value={n.successRate} />
        </div>
        <ul className="mt-4 space-y-2 text-sm">
          {n.tips.map((t) => (
            <li key={t} className="flex gap-2 text-foreground/85">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary" />
              {t}
            </li>
          ))}
        </ul>
      </SectionCard>

      <SectionCard n={14} title="Domain value improvement plan" icon={<Wrench className="h-4 w-4" />} subtitle={`Estimated value increase if actioned: ${model.improvementPlan.estimatedUplift}`}>
        <div className="space-y-2">
          {model.improvementPlan.items.map((i) => (
            <div key={i.action} className="flex items-center justify-between rounded-lg border border-border bg-card/50 px-4 py-2.5 text-sm">
              <span className={i.done ? "text-muted-foreground line-through" : ""}>{i.action}</span>
              <span className="text-xs text-primary">{i.done ? "Already in place" : `+${i.impact}`}</span>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard n={15} title="Trademark & risk assessment" icon={<ShieldAlert className="h-4 w-4" />}>
        <div className="grid gap-3 md:grid-cols-2">
          {model.riskMatrix.map((r) => (
            <div key={r.label} className="rounded-lg border border-border bg-card/50 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">{r.label}</span>
                <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${riskTone(r.level)}`}>
                  {r.level}
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{r.note}</p>
            </div>
          ))}
        </div>
        <h4 className="mt-5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Legal recommendations
        </h4>
        <ul className="mt-2 space-y-1.5 text-sm">
          {model.legalRecommendations.map((l) => (
            <li key={l} className="flex gap-2 text-foreground/85">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-border" />
              {l}
            </li>
          ))}
        </ul>
      </SectionCard>

      <SectionCard n={16} title="Historical value trend" icon={<TrendingUp className="h-4 w-4" />} subtitle="AI-generated historical valuation estimate">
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
        <p className="mt-4 text-xs text-muted-foreground">
          AI-generated historical valuation estimate — modelled from category price drift, not recorded sale prices.
        </p>
      </SectionCard>
    </>
  );
}

export function AppendixSections({ model }: { model: ReportModel }) {
  return (
    <>
      <SectionCard n={19} title="Recommended next steps" icon={<ListChecks className="h-4 w-4" />}>
        <ul className="grid gap-2 md:grid-cols-2">
          {model.nextSteps.map((s) => (
            <li key={s} className="flex items-start gap-2 rounded-lg border border-border bg-card/50 px-4 py-2.5 text-sm">
              <span className="mt-0.5 inline-block h-3.5 w-3.5 shrink-0 rounded-sm border border-primary/60" />
              {s}
            </li>
          ))}
        </ul>
      </SectionCard>

      <SectionCard n={20} title="Report metadata" icon={<FileText className="h-4 w-4" />}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {model.metadata.map((m) => (
            <Stat key={m.label} label={m.label} value={m.value} />
          ))}
        </div>
      </SectionCard>

      <SectionCard n={21} title="DomainIQ methodology & disclaimer" icon={<BookOpen className="h-4 w-4" />}>
        <div className="space-y-4">
          {model.methodology.map((m) => (
            <div key={m.heading}>
              <h4 className="text-sm font-semibold">{m.heading}</h4>
              <p className="mt-1 text-sm text-muted-foreground">{m.body}</p>
            </div>
          ))}
        </div>
      </SectionCard>
    </>
  );
}
