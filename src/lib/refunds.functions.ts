import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const IdInput = z.object({ id: z.string().uuid() });

/** Customer: see how the standard policy currently evaluates for them. */
export const getRefundEligibility = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { evaluateEligibility } = await import("./refunds.server");
    return evaluateEligibility(context.supabase, context.userId);
  });

/** Customer: list their own refund requests. */
export const listMyRefundRequests = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("refund_requests")
      .select("*")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

/** Customer or admin: a single request with its conversation thread. */
export const getRefundRequest = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => IdInput.parse(input))
  .handler(async ({ data, context }) => {
    const { data: request, error } = await context.supabase
      .from("refund_requests")
      .select("*")
      .eq("id", data.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!request) throw new Error("Refund request not found");

    const { data: messages } = await context.supabase
      .from("refund_messages")
      .select("*")
      .eq("request_id", data.id)
      .order("created_at", { ascending: true });

    return { request, messages: messages ?? [] };
  });

/**
 * Customer: submit a refund request. Submission is NEVER blocked — requests
 * outside the standard policy are accepted for manual review.
 */
export const submitRefundRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ reason: z.string().min(20).max(4000) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { evaluateEligibility, buildAiEligibilitySummary } = await import("./refunds.server");

    const open = await context.supabase
      .from("refund_requests")
      .select("id")
      .eq("user_id", context.userId)
      .in("status", ["submitted", "under_review", "info_requested"])
      .maybeSingle();
    if (open.data) throw new Error("You already have an open refund request. Please continue that thread instead.");

    const eligibility = await evaluateEligibility(context.supabase, context.userId);
    const ai = await buildAiEligibilitySummary({ reason: data.reason, eligibility });

    const { data: inserted, error } = await context.supabase
      .from("refund_requests")
      .insert({
        user_id: context.userId,
        order_id: eligibility.order_id,
        reason: data.reason,
        customer_email: (context.claims as { email?: string } | undefined)?.email ?? null,
        credits_consumed: eligibility.credits_consumed,
        days_since_payment: eligibility.days_since_payment,
        meets_standard_policy: eligibility.meets_standard_policy,
        eligibility_notes: eligibility.notes,
        ai_summary: ai.summary,
        ai_recommendation: ai.recommendation,
        refund_amount_paise: eligibility.amount_paise,
        status: "submitted",
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);

    await context.supabase.from("refund_messages").insert({
      request_id: inserted.id,
      author_id: context.userId,
      author_role: "customer",
      body: data.reason,
    });

    const { data: profile } = await context.supabase
      .from("profiles")
      .select("credits, status, email")
      .eq("user_id", context.userId)
      .maybeSingle();

    let orderReference: string | null = null;
    if (eligibility.order_id) {
      const { data: order } = await context.supabase
        .from("payment_orders")
        .select("razorpay_order_id")
        .eq("id", eligibility.order_id)
        .maybeSingle();
      orderReference = order?.razorpay_order_id ?? null;
    }

    const { notifyAdminRefundRequest } = await import("./refund-notify.server");
    await notifyAdminRefundRequest({
      request_id: inserted.id,
      user_id: context.userId,
      user_email: profile?.email ?? (context.claims as { email?: string } | undefined)?.email ?? null,
      requested_at: new Date().toISOString(),
      credits: profile?.credits ?? null,
      account_status: profile?.status ?? null,
      eligibility: eligibility.notes,
      meets_standard_policy: eligibility.meets_standard_policy,
      order_reference: orderReference,
    });

    return { id: inserted.id, eligibility };
  });

