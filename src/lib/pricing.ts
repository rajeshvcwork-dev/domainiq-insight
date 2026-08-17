import { useEffect, useState } from "react";

import { getPublicPricing } from "@/lib/payments.functions";

export type PublicPricing = {
  registration_fee_paise: number;
  signup_credits: number;
  credits_per_search: number;
};

export function formatRupees(paise: number) {
  const rupees = paise / 100;
  return `₹${rupees.toLocaleString("en-IN", {
    minimumFractionDigits: rupees % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Commercial values always come from Admin Settings (app_settings).
 * Never hard-code a price or credit quantity in the UI.
 */
export function usePublicPricing() {
  const [pricing, setPricing] = useState<PublicPricing | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getPublicPricing()
      .then((data) => {
        if (!cancelled) setPricing(data as PublicPricing);
      })
      .catch((error) => console.error("[Pricing] failed to load:", error))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const priceText = loading ? "…" : pricing ? formatRupees(pricing.registration_fee_paise) : "—";
  const creditsText = loading
    ? "…"
    : pricing
      ? pricing.signup_credits.toLocaleString("en-IN")
      : "—";
  const perSearchText = loading ? "…" : pricing ? String(pricing.credits_per_search) : "—";

  return { pricing, loading, priceText, creditsText, perSearchText };
}
