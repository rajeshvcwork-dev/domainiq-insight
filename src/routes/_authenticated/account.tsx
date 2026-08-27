import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { Gauge, Coins, LogOut, ShieldCheck, ArrowLeft } from "lucide-react";

import { getMyAccount } from "@/lib/payments.functions";
import { RefundRequestPanel } from "@/components/refund-request-panel";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/account")({
  head: () => ({
    meta: [
      { title: "Your account — DomainIQ AI" },
      { name: "description", content: "Manage your DomainIQ AI credits, payment history, and profile." },
    ],
  }),
  component: AccountPage,
});

function AccountPage() {
  const navigate = useNavigate();
  const fetchAccount = useServerFn(getMyAccount);
  const q = useQuery({ queryKey: ["account"], queryFn: () => fetchAccount() });

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/" });
  }

  const isAdmin = q.data?.roles.includes("admin");

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <Link to="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-brand">
            <Gauge className="h-4 w-4 text-primary-foreground" />
          </div>
          <span className="font-display text-lg font-semibold tracking-tight">
            Domain<span className="text-gradient-brand">IQ</span>
          </span>
        </Link>
        <div className="flex items-center gap-2">
          {isAdmin && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1 rounded-lg border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs text-primary"
            >
              <ShieldCheck className="h-3.5 w-3.5" /> Admin
            </Link>
          )}
          <button
            onClick={signOut}
            className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 pb-16">
        <Link to="/" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-3 w-3" /> Back to analyzer
        </Link>

        <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight">Your account</h1>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="panel p-5">
            <div className="text-xs text-muted-foreground">Email</div>
            <div className="mt-1 truncate font-medium">{q.data?.profile?.email}</div>
          </div>
          <div className="panel p-5">
            <div className="text-xs text-muted-foreground">Status</div>
            <div className="mt-1 font-medium capitalize">{q.data?.profile?.status?.replace("_", " ")}</div>
          </div>
          <div className="panel p-5">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Coins className="h-3.5 w-3.5" /> Credits
            </div>
            <div className="mt-1 font-display text-2xl font-semibold">
              {isAdmin ? "∞" : q.data?.profile?.credits ?? 0}
            </div>
          </div>
        </div>

        <section className="mt-10">
          <h2 className="mb-3 font-display text-lg">Payment history</h2>
          <div className="panel overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-card/40 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-left">Date</th>
                  <th className="px-4 py-3 text-left">Order</th>
                  <th className="px-4 py-3 text-left">Amount</th>
                  <th className="px-4 py-3 text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {q.data?.orders?.length ? q.data.orders.map((o: any) => (
                  <tr key={o.id} className="border-t border-border/50">
                    <td className="px-4 py-3">{new Date(o.created_at).toLocaleString()}</td>
                    <td className="px-4 py-3 font-mono text-xs">{o.razorpay_order_id}</td>
                    <td className="px-4 py-3">₹{(o.amount_paise / 100).toFixed(2)}</td>
                    <td className="px-4 py-3 capitalize">{o.status}</td>
                  </tr>
                )) : (
                  <tr><td colSpan={4} className="px-4 py-6 text-center text-muted-foreground">No payments yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-10">
          <h2 className="mb-3 font-display text-lg">Recent credit activity</h2>
          <div className="panel overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-card/40 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-left">Date</th>
                  <th className="px-4 py-3 text-left">Domain</th>
                  <th className="px-4 py-3 text-left">Reason</th>
                  <th className="px-4 py-3 text-right">Δ</th>
                </tr>
              </thead>
              <tbody>
                {q.data?.ledger?.length ? q.data.ledger.map((l: any) => (
                  <tr key={l.id} className="border-t border-border/50">
                    <td className="px-4 py-3">{new Date(l.created_at).toLocaleString()}</td>
                    <td className="px-4 py-3 font-mono text-xs">{l.domain ?? "—"}</td>
                    <td className="px-4 py-3">{l.reason}</td>
                    <td className={`px-4 py-3 text-right font-mono ${l.delta < 0 ? "text-destructive" : "text-primary"}`}>
                      {l.delta > 0 ? `+${l.delta}` : l.delta}
                    </td>
                  </tr>
                )) : (
                  <tr><td colSpan={4} className="px-4 py-6 text-center text-muted-foreground">No activity yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-10">
          <RefundRequestPanel />
        </section>
      </main>
    </div>
  );
}