/** Customer or admin: add a message to a refund thread. */
export const replyToRefundRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        request_id: z.string().uuid(),
        body: z.string().min(2).max(4000),
        as_admin: z.boolean().default(false),
        is_internal: z.boolean().default(false),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    let role: "customer" | "admin" = "customer";
    if (data.as_admin) {
      const { assertAdmin } = await import("./admin.server");
      await assertAdmin(context.supabase, context.userId);
      role = "admin";
    }

    const { error } = await context.supabase.from("refund_messages").insert({
      request_id: data.request_id,
      author_id: context.userId,
      author_role: role,
      body: data.body,
      is_internal: role === "admin" ? data.is_internal : false,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Admin: every refund request, newest first. */
export const adminListRefundRequests = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { assertAdmin } = await import("./admin.server");
    await assertAdmin(context.supabase, context.userId);
    const { data, error } = await context.supabase
      .from("refund_requests")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw new Error(error.message);

    const requests = data ?? [];
    if (requests.length === 0) return [];

    const userIds = Array.from(new Set(requests.map((r) => r.user_id)));
    const orderIds = Array.from(
      new Set(requests.map((r) => r.order_id).filter((id): id is string => Boolean(id))),
    );

    const [profilesRes, ordersRes] = await Promise.all([
      context.supabase.from("profiles").select("user_id, email, credits, status").in("user_id", userIds),
      orderIds.length
        ? context.supabase
            .from("payment_orders")
            .select("id, razorpay_order_id, amount_paise, status")
            .in("id", orderIds)
        : Promise.resolve({ data: [] as any[] }),
    ]);

    const profiles = new Map((profilesRes.data ?? []).map((p) => [p.user_id, p]));
    const orders = new Map(((ordersRes as { data: any[] }).data ?? []).map((o) => [o.id, o]));

    return requests.map((r) => ({
      ...r,
      profile: profiles.get(r.user_id) ?? null,
      order: r.order_id ? orders.get(r.order_id) ?? null : null,
    }));
  });

/**
 * Admin: approve, decline, or request more information. A declined request
 * requires an explanation, which is shown to the customer.
 */
export const adminDecideRefund = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        decision: z.enum(["approve", "decline", "request_info"]),
        note: z.string().max(4000).default(""),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { assertAdmin } = await import("./admin.server");
    await assertAdmin(context.supabase, context.userId);

    if (data.decision !== "request_info" && data.note.trim().length < 10) {
      throw new Error("Please provide an explanation of at least 10 characters — it is shown to the customer.");
    }

    const { data: request, error: readError } = await context.supabase
      .from("refund_requests")
      .select("*")
      .eq("id", data.id)
      .maybeSingle();
    if (readError) throw new Error(readError.message);
    if (!request) throw new Error("Refund request not found");
    if (request.status === "approved" || request.status === "declined") {
      throw new Error(`This request was already ${request.status}. Duplicate processing is not allowed.`);
    }

    const status =
      data.decision === "approve" ? "approved" : data.decision === "decline" ? "declined" : "info_requested";

    const { error } = await context.supabase
      .from("refund_requests")
      .update({
        status,
        admin_note: data.note || null,
        decided_by: data.decision === "request_info" ? null : context.userId,
        decided_at: data.decision === "request_info" ? null : new Date().toISOString(),
      })
      .eq("id", data.id);
    if (error) throw new Error(error.message);

    if (data.note.trim()) {
      await context.supabase.from("refund_messages").insert({
        request_id: data.id,
        author_id: context.userId,
        author_role: "admin",
        body: data.note,
      });
    }

    // Approving a refund settles the payment and closes the paid account,
    // matching the published refund policy.
    if (data.decision === "approve") {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

      if (request.order_id) {
        await supabaseAdmin
          .from("payment_orders")
          .update({
            status: "refunded",
            refunded_at: new Date().toISOString(),
            refund_note: data.note || "Refund approved via refund management",
          })
          .eq("id", request.order_id);
      }

      const { data: profile } = await supabaseAdmin
        .from("profiles")
        .select("credits")
        .eq("user_id", request.user_id)
        .maybeSingle();

      await supabaseAdmin
        .from("profiles")
        .update({ status: "suspended", credits: 0 })
        .eq("user_id", request.user_id);

      if ((profile?.credits ?? 0) > 0) {
        await supabaseAdmin.from("credit_ledger").insert({
          user_id: request.user_id,
          delta: -(profile?.credits ?? 0),
          reason: "refund_approved",
          metadata: { refund_request_id: data.id },
        });
      }
    }

    return { ok: true, status };
  });
