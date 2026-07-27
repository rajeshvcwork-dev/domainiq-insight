import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function assertAdmin(supabase: any, userId: string) {
  const { data, error } = await supabase.rpc("has_role", {
    _user_id: userId,
    _role: "admin",
  });
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Forbidden: admin only");
}

export const adminListUsers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [{ data: profiles }, { data: roles }, { data: orders }] = await Promise.all([
      supabaseAdmin
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500),
      supabaseAdmin.from("user_roles").select("user_id, role"),
      supabaseAdmin
        .from("payment_orders")
        .select("user_id, status, amount_paise, created_at")
        .order("created_at", { ascending: false }),
    ]);

    const roleMap = new Map<string, string[]>();
    for (const r of roles ?? []) {
      const arr = roleMap.get(r.user_id) ?? [];
      arr.push(r.role);
      roleMap.set(r.user_id, arr);
    }
    const paidMap = new Map<string, number>();
    for (const o of orders ?? []) {
      if (o.status === "paid") paidMap.set(o.user_id, (paidMap.get(o.user_id) ?? 0) + o.amount_paise);
    }

    return (profiles ?? []).map((p) => ({
      ...p,
      roles: roleMap.get(p.user_id) ?? ["user"],
      total_paid_paise: paidMap.get(p.user_id) ?? 0,
    }));
  });

export const adminListPayments = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin
      .from("payment_orders")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);
    return data ?? [];
  });

export const adminGetSettings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { data } = await context.supabase.from("app_settings").select("*").eq("id", 1).maybeSingle();
    return data;
  });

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
    const { error } = await context.supabase.from("app_settings").update(data).eq("id", 1);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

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
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("credits")
      .eq("user_id", data.user_id)
      .maybeSingle();
    if (!profile) throw new Error("User not found");

    const newCredits = Math.max(0, (profile.credits ?? 0) + data.delta);
    await supabaseAdmin
      .from("profiles")
      .update({ credits: newCredits })
      .eq("user_id", data.user_id);

    await supabaseAdmin.from("credit_ledger").insert({
      user_id: data.user_id,
      delta: data.delta,
      reason: `admin_adjustment: ${data.reason}`,
    });

    return { credits: newCredits };
  });

export const adminSetUserStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        user_id: z.string().uuid(),
        status: z.enum(["pending_payment", "active", "suspended"]),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("profiles").update({ status: data.status }).eq("user_id", data.user_id);
    return { ok: true };
  });

/**
 * Mark a paid order as refunded. This also deactivates the user's account and
 * zeroes remaining credits, per the refund policy.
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
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: order } = await supabaseAdmin
      .from("payment_orders")
      .select("*")
      .eq("id", data.order_id)
      .maybeSingle();
    if (!order) throw new Error("Order not found");
    if (order.status === "refunded") return { ok: true, alreadyRefunded: true };

    await supabaseAdmin
      .from("payment_orders")
      .update({
        status: "refunded",
        refunded_at: new Date().toISOString(),
        refund_note: data.note ?? "Refund issued by admin",
      })
      .eq("id", order.id);

    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("credits")
      .eq("user_id", order.user_id)
      .maybeSingle();

    await supabaseAdmin
      .from("profiles")
      .update({ status: "suspended", credits: 0 })
      .eq("user_id", order.user_id);

    if ((profile?.credits ?? 0) > 0) {
      await supabaseAdmin.from("credit_ledger").insert({
        user_id: order.user_id,
        delta: -(profile?.credits ?? 0),
        reason: "refund_issued",
        metadata: { order_id: order.id },
      });
    }

    return { ok: true };
  });
