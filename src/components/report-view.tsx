import { useMemo, useState, type FormEvent } from "react";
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

} from "lucide-react";

import { chatAboutDomain, type AnalysisResult } from "@/lib/analyze.functions";
import { buildReportModel } from "@/lib/report-model";
import {
  DecisionHeader,
  ExecutiveDashboard,
  SupportingEvidence,
  FinalVerdict,
} from "@/components/report-decision";
import {
  SummaryStrip,
  OwnershipSection,
  ConclusionBlock,
  BreakdownAndRadar,
  MarketAndBuyers,
  ValuationSections,
  AppendixSections,
  SectionCard,
  Bar,
} from "@/components/report-sections";

type ChatMsg = { role: "user" | "assistant"; content: string };

const AGENT_META = {
  registration: { label: "Registration", icon: Globe2 },
  history: { label: "History", icon: History },
  seo: { label: "SEO", icon: Search },
  security: { label: "Security", icon: Shield },
  brand: { label: "Brand", icon: Sparkles },
  technical: { label: "Technical", icon: Cpu },
  valuation: { label: "Valuation", icon: Wallet },
} as const;

function scoreColor(score: number) {
  if (score >= 80) return "text-[oklch(0.75_0.18_155)]";
  if (score >= 60) return "text-primary";
  if (score >= 40) return "text-[oklch(0.78_0.16_75)]";
  return "text-destructive";
}

