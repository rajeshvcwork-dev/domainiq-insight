import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useState, useEffect, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowRight,
  Loader2,
  Shield,
  LineChart,
  Sparkles,
  Globe2,
  Gauge,
  History,
  Coins,
  User,
  ShieldCheck,
} from "lucide-react";

import { analyzeDomain, analyzeDomainPreview, type AnalysisResult } from "@/lib/analyze.functions";
import { getMyAccount } from "@/lib/payments.functions";
import { ReportView } from "@/components/report-view";
import { supabase } from "@/integrations/supabase/client";
import { AnalyzingLoader } from "@/components/analyzing-loader";
import { SiteFooter } from "@/components/site-chrome";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "DomainIQ AI — AI-Powered Domain Due Diligence" },
      {
        name: "description",
        content:
          "Enter any domain. DomainIQ AI runs seven intelligence agents — registration, history, SEO, security, brand, technical, valuation — and delivers an investment-grade report in seconds.",
      },
      { property: "og:title", content: "DomainIQ AI — AI-Powered Domain Due Diligence" },
      {
        property: "og:description",
        content:
          "Enter any domain. DomainIQ AI runs seven intelligence agents — registration, history, SEO, security, brand, technical, valuation — and delivers an investment-grade report in seconds.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: Home,
});

const EXAMPLES = ["stripe.com", "vercel.com", "openai.com", "linear.app"];

type SessionState = {
  loading: boolean;
  userEmail: string | null;
  credits: number;
  status: string;
  isAdmin: boolean;
};

function Home() {
  const analyze = useServerFn(analyzeDomain);
  const analyzePreview = useServerFn(analyzeDomainPreview);
  const fetchAccount = useServerFn(getMyAccount);
  const navigate = useNavigate();
  const [domain, setDomain] = useState("");
  const [session, setSession] = useState<SessionState>({
    loading: true,
    userEmail: null,
    credits: 0,
    status: "pending_payment",
    isAdmin: false,
  });

  async function refreshSession() {
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      setSession({ loading: false, userEmail: null, credits: 0, status: "guest", isAdmin: false });
      return;
    }
    try {
      const acc = await fetchAccount();
      setSession({
        loading: false,
        userEmail: acc.profile?.email ?? data.session.user.email ?? null,
        credits: acc.profile?.credits ?? 0,
        status: acc.profile?.status ?? "pending_payment",
        isAdmin: acc.roles.includes("admin"),
      });
    } catch {
      setSession({
        loading: false,
        userEmail: data.session.user.email ?? null,
        credits: 0,
        status: "pending_payment",
        isAdmin: false,
      });
    }
  }

  useEffect(() => {
    refreshSession();
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
        refreshSession();
      }
    });
    return () => sub.subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mutation = useMutation<AnalysisResult, Error, string>({
    mutationFn: async (d) => {
      if (session.userEmail) {
        if (session.status !== "active" && !session.isAdmin) {
          navigate({ to: "/checkout" });
          throw new Error("Please activate your account to continue.");
        }
        return analyze({ data: { domain: d } });
      }
      return analyzePreview({ data: { domain: d } });
    },
    onSuccess: () => {
      if (session.userEmail) refreshSession();
    },
    onError: (err) => {
      if (err.message === "PAYMENT_REQUIRED" || err.message === "INSUFFICIENT_CREDITS") {
        navigate({ to: "/checkout" });
      }
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const d = domain.trim();
    if (!d) return;
    mutation.mutate(d);
  }

  return (
    <div className="min-h-screen">
      <Header session={session} />

      <main className="mx-auto max-w-6xl px-6 pb-24 pt-12 md:pt-20">
        <section className="text-center">
          <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 text-xs text-muted-foreground backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            {session.userEmail
              ? session.isAdmin
                ? "Admin · unlimited analyses"
                : session.status === "active"
                  ? `${session.credits} credits · 1 credit per report`
                  : "Complete activation to unlock full reports"
              : "1 free preview · then ₹199 for 500 reports"}
          </div>
          <h1 className="font-display text-4xl font-semibold tracking-tight md:text-6xl">
            AI-powered <span className="text-gradient-brand">domain due diligence</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base text-muted-foreground md:text-lg">
            Stop opening 15 tabs. Enter a domain and get a full intelligence report — registration,
            history, SEO, security, brand, tech stack, and a valuation — synthesized by AI.
          </p>

          <form
            onSubmit={onSubmit}
            className="panel mx-auto mt-10 flex max-w-2xl items-center gap-2 p-2 glow"
          >
            <div className="flex flex-1 items-center gap-3 px-3">
              <Globe2 className="h-5 w-5 text-muted-foreground" />
              <input
                autoFocus
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                placeholder="example.com"
                className="w-full bg-transparent py-3 text-base outline-none placeholder:text-muted-foreground"
                disabled={mutation.isPending}
              />
            </div>
            <button
              type="submit"
              disabled={mutation.isPending || !domain.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-gradient-brand px-5 py-3 text-sm font-semibold text-primary-foreground shadow-lg transition hover:opacity-95 disabled:opacity-50"
            >
              {mutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Analyzing
                </>
              ) : (
                <>
                  Analyze <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
            Try:
            {EXAMPLES.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => {
                  setDomain(d);
                  mutation.mutate(d);
                }}
                className="rounded-md border border-border bg-card/40 px-2 py-1 font-mono text-xs text-foreground/80 transition hover:border-primary/60 hover:text-primary"
              >
                {d}
              </button>
            ))}
          </div>

          {mutation.isError && (
            <p className="mx-auto mt-6 max-w-xl rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive-foreground">
              {mutation.error.message.includes("Free preview")
                ? "Free preview used. "
                : mutation.error.message + " "}
              {!session.userEmail && (
                <Link to="/auth" className="font-semibold underline">
                  Sign up to continue →
                </Link>
              )}
            </p>
          )}
        </section>

        {!mutation.data && !mutation.isPending && (
          <section className="mt-24 grid gap-4 md:grid-cols-3">
            <FeatureCard
              icon={<History className="h-5 w-5" />}
              title="Historical timeline"
              body="Wayback-powered lifecycle: when the domain was registered, what it was, how it evolved."
            />
            <FeatureCard
              icon={<Shield className="h-5 w-5" />}
              title="Security & reputation"
              body="TLS, HSTS, CSP, DNSSEC and header hygiene — surfaced with an AI risk read."
            />
            <FeatureCard
              icon={<LineChart className="h-5 w-5" />}
              title="AI valuation"
              body="Aftermarket price range, buy/hold/avoid recommendation, industry fit."
            />
          </section>
        )}

        {mutation.isPending && <LoadingSkeleton />}

        {mutation.data && <ReportView result={mutation.data} />}
      </main>

      <footer className="border-t border-border/60 py-10 text-center text-xs text-muted-foreground">
        DomainIQ AI · Analysis powered by Lovable AI. Free-tier data sources — WHOIS, Semrush &
        trademark providers plug in via the same interface.
      </footer>
    </div>
  );
}

