// Server-only refund helpers: eligibility evaluation and the advisory AI summary.
import { generateText } from "ai";

import { createLovableAiGatewayProvider } from "./ai-gateway.server";

export const STANDARD_WORKING_DAYS = 7;
export const STANDARD_MAX_CREDITS = 2;

export type Eligibility = {
  meets_standard_policy: boolean;
  credits_consumed: number;
  days_since_payment: number | null;
  working_days_since_payment: number | null;
  order_id: string | null;
  amount_paise: number | null;
  notes: string;
};

function workingDaysBetween(from: Date, to: Date) {
  let days = 0;
  const cursor = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()));
  const end = new Date(Date.UTC(to.getUTCFullYear(), to.getUTCMonth(), to.getUTCDate()));
  while (cursor < end) {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    const dow = cursor.getUTCDay();
    if (dow !== 0 && dow !== 6) days += 1;
  }
  return days;
}

/** Evaluate the standard refund policy for a user. Never blocks submission. */
export async function evaluateEligibility(supabase: any, userId: string): Promise<Eligibility> {
  const [{ data: orders }, { data: ledger }] = await Promise.all([
    supabase
      .from("payment_orders")
      .select("id, status, amount_paise, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase.from("credit_ledger").select("delta, reason").eq("user_id", userId).limit(2000),
  ]);

  const paid = (orders ?? []).find((o: any) => o.status === "paid") ?? null;
  const consumed = (ledger ?? [])
    .filter((l: any) => l.delta < 0)
    .reduce((sum: number, l: any) => sum + Math.abs(l.delta), 0);

  let days: number | null = null;
  let working: number | null = null;
  if (paid) {
    const paidAt = new Date(paid.created_at);
    const now = new Date();
    days = Math.floor((now.getTime() - paidAt.getTime()) / 86_400_000);
    working = workingDaysBetween(paidAt, now);
  }

  const withinWindow = working !== null && working <= STANDARD_WORKING_DAYS;
  const withinCredits = consumed < STANDARD_MAX_CREDITS;
  const meets = Boolean(paid) && withinWindow && withinCredits;

  const notes: string[] = [];
  if (!paid) notes.push("No completed payment was found on this account.");
  if (paid && !withinWindow)
    notes.push(`Request is ${working} working days after payment (standard window is ${STANDARD_WORKING_DAYS}).`);
  if (paid && withinWindow) notes.push(`Within the ${STANDARD_WORKING_DAYS} working day window (${working} days).`);
  if (!withinCredits)
    notes.push(`${consumed} credits consumed (standard policy allows fewer than ${STANDARD_MAX_CREDITS}).`);
  if (withinCredits) notes.push(`${consumed} credit(s) consumed — under the ${STANDARD_MAX_CREDITS} credit limit.`);

  return {
    meets_standard_policy: meets,
    credits_consumed: consumed,
    days_since_payment: days,
    working_days_since_payment: working,
    order_id: paid?.id ?? null,
    amount_paise: paid?.amount_paise ?? null,
    notes: notes.join(" "),
  };
}

/** Advisory only — the administrator always makes the final decision. */
export async function buildAiEligibilitySummary(input: {
  reason: string;
  eligibility: Eligibility;
}): Promise<{ summary: string; recommendation: string }> {
  const { eligibility, reason } = input;
  const deterministic = eligibility.meets_standard_policy
    ? "Approve — the request satisfies both standard policy conditions."
    : "Manual review — the request falls outside the standard policy and needs a human decision.";

  const key = process.env["LOVABLE_API_KEY"];
  if (!key) {
    return { summary: eligibility.notes, recommendation: deterministic };
  }

  try {
    const gateway = createLovableAiGatewayProvider(key);
    const { text } = await generateText({
      model: gateway("google/gemini-2.5-flash"),
      system:
        "You are a refund adjudication assistant for DomainIQ, a paid domain intelligence platform. " +
        "The standard policy allows a full refund when the request is made within 7 working days of payment AND fewer than 2 credits have been consumed. " +
        "Write a neutral 3-4 sentence eligibility summary for a human administrator. State the facts, whether the standard policy is met, and any mitigating circumstances the customer raised. " +
        "Never make the final decision and never promise a refund. End with a single line beginning 'Advisory: '.",
      prompt: [
        `Customer reason: ${reason}`,
        `Meets standard policy: ${eligibility.meets_standard_policy}`,
        `Credits consumed: ${eligibility.credits_consumed}`,
        `Working days since payment: ${eligibility.working_days_since_payment ?? "unknown"}`,
        `Calendar days since payment: ${eligibility.days_since_payment ?? "unknown"}`,
        `System notes: ${eligibility.notes}`,
      ].join("\n"),
    });

    const lines = text.trim().split(/\n+/);
    const advisoryLine = lines.find((l) => /^advisory\s*:/i.test(l.trim()));
    const summary = lines.filter((l) => l !== advisoryLine).join("\n").trim() || eligibility.notes;
    return {
      summary,
      recommendation: advisoryLine ? advisoryLine.replace(/^advisory\s*:\s*/i, "") : deterministic,
    };
  } catch {
    return { summary: eligibility.notes, recommendation: deterministic };
  }
}
