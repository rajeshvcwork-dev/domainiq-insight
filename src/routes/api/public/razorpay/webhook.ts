import { createFileRoute } from "@tanstack/react-router";

async function hmacSha256Hex(secret: string, body: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const buf = await crypto.subtle.sign("HMAC", key, enc.encode(body));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export const Route = createFileRoute("/api/public/razorpay/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
        if (!secret) return new Response("not configured", { status: 500 });

        const signature = request.headers.get("x-razorpay-signature") ?? "";
        const body = await request.text();
        const expected = await hmacSha256Hex(secret, body);
        if (!timingSafeEqual(signature, expected)) {
          return new Response("invalid signature", { status: 401 });
        }

        let event: any;
        try {
          event = JSON.parse(body);
        } catch {
          return new Response("bad json", { status: 400 });
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        // Handle payment.captured: mark order paid, award credits, activate
        if (event.event === "payment.captured") {
          const payment = event.payload?.payment?.entity;
          if (payment?.order_id && payment?.id) {
            const { data: order } = await supabaseAdmin
              .from("payment_orders")
              .select("*")
              .eq("razorpay_order_id", payment.order_id)
              .maybeSingle();
            if (order && order.status !== "paid") {
              const credits = order.credits_awarded ?? 500;
              await supabaseAdmin
                .from("payment_orders")
                .update({
                  status: "paid",
                  razorpay_payment_id: payment.id,
                })
                .eq("id", order.id);

              const { data: profile } = await supabaseAdmin
                .from("profiles")
                .select("credits")
                .eq("user_id", order.user_id)
                .maybeSingle();

              await supabaseAdmin
                .from("profiles")
                .update({
                  credits: (profile?.credits ?? 0) + credits,
                  status: "active",
                })
                .eq("user_id", order.user_id);

              await supabaseAdmin.from("credit_ledger").insert({
                user_id: order.user_id,
                delta: credits,
                reason: "registration_payment_webhook",
                metadata: { order_id: payment.order_id, payment_id: payment.id },
              });
            }
          }
        } else if (event.event === "payment.failed") {
          const payment = event.payload?.payment?.entity;
          if (payment?.order_id) {
            await supabaseAdmin
              .from("payment_orders")
              .update({ status: "failed" })
              .eq("razorpay_order_id", payment.order_id);
          }
        }

        return new Response("ok", { status: 200 });
      },
    },
  },
});
