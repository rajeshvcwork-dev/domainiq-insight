import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { Loader2, Gauge, CheckCircle2, CreditCard } from "lucide-react";

import { getMyAccount, createRegistrationOrder, verifyPayment } from "@/lib/payments.functions";
import { formatRupees } from "@/lib/pricing";

export const Route = createFileRoute("/_authenticated/checkout")({
  head: () => ({
    meta: [
      { title: "Activate your account — DomainIQ AI" },
      { name: "description", content: "A one-time activation payment unlocks your domain intelligence credits." },
    ],
  }),
  component: CheckoutPage,
});

declare global {
  interface Window {
    Razorpay: any;
  }
}

function CheckoutPage() {
  const navigate = useNavigate();
  const fetchAccount = useServerFn(getMyAccount);
  const createOrder = useServerFn(createRegistrationOrder);
  const verify = useServerFn(verifyPayment);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const account = useQuery({ queryKey: ["account"], queryFn: () => fetchAccount() });

  // Load Razorpay script once
  useEffect(() => {
    if (document.getElementById("rzp-checkout")) return;
    const s = document.createElement("script");
    s.id = "rzp-checkout";
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    document.body.appendChild(s);
  }, []);

  // If already active → skip
  useEffect(() => {
    if (account.data?.profile?.status === "active") {
      navigate({ to: "/" });
    }
  }, [account.data, navigate]);

  async function handlePay() {
    setBusy(true);
    setError(null);
    try {
      const order = await createOrder();
      const options = {
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "DomainIQ AI",
        description: `${order.credits} credits activation`,
        order_id: order.orderId,
        prefill: {
          email: account.data?.profile?.email ?? "",
          contact: account.data?.profile?.mobile ?? "",
        },
        theme: { color: "#7c3aed" },
        handler: async (response: {
          razorpay_payment_id: string;
          razorpay_order_id: string;
          razorpay_signature: string;
        }) => {
          try {
            await verify({ data: response });
            navigate({ to: "/" });
          } catch (e: any) {
            setError(e.message ?? "Verification failed");
          }
        },
        modal: {
          ondismiss: () => setBusy(false),
        },
      };
      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", (resp: any) => {
        setError(resp.error?.description ?? "Payment failed");
        setBusy(false);
      });
      rzp.open();
    } catch (e: any) {
      setError(e.message ?? "Could not start checkout");
      setBusy(false);
    }
  }

  if (account.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  const settings = account.data?.settings;
  const priceText = settings ? formatRupees(settings.registration_fee_paise) : "…";
  const creditsText = settings ? settings.signup_credits.toLocaleString("en-IN") : "…";
  const perSearchText = settings ? String(settings.credits_per_search) : "…";
  const creditLabel = settings && settings.credits_per_search === 1 ? "credit" : "credits";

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
      </header>

      <main className="mx-auto max-w-2xl px-6 py-10">
        <div className="panel p-8">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-primary">
            <CreditCard className="h-4 w-4" /> Activate account
          </div>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">
             One payment. {creditsText} domain reports.
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Signed in as <span className="font-medium text-foreground">{account.data?.profile?.email}</span>
          </p>

          <div className="mt-8 rounded-xl border border-border bg-card/40 p-6">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-muted-foreground">Registration fee</span>
               <span className="font-display text-3xl font-semibold">{priceText}</span>
            </div>
            <div className="mt-3 flex items-baseline justify-between text-sm">
              <span className="text-muted-foreground">Credits granted</span>
               <span className="font-semibold">{creditsText}</span>
            </div>
            <div className="mt-3 flex items-baseline justify-between text-sm">
              <span className="text-muted-foreground">Cost per domain analysis</span>
               <span>{perSearchText} {creditLabel}</span>
            </div>
          </div>

          <ul className="mt-6 space-y-2 text-sm">
            {["Full 7-agent AI due-diligence report", "Ask-anything AI analyst chat", "Wayback timeline + security posture", "Aftermarket valuation range"].map((f) => (
              <li key={f} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" />
                <span>{f}</span>
              </li>
            ))}
          </ul>

          <button
            onClick={handlePay}
            disabled={busy}
            className="mt-8 flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-brand px-4 py-3 text-sm font-semibold text-primary-foreground shadow-lg transition hover:opacity-95 disabled:opacity-50"
          >
             {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : `Pay ${priceText} and activate`}
          </button>

          {error && (
            <p className="mt-4 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive-foreground">
              {error}
            </p>
          )}

          <p className="mt-6 text-center text-xs text-muted-foreground">
            Payments are processed securely by Razorpay. You will receive a confirmation email.
          </p>
        </div>
      </main>
    </div>
  );
}