function recColor(rec: string) {
  if (rec.includes("Strong Buy")) return "bg-[oklch(0.72_0.18_155)]/15 text-[oklch(0.85_0.18_155)] border-[oklch(0.72_0.18_155)]/40";
  if (rec === "Buy") return "bg-primary/15 text-primary border-primary/40";
  if (rec === "Hold") return "bg-[oklch(0.78_0.16_75)]/15 text-[oklch(0.88_0.16_75)] border-[oklch(0.78_0.16_75)]/40";
  return "bg-destructive/15 text-destructive-foreground border-destructive/40";
}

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

  return (
    <div className="mt-12 space-y-6">
      {/* Report toolbar */}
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

      {/* 01–05 — Identification, availability, recommendation, why, value */}
      <DecisionHeader model={model} />

      {/* 06 — Executive dashboard */}
      <ExecutiveDashboard model={model} />

      <div className="panel p-6">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Headline scores
          </h3>
          <ScoreDial score={analysis.overallScore} />
        </div>
        <p className="text-sm text-muted-foreground">{analysis.headline}</p>
        <div className="mt-5 border-t border-border/60 pt-5">
          <SummaryStrip model={model} />
        </div>
      </div>


      {/* 07 — Executive summary + strengths/weaknesses */}
      <div className="grid gap-6 md:grid-cols-3">
        <div className="panel p-6 md:col-span-2">
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            <span className="mr-2 font-mono">07</span> Executive Summary
          </h3>
          <p className="text-sm leading-relaxed text-foreground/90">{analysis.executiveSummary}</p>


          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <BulletList
              icon={<CheckCircle2 className="h-4 w-4 text-[oklch(0.72_0.18_155)]" />}
              title="Strengths"
              items={analysis.strengths}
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
            <BulletList
              icon={<AlertTriangle className="h-4 w-4 text-destructive" />}
              title="Weaknesses"
              items={analysis.weaknesses}
            />
          </div>

          <ConclusionBlock model={model} />
        </div>

        <div className="panel p-6">
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Valuation
          </h3>
          <div className="font-display text-3xl font-semibold text-gradient-brand">
            ${analysis.estimatedValueUsd.low.toLocaleString()}
            <span className="text-muted-foreground"> – </span>
            ${analysis.estimatedValueUsd.high.toLocaleString()}
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {analysis.estimatedValueUsd.reasoning}
          </p>

          <h4 className="mt-6 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Suggested industries
          </h4>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {analysis.suggestedIndustries.map((i) => (
              <span key={i} className="rounded-md border border-border bg-card/60 px-2 py-1 text-xs">
                {i}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* 08 — Due diligence */}
      <h3 className="pt-2 font-display text-xl font-semibold">
        <span className="mr-2 font-mono text-sm text-muted-foreground">08</span> Due diligence
      </h3>
      <OwnershipSection model={model} />
      <BreakdownAndRadar model={model} />


      {/* 06 — Agent grid */}
      <div>
        <h3 className="mb-4 font-display text-xl font-semibold">
          <span className="mr-2 font-mono text-sm text-muted-foreground">06</span> Agent analysis
        </h3>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {(Object.keys(AGENT_META) as (keyof typeof AGENT_META)[]).map((key) => {
            const meta = AGENT_META[key];
            const agent = analysis.agents[key];
            const Icon = meta.icon;
            return (
              <div key={key} className="panel p-5">
                <div className="mb-3 flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="font-semibold">{meta.label}</span>
                  </div>
                  <div className={`font-display text-2xl font-semibold ${scoreColor(agent.score)}`}>
                    {agent.score}
                  </div>
                </div>
                <Bar value={agent.score} />
                <p className="mt-3 text-sm text-muted-foreground">{agent.summary}</p>
                <ul className="mt-3 space-y-1.5 text-xs">
                  {agent.findings.map((f, i) => (
                    <li key={i} className="flex gap-2 text-foreground/80">
                      <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-primary" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>

      {/* 07–09 */}
      <MarketAndBuyers model={model} />

      {/* 10–16 */}
      <ValuationSections model={model} />

      {/* 17 — Timeline */}
      {model.lifecycle.length > 0 && (
        <SectionCard n={17} title="Domain lifecycle" icon={<History className="h-4 w-4" />}>
          <ol className="relative space-y-4 border-l border-border pl-6">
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
        </SectionCard>
      )}

      {/* 18 — Raw signals */}
      <SignalsPanel signals={signals} rows={model.rawSignals} />

      {/* 09 — Supporting evidence */}
      <SupportingEvidence model={model} />

      {/* 10 — Final verdict */}
      <FinalVerdict model={model} />

      {/* 19–21 */}
      <AppendixSections model={model} />

      {/* Chat */}
      <ChatPanel result={result} />
    </div>
  );
}

function ScoreDial({ score }: { score: number }) {
  const pct = Math.max(0, Math.min(100, score));
  const c = 2 * Math.PI * 42;
  return (
    <div className="relative flex h-40 w-40 items-center justify-center">
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle cx="50" cy="50" r="42" stroke="oklch(1 0 0 / 0.08)" strokeWidth="8" fill="none" />
        <circle
          cx="50"
          cy="50"
          r="42"
          stroke="url(#g)"
          strokeWidth="8"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (c * pct) / 100}
        />
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="oklch(0.72 0.18 195)" />
            <stop offset="100%" stopColor="oklch(0.65 0.22 285)" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="font-display text-4xl font-semibold">{Math.round(score)}</div>
        <div className="text-xs uppercase tracking-wider text-muted-foreground">Overall</div>
      </div>
    </div>
  );
}

function BulletList({
  icon,
  title,
  items,
}: {
  icon: React.ReactNode;
  title: string;
  items: string[];
}) {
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

function SignalsPanel({
  signals,
  rows,
}: {
  signals: AnalysisResult["signals"];
  rows: { label: string; value: string }[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="panel p-6">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between text-left"
      >
        <div>
          <h3 className="font-display text-xl font-semibold">
            <span className="mr-2 font-mono text-sm text-muted-foreground">18</span> Raw signals
          </h3>
          <p className="text-xs text-muted-foreground">
            DNS, HTTP headers, security headers, redirects, server, Wayback
          </p>
        </div>
        <span className="text-xs text-primary">{open ? "Hide" : "Show"}</span>
      </button>
      <div className="mt-4 grid gap-2 md:grid-cols-2">
        {rows.map((r) => (
          <div
            key={r.label}
            className="flex items-start justify-between gap-3 rounded-lg border border-border bg-card/50 px-3 py-2 text-xs"
          >
            <span className="shrink-0 uppercase tracking-wider text-muted-foreground">{r.label}</span>
            <span className="break-all text-right font-mono text-foreground/85">{r.value}</span>
          </div>
        ))}
      </div>
      {open && (
        <pre className="mt-4 max-h-96 overflow-auto rounded-lg border border-border bg-background/60 p-4 text-xs">
          {JSON.stringify(signals, null, 2)}
        </pre>
      )}
    </div>
  );
}

function ChatPanel({ result }: { result: AnalysisResult }) {
  const chat = useServerFn(chatAboutDomain);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");

  const suggestions = useMemo(
    () => [
      "Why is this domain scored this way?",
      "Would you buy it at asking price?",
      "What are the biggest risks?",
      "Best industries to use it in?",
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
      setMessages((m) => [...m, { role: "user", content: userMsg }, { role: "assistant", content: text }]);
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
      <div className="mb-4 flex items-center gap-2">
        <MessageSquare className="h-5 w-5 text-primary" />
        <h3 className="font-display text-xl font-semibold">Ask the analyst</h3>
      </div>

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
          <div
            key={i}
            className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
          >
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

      <form onSubmit={onSubmit} className="flex items-center gap-2 rounded-lg border border-border bg-card/60 p-2">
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