function Header({ session }: { session: SessionState }) {
  return (
    <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
      <Link to="/" className="flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-brand">
          <Gauge className="h-4 w-4 text-primary-foreground" />
        </div>
        <span className="font-display text-lg font-semibold tracking-tight">
          Domain<span className="text-gradient-brand">IQ</span>
        </span>
      </Link>
      <nav className="hidden gap-6 text-sm text-muted-foreground md:flex">
        <a href="#" className="transition hover:text-foreground">Product</a>
        <a href="#" className="transition hover:text-foreground">Pricing</a>
        <a href="#" className="transition hover:text-foreground">API</a>
      </nav>
      <div className="flex items-center gap-2">
        {session.loading ? (
          <div className="h-8 w-24 animate-pulse rounded-lg bg-card/60" />
        ) : session.userEmail ? (
          <>
            {session.isAdmin ? (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1 rounded-lg border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary"
              >
                <ShieldCheck className="h-3.5 w-3.5" /> Admin
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-lg border border-border bg-card/60 px-3 py-1.5 text-xs">
                <Coins className="h-3.5 w-3.5 text-primary" /> {session.credits}
              </span>
            )}
            <Link
              to="/account"
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-card/60 px-3 py-1.5 text-sm hover:border-primary/60"
            >
              <User className="h-3.5 w-3.5" />
              <span className="hidden max-w-[140px] truncate md:inline">{session.userEmail}</span>
            </Link>
          </>
        ) : (
          <Link
            to="/auth"
            className="rounded-lg border border-border bg-card/60 px-3 py-1.5 text-sm text-foreground/80 backdrop-blur transition hover:border-primary/60"
          >
            Sign in
          </Link>
        )}
      </div>
    </header>
  );
}

function FeatureCard({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="panel p-6">
      <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
        {icon}
      </div>
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{body}</p>
    </div>
  );
}

function LoadingSkeleton() {
  const stages = [
    "Resolving DNS records",
    "Probing HTTP + security headers",
    "Fetching Wayback Machine timeline",
    "Running 7 AI intelligence agents",
    "Synthesizing executive report",
  ];
  return (
    <div className="panel mt-12 p-8">
      <div className="mb-6 flex items-center gap-3">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
        <p className="font-display text-lg">Running deep analysis…</p>
      </div>
      <ul className="space-y-2 text-sm text-muted-foreground">
        {stages.map((s, i) => (
          <li key={s} className="flex items-center gap-3">
            <span
              className="h-1.5 w-1.5 rounded-full bg-primary"
              style={{ animation: `pulse 1.4s ease-in-out ${i * 0.2}s infinite` }}
            />
            {s}
          </li>
        ))}
      </ul>
    </div>
  );
}
