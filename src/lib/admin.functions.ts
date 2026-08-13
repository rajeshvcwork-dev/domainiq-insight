import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function assertAdmin(supabase: any, userId: string) {
  console.log("[Admin] Checking admin role:", userId);

  const { data, error } = await supabase.rpc("has_role", {
    _user_id: userId,
    _role: "admin",
  });

  console.log("[Admin] has_role result:", {
    userId,
    data,
    error: error?.message ?? null,
  });

  if (error) {
    throw new Error(`Admin role check failed: ${error.message}`);
  }

  if (!data) {
    throw new Error("Forbidden: admin only");
  }
}

/**
 * Admin: list all users.
 */
export const adminListUsers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    console.log("[AdminUsers] START", {
      userId: context.userId,
      email: context.claims?.email,
    });

    await assertAdmin(context.supabase, context.userId);

    const { supabaseAdmin } =
      await import("@/integrations/supabase/client.server");

    console.log("[AdminUsers] Service-role client loaded");

    const [profilesRes, rolesRes, ordersRes] = await Promise.all([
      supabaseAdmin
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500),

      supabaseAdmin
        .from("user_roles")
        .select("user_id, role"),

      supabaseAdmin
        .from("payment_orders")
        .select("user_id, status, amount_paise, created_at")
        .order("created_at", { ascending: false }),
    ]);

    console.log("[AdminUsers] Profiles:", {
      count: profilesRes.data?.length ?? 0,
      error: profilesRes.error?.message ?? null,
    });

    console.log("[AdminUsers] Roles:", {
      count: rolesRes.data?.length ?? 0,
      error: rolesRes.error?.message ?? null,
    });

    console.log("[AdminUsers] Orders:", {
      count: ordersRes.data?.length ?? 0,
      error: ordersRes.error?.message ?? null,
    });

    if (profilesRes.error) {
      throw new Error(
        `Failed to load profiles: ${profilesRes.error.message}`,
      );
    }

    if (rolesRes.error) {
      throw new Error(
        `Failed to load roles: ${rolesRes.error.message}`,
      );
    }

    if (ordersRes.error) {
      throw new Error(
        `Failed to load payment orders: ${ordersRes.error.message}`,
      );
    }

    const roleMap = new Map<string, string[]>();

    for (const r of rolesRes.data ?? []) {
      const arr = roleMap.get(r.user_id) ?? [];
      arr.push(r.role);
      roleMap.set(r.user_id, arr);
    }

    const paidMap = new Map<string, number>();

    for (const o of ordersRes.data ?? []) {
      if (o.status === "paid") {
        paidMap.set(
          o.user_id,
          (paidMap.get(o.user_id) ?? 0) + o.amount_paise,
        );
      }
    }

    const result = (profilesRes.data ?? []).map((p) => ({
      ...p,
      roles: roleMap.get(p.user_id) ?? ["user"],
      total_paid_paise: paidMap.get(p.user_id) ?? 0,
    }));

    console.log("[AdminUsers] RESULT:", {
      count: result.length,
    });

    return result;
  });

/**
 * Admin: list payments.
 */
export const adminListPayments = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    console.log("[AdminPayments] START", {
      userId: context.userId,
      email: context.claims?.email,
    });

    await assertAdmin(context.supabase, context.userId);

    const { supabaseAdmin } =
      await import("@/integrations/supabase/client.server");

    const result = await supabaseAdmin
      .from("payment_orders")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);

    console.log("[AdminPayments] RESULT:", {
      count: result.data?.length ?? 0,
      error: result.error?.message ?? null,
    });

    if (result.error) {
      throw new Error(
        `Failed to load payments: ${result.error.message}`,
      );
    }

    return result.data ?? [];
  });

/**
 * Admin: get application settings.
 */
export const adminGetSettings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);

    const { data, error } = await context.supabase
      .from("app_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to load settings: ${error.message}`);
    }

    return data;
  });

/**
 * Admin: update application settings.
 */
