// Server-only refund notification. No credentials are ever hard-coded: the
// destination address and transport come from server environment variables.
export type RefundNotification = {
  request_id: string;
  user_id: string;
  user_email: string | null;
  requested_at: string;
  credits: number | null;
  account_status: string | null;
  eligibility: string;
  meets_standard_policy: boolean;
  order_reference: string | null;
};

/**
 * Notifies the configured DomainIQ administrative address that a refund
 * request has been received. If no transport is configured the event is only
 * logged server-side — nothing is ever sent from the browser.
 */
export async function notifyAdminRefundRequest(payload: RefundNotification) {
  const adminEmail = process.env["REFUND_ADMIN_EMAIL"] ?? process.env["ADMIN_EMAIL"] ?? null;
  const webhook = process.env["REFUND_NOTIFY_WEBHOOK_URL"] ?? null;

  const body = {
    subject: "Refund request received",
    to: adminEmail,
    lines: [
      `User email: ${payload.user_email ?? "unknown"}`,
      `User ID: ${payload.user_id}`,
      `Request ID: ${payload.request_id}`,
      `Requested at: ${payload.requested_at}`,
      `Current credits: ${payload.credits ?? "unknown"}`,
      `Account status: ${payload.account_status ?? "unknown"}`,
      `Meets standard policy: ${payload.meets_standard_policy ? "yes" : "no"}`,
      `Eligibility: ${payload.eligibility}`,
      `Order reference: ${payload.order_reference ?? "none"}`,
    ],
  };

  console.log("[Refund] Refund request received", body);

  if (!webhook) return { sent: false, reason: "no_transport_configured" as const };

  try {
    await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return { sent: true as const };
  } catch (error) {
    console.error("[Refund] Notification transport failed:", error);
    return { sent: false, reason: "transport_error" as const };
  }
}
