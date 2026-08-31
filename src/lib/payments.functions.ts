import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Public: get the values needed to display current pricing.
 * Only exposes commercial settings that are safe to display publicly.
 */
export const getPublicPricing = createServerFn({ method: "GET" })
  .handler(async () => {
    const { supabaseAdmin } = await import(
      "@/integrations/supabase/client.server"
    );

    const { data, error } = await supabaseAdmin
      .from("app_settings")
      .select("registration_fee_paise, signup_credits, credits_per_search")
      .eq("id", 1)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to load pricing: ${error.message}`);
    }

    if (!data) {
      throw new Error("Pricing settings are unavailable.");
    }

    return {
      registration_fee_paise: data.registration_fee_paise,
      signup_credits: data.signup_credits,
      credits_per_search: data.credits_per_search,
    };
  });

/** Fetch current profile + settings for signed-in user. */
export const getMyAccount = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [profileRes, rolesRes, settingsRes, ledgerRes, ordersRes] = await Promise.all([
      context.supabase
        .from("profiles")
        .select("*")
        .eq("user_id", context.userId)
        .maybeSingle(),
      context.supabase.from("user_roles").select("role").eq("user_id", context.userId),
      context.supabase.from("app_settings").select("*").eq("id", 1).maybeSingle(),
      context.supabase
        .from("credit_ledger")
        .select("*")
        .eq("user_id", context.userId)
        .order("created_at", { ascending: false })
        .limit(50),
      context.supabase
        .from("payment_orders")
        .select("*")
        .eq("user_id", context.userId)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

    return {
      profile: profileRes.data,
      roles: (rolesRes.data ?? []).map((r) => r.role as string),
      settings: settingsRes.data,
      ledger: ledgerRes.data ?? [],
      orders: ordersRes.data ?? [],
    };
  });

/** Create a Razorpay order for the registration fee. */
export const createRegistrationOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) throw new Error("Razorpay is not configured");

    const { data: settings } = await context.supabase
      .from("app_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();
    if (!settings) throw new Error("Missing app settings");

    const amount = settings.registration_fee_paise;
    const currency = settings.currency;
    const receipt = `reg_${context.userId.slice(0, 8)}_${Date.now()}`;

    const authHeader = "Basic " + btoa(`${keyId}:${keySecret}`);
    const rpRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: authHeader },
      body: JSON.stringify({
        amount,
        currency,
        receipt,
        notes: { user_id: context.userId, purpose: "registration" },
      }),
    });
    if (!rpRes.ok) {
      const text = await rpRes.text();
      throw new Error(`Razorpay order creation failed: ${text}`);
    }
    const order = (await rpRes.json()) as { id: string; amount: number; currency: string };

    // Persist order via service role (bypass RLS insert for cross-user safety)
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("payment_orders").insert({
      user_id: context.userId,
      razorpay_order_id: order.id,
      amount_paise: order.amount,
      currency: order.currency,
      status: "created",
      credits_awarded: settings.signup_credits,
    });

    return {
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId,
      credits: settings.signup_credits,
    };
  });

/** Client-side verify (post-checkout callback) using signature check. */
export const verifyPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        razorpay_order_id: z.string(),
        razorpay_payment_id: z.string(),
        razorpay_signature: z.string(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) throw new Error("Razorpay is not configured");

    const payload = `${data.razorpay_order_id}|${data.razorpay_payment_id}`;
    const enc = new TextEncoder();
    const cryptoKey = await crypto.subtle.importKey(
      "raw",
      enc.encode(keySecret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const sigBuf = await crypto.subtle.sign("HMAC", cryptoKey, enc.encode(payload));
    const expected = Array.from(new Uint8Array(sigBuf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    if (expected !== data.razorpay_signature) {
      throw new Error("Invalid payment signature");
    }

    // Fetch order to know credit amount
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: order } = await supabaseAdmin
      .from("payment_orders")
      .select("*")
      .eq("razorpay_order_id", data.razorpay_order_id)
      .maybeSingle();
    if (!order) throw new Error("Order not found");
    if (order.user_id !== context.userId) throw new Error("Order does not belong to user");
    if (order.status === "paid") return { alreadyPaid: true };

    let credits = order.credits_awarded;
    if (credits == null) {
      const { data: settings } = await supabaseAdmin
        .from("app_settings")
        .select("signup_credits")
        .eq("id", 1)
        .maybeSingle();
      credits = settings?.signup_credits ?? null;
    }
    if (credits == null) {
      throw new Error("Credit settings are unavailable");
    }
    const awardedCredits = credits;

    await supabaseAdmin
      .from("payment_orders")
      .update({
        status: "paid",
        razorpay_payment_id: data.razorpay_payment_id,
      })
      .eq("id", order.id);

    // Fetch current credits and increment
    const { data: currentProfile } = await supabaseAdmin
      .from("profiles")
      .select("credits")
      .eq("user_id", context.userId)
      .maybeSingle();

    await supabaseAdmin
      .from("profiles")
      .update({
        credits: (currentProfile?.credits ?? 0) + awardedCredits,
        status: "active",
      })
      .eq("user_id", context.userId);

    await supabaseAdmin.from("credit_ledger").insert({
      user_id: context.userId,
      delta: awardedCredits,
      reason: "registration_payment",
      metadata: { order_id: data.razorpay_order_id, payment_id: data.razorpay_payment_id },
    });

    return { success: true, credits: awardedCredits };
  });
