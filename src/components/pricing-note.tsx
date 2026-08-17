import { usePublicPricing } from "@/lib/pricing";

/**
 * Renders the current commercial offer from Admin Settings.
 * Never hard-code the price or credit quantity.
 */
export function PricingNote({ noun = "reports", className }: { noun?: string; className?: string }) {
  const { priceText, creditsText } = usePublicPricing();
  return (
    <p className={className ?? "mt-2 text-xs text-muted-foreground"}>
      1 free preview · {priceText} for {creditsText} {noun}
    </p>
  );
}
