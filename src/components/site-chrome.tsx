import { Link } from "@tanstack/react-router";
import { Gauge } from "lucide-react";
import type { ReactNode } from "react";

export function SiteHeader() {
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
        <Link to="/pricing" className="transition hover:text-foreground">Pricing</Link>
        <Link to="/expired-domain-checker" className="transition hover:text-foreground">Expired Domains</Link>
        <Link to="/domain-valuation" className="transition hover:text-foreground">Valuation</Link>
      </nav>
      <div className="flex items-center gap-2">
        <Link
          to="/auth"
          className="rounded-lg border border-border bg-card/60 px-3 py-1.5 text-sm text-foreground/80 transition hover:border-primary/60"
        >
          Sign in
        </Link>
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
            <li><Link to="/expired-domain-checker" className="hover:text-foreground">Expired domain checker</Link></li>
            <li><Link to="/domain-history" className="hover:text-foreground">Domain history lookup</Link></li>
            <li><Link to="/domain-valuation" className="hover:text-foreground">Domain valuation</Link></li>
            <li><Link to="/backlink-checker" className="hover:text-foreground">Backlink checker</Link></li>
            <li><Link to="/is-expired-domain-worth-buying" className="hover:text-foreground">Is this domain worth buying?</Link></li>
          </ul>
        </div>
        <div>
          <div className="font-semibold text-foreground mb-2">Company</div>
          <ul className="space-y-1.5 text-muted-foreground">
            <li><Link to="/pricing" className="hover:text-foreground">Pricing</Link></li>
            <li><Link to="/contact" className="hover:text-foreground">Contact</Link></li>
          </ul>
        </div>
        <div>
          <div className="font-semibold text-foreground mb-2">Legal</div>
          <ul className="space-y-1.5 text-muted-foreground">
            <li><Link to="/terms" className="hover:text-foreground">Terms &amp; Conditions</Link></li>
            <li><Link to="/privacy" className="hover:text-foreground">Privacy Policy</Link></li>
            <li><Link to="/refund" className="hover:text-foreground">Refund Policy</Link></li>
            <li><Link to="/cancellation" className="hover:text-foreground">Cancellation Policy</Link></li>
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
