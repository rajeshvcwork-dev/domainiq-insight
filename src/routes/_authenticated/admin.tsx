import { createFileRoute, Outlet, Link, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Gauge, Users, CreditCard, Settings as SettingsIcon, ArrowLeft, ReceiptText } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin")({
  ssr: false,
  beforeLoad: async () => {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) throw redirect({ to: "/auth" });
    const { data, error } = await supabase.rpc("has_role", {
      _user_id: userData.user.id,
      _role: "admin",
    });
    if (error || !data) throw redirect({ to: "/" });
  },
  component: AdminLayout,
});

function AdminLayout() {
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
        <Link to="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-brand">
            <Gauge className="h-4 w-4 text-primary-foreground" />
          </div>
          <span className="font-display text-lg font-semibold tracking-tight">
            Domain<span className="text-gradient-brand">IQ</span>{" "}
            <span className="ml-1 rounded bg-primary/20 px-1.5 py-0.5 text-[10px] uppercase tracking-widest text-primary">
              Admin
            </span>
          </span>
        </Link>
        <Link to="/" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-3 w-3" /> Back to app
        </Link>
      </header>

      <div className="mx-auto flex max-w-7xl gap-8 px-6 pb-16">
        <aside className="w-52 flex-shrink-0">
          <nav className="space-y-1 text-sm">
            <Link
              to="/admin"
              activeProps={{ className: "bg-primary/10 text-primary" }}
              activeOptions={{ exact: true }}
              className="flex items-center gap-2 rounded-md px-3 py-2 transition hover:bg-card/60"
            >
              <Users className="h-4 w-4" /> Users
            </Link>
            <Link
              to="/admin/payments"
              activeProps={{ className: "bg-primary/10 text-primary" }}
              className="flex items-center gap-2 rounded-md px-3 py-2 transition hover:bg-card/60"
            >
              <CreditCard className="h-4 w-4" /> Payments
            </Link>
            <Link
              to="/admin/refunds"
              activeProps={{ className: "bg-primary/10 text-primary" }}
              className="flex items-center gap-2 rounded-md px-3 py-2 transition hover:bg-card/60"
            >
              <ReceiptText className="h-4 w-4" /> Refunds
            </Link>
            <Link
              to="/admin/settings"
              activeProps={{ className: "bg-primary/10 text-primary" }}
              className="flex items-center gap-2 rounded-md px-3 py-2 transition hover:bg-card/60"
            >
              <SettingsIcon className="h-4 w-4" /> Settings
            </Link>
          </nav>
        </aside>
        <main className="flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
