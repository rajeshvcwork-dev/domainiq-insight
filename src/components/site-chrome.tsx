import { Link } from "@tanstack/react-router";
import { Gauge, Coins, ShieldCheck, User } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { supabase } from "@/integrations/supabase/client";

export type HeaderSession = {
  loading: boolean;
  userEmail: string | null;
  userName?: string | null;
  credits: number;
  status: string;
  isAdmin: boolean;
};

export const GUEST_SESSION: HeaderSession = {
  loading: false,
  userEmail: null,
  userName: null,
  credits: 0,
  status: "guest",
  isAdmin: false,
};

function displayName(session: HeaderSession) {
  if (session.userName?.trim()) return session.userName.trim().split(/\s+/)[0];
  const emailPrefix = session.userEmail
    ?.split("@")[0]
    ?.replace(/[._-]+/g, " ")
    .trim();
  if (!emailPrefix) return "Account";
  return emailPrefix
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

/** Fixed primary navigation — identical on every page. */
export const NAV_LINKS = [
  { to: "/knowledge", label: "Knowledge Center" },
  { to: "/pricing", label: "Pricing" },
  { to: "/expired-domain-checker", label: "Expired Domains" },
  { to: "/domain-valuation", label: "Valuation" },
  { to: "/backlink-checker", label: "Backlinks" },
] as const;

/**
 * Site header. Pass `session` when the page already tracks it (home);
 * otherwise the header resolves the signed-in state itself so the menu
 * never changes shape between pages.
 */
export function SiteHeader({ session: external }: { session?: HeaderSession }) {
  const [internal, setInternal] = useState<HeaderSession>({ ...GUEST_SESSION, loading: true });

  useEffect(() => {
    if (external) return;
    let alive = true;
    async function load() {
      const { data } = await supabase.auth.getSession();
      if (!alive) return;
      if (!data.session) {
        setInternal(GUEST_SESSION);
        return;
      }
      setInternal({
        loading: false,
        userEmail: data.session.user.email ?? null,
        userName:
          (typeof data.session.user.user_metadata?.full_name === "string" &&
            data.session.user.user_metadata.full_name) ||
          (typeof data.session.user.user_metadata?.name === "string" &&
            data.session.user.user_metadata.name) ||
          null,
        credits: 0,
        status: "active",
        isAdmin: false,
      });
    }
    load();
    const { data: sub } = supabase.auth.onAuthStateChange(() => load());
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, [external]);

  const session = external ?? internal;

  return (
    <header className="border-b border-border/60">
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,auto)_1fr_minmax(0,auto)] items-center gap-6 px-6 py-6">
        <Link to="/" className="flex w-[150px] shrink-0 items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-brand">
            <Gauge className="h-4 w-4 text-primary-foreground" />
          </div>
          <span className="font-display text-lg font-semibold tracking-tight">
            Domain<span className="text-gradient-brand">IQ</span>
          </span>
        </Link>
        <nav className="hidden justify-center gap-6 text-sm text-muted-foreground md:flex">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="whitespace-nowrap transition hover:text-foreground"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex min-w-[150px] items-center justify-end gap-2">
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
              ) : external ? (
                <span className="inline-flex items-center gap-1 rounded-lg border border-border bg-card/60 px-3 py-1.5 text-xs">
                  <Coins className="h-3.5 w-3.5 text-primary" /> {session.credits}
                </span>
              ) : null}
              <Link
                to="/account"
                className="inline-flex max-w-[160px] items-center gap-1 truncate rounded-lg border border-border bg-card/60 px-3 py-1.5 text-sm hover:border-primary/60"
              >
                <User className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{displayName(session)}</span>
              </Link>
            </>
          ) : (
            <Link
              to="/auth"
              className="whitespace-nowrap rounded-lg border border-border bg-card/60 px-3 py-1.5 text-sm text-foreground/80 transition hover:border-primary/60"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border/60 mt-16">
      <div className="mx-auto max-w-6xl px-6 py-10 grid gap-8 md:grid-cols-4 text-sm">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-brand">
              <Gauge className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="font-display text-base font-semibold">
              Domain<span className="text-gradient-brand">IQ</span>
            </span>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            AI-powered domain due diligence. 500 credits for ₹199.
          </p>
        </div>
        <div>
          <div className="font-semibold text-foreground mb-2">Tools</div>
          <ul className="space-y-1.5 text-muted-foreground">
            <li>
              <Link to="/expired-domain-checker" className="hover:text-foreground">
                Expired domain checker
              </Link>
            </li>
            <li>
              <Link to="/domain-history" className="hover:text-foreground">
                Domain history lookup
              </Link>
            </li>
            <li>
              <Link to="/domain-valuation" className="hover:text-foreground">
                Domain valuation
              </Link>
            </li>
            <li>
              <Link to="/backlink-checker" className="hover:text-foreground">
                Backlink checker
              </Link>
            </li>
            <li>
              <Link to="/is-expired-domain-worth-buying" className="hover:text-foreground">
                Is this domain worth buying?
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <div className="font-semibold text-foreground mb-2">Company</div>
          <ul className="space-y-1.5 text-muted-foreground">
            <li>
              <Link to="/knowledge" className="hover:text-foreground">
                Knowledge Center
              </Link>
            </li>
            <li>
              <Link to="/pricing" className="hover:text-foreground">
                Pricing
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-foreground">
                Contact
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <div className="font-semibold text-foreground mb-2">Legal</div>
          <ul className="space-y-1.5 text-muted-foreground">
            <li>
              <Link to="/terms" className="hover:text-foreground">
                Terms &amp; Conditions
              </Link>
            </li>
            <li>
              <Link to="/privacy" className="hover:text-foreground">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link to="/refund" className="hover:text-foreground">
                Refund Policy
              </Link>
            </li>
            <li>
              <Link to="/cancellation" className="hover:text-foreground">
                Cancellation Policy
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border/60 py-4 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} DomainIQ AI. All rights reserved.
      </div>
    </footer>
  );
}

export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}

/** FAQ list with a clear one-line separator between every Q&A pair. */
export function FaqList({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="not-prose mt-6 divide-y divide-border/70 rounded-xl border border-border/70 bg-card/30">
      {items.map(({ q, a }) => (
        <div key={q} className="px-5 py-5">
          <h3 className="font-display text-base font-semibold text-foreground">{q}</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{a}</p>
        </div>
      ))}
    </div>
  );
}

/** Section divider used to break long legal/marketing copy into readable blocks. */
export function Rule() {
  return <hr className="my-8 border-border/60" />;
}