export const adminUpdateSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        registration_fee_paise: z.number().int().min(100).max(1_000_000),
        signup_credits: z.number().int().min(1).max(1_000_000),
        credits_per_search: z.number().int().min(1).max(1_000),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);

    const { error } = await context.supabase
      .from("app_settings")
      .update(data)
      .eq("id", 1);

    if (error) {
      throw new Error(`Failed to update settings: ${error.message}`);
    }

    return { ok: true };
  });

/**
 * Admin: adjust user credits.
 */
export const adminAdjustCredits = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        user_id: z.string().uuid(),
        delta: z.number().int(),
        reason: z.string().min(1).max(200),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);

    const { supabaseAdmin } =
      await import("@/integrations/supabase/client.server");

    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("credits")
      .eq("user_id", data.user_id)
      .maybeSingle();

    if (profileError) {
      throw new Error(profileError.message);
    }

    if (!profile) {
      throw new Error("User not found");
    }

    const newCredits = Math.max(
      0,
      (profile.credits ?? 0) + data.delta,
    );

    const { error: updateError } = await supabaseAdmin
      .from("profiles")
      .update({ credits: newCredits })
      .eq("user_id", data.user_id);

    if (updateError) {
      throw new Error(updateError.message);
    }

    const { error: ledgerError } = await supabaseAdmin
      .from("credit_ledger")
      .insert({
        user_id: data.user_id,
        delta: data.delta,
        reason: `admin_adjustment: ${data.reason}`,
      });

    if (ledgerError) {
      throw new Error(ledgerError.message);
    }

    return { credits: newCredits };
  });

/**
 * Admin: change user status.
 */
export const adminSetUserStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        user_id: z.string().uuid(),
        status: z.enum([
          "pending_payment",
          "active",
          "suspended",
        ]),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);

    const { supabaseAdmin } =
      await import("@/integrations/supabase/client.server");

    const { error } = await supabaseAdmin
      .from("profiles")
      .update({ status: data.status })
      .eq("user_id", data.user_id);

    if (error) {
      throw new Error(error.message);
    }

    return { ok: true };
  });

/**
 * Admin: refund a payment order.
 */
export const adminRefundOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        order_id: z.string().uuid(),
        note: z.string().max(300).optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);

    const { supabaseAdmin } =
      await import("@/integrations/supabase/client.server");

    const { data: order, error: orderError } =
      await supabaseAdmin
        .from("payment_orders")
        .select("*")
        .eq("id", data.order_id)
        .maybeSingle();

    if (orderError) {
      throw new Error(orderError.message);
    }

    if (!order) {
      throw new Error("Order not found");
    }

    if (order.status === "refunded") {
      return {
        ok: true,
        alreadyRefunded: true,
      };
    }

    const { error: refundError } = await supabaseAdmin
      .from("payment_orders")
      .update({
        status: "refunded",
        refunded_at: new Date().toISOString(),
        refund_note: data.note ?? "Refund issued by admin",
      })
      .eq("id", order.id);

    if (refundError) {
      throw new Error(refundError.message);
    }

    const { data: profile, error: profileError } =
      await supabaseAdmin
        .from("profiles")
        .select("credits")
        .eq("user_id", order.user_id)
        .maybeSingle();

    if (profileError) {
      throw new Error(profileError.message);
    }

    const { error: updateProfileError } = await supabaseAdmin
      .from("profiles")
      .update({
        status: "suspended",
        credits: 0,
      })
      .eq("user_id", order.user_id);

    if (updateProfileError) {
      throw new Error(updateProfileError.message);
    }

    if ((profile?.credits ?? 0) > 0) {
      const { error: ledgerError } = await supabaseAdmin
        .from("credit_ledger")
        .insert({
          user_id: order.user_id,
          delta: -(profile?.credits ?? 0),
          reason: "refund_issued",
          metadata: {
            order_id: order.id,
          },
        });

      if (ledgerError) {
        throw new Error(ledgerError.message);
      }
    }

    return {
      ok: true,
    };
  });