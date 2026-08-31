import { createServerFn } from "@tanstack/react-start";
import {
  getRequest,
  setResponseHeader,
} from "@tanstack/react-start/server";
import { z } from "zod";

import {
  chatAboutAnalysis,
  DomainInputSchema,
  runAnalysis,
  type Analysis,
  type AnalysisResult,
} from "./analyze.server";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type { Analysis, AnalysisResult };

/**
 * Anonymous single-shot preview. Cookie-gated (30 days).
 */
export const analyzeDomainPreview = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => DomainInputSchema.parse(input))
  .handler(async ({ data }) => {
    const previewCookie = "domainiq_preview_used";

    const req = getRequest();
    const cookieHeader = req?.headers.get("cookie") ?? "";

    if (cookieHeader.includes(`${previewCookie}=1`)) {
      throw new Error(
        "Free preview already used. Please sign up to continue analyzing domains.",
      );
    }

    const result = await runAnalysis(data.domain);

    setResponseHeader(
      "Set-Cookie",
      `${previewCookie}=1; Path=/; Max-Age=2592000; SameSite=Lax; Secure; HttpOnly`,
    );

    return result;
  });

/**
 * Authenticated analysis.
 * Consumes the configured per-search credit cost (or unlimited for admins).
 */
export const analyzeDomain = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => DomainInputSchema.parse(input))
  .handler(async ({ data, context }) => {
    const normalized = data.domain.trim().toLowerCase();

    const [profileRes, rolesRes, settingsRes] = await Promise.all([
      context.supabase
        .from("profiles")
        .select("credits, status")
        .eq("user_id", context.userId)
        .maybeSingle(),

      context.supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", context.userId),

      context.supabase
        .from("app_settings")
        .select("credits_per_search")
        .eq("id", 1)
        .maybeSingle(),
    ]);

    if (profileRes.error) {
      console.error("[Analyze] profiles query failed:", {
        userId: context.userId,
        error: profileRes.error,
      });

      throw new Error(
        `Unable to read account profile: ${profileRes.error.message}`,
      );
    }

    if (rolesRes.error) {
      console.error("[Analyze] user_roles query failed:", {
        userId: context.userId,
        error: rolesRes.error,
      });

      throw new Error(
        `Unable to read account roles: ${rolesRes.error.message}`,
      );
    }

    const roles = (rolesRes.data ?? []).map((r) => r.role as string);
    const isAdmin = roles.includes("admin");

    if (settingsRes.error || !settingsRes.data) {
      console.error("[Analyze] pricing settings query failed:", {
        error: settingsRes.error,
      });
      throw new Error("Pricing settings are unavailable");
    }

    const cost = settingsRes.data.credits_per_search;
    const profile = profileRes.data;

    if (!isAdmin) {
      if (profile && (profile.status === "suspended" || profile.status === "inactive")) {
        throw new Error("ACCOUNT_SUSPENDED");
      }

      if (!profile || profile.status !== "active") {
        throw new Error("PAYMENT_REQUIRED");
      }

      if ((profile.credits ?? 0) < cost) {
        throw new Error("INSUFFICIENT_CREDITS");
      }
    }

    const result = await runAnalysis(data.domain);

    const { data: remaining, error: rpcError } =
      await context.supabase.rpc("consume_credit", {
        _domain: data.domain,
      });

    if (rpcError) {
      const msg = rpcError.message ?? "";

      if (msg.includes("payment_required")) {
        throw new Error("PAYMENT_REQUIRED");
      }

      if (msg.includes("insufficient_credits")) {
        throw new Error("INSUFFICIENT_CREDITS");
      }

      throw new Error(rpcError.message);
    }

    const [countRes] = await Promise.all([
      context.supabase
        .from("domain_searches")
        .select("search_count")
        .eq("user_id", context.userId)
        .eq("domain", normalized)
        .maybeSingle(),
    ]);

    return {
      ...result,
      creditsRemaining: remaining as number,
      searchCount: countRes.data?.search_count ?? 1,
      isAdmin,
    };
  });

/**
 * Lightweight account snapshot used to gate the analyze button.
 */
export const getAnalyzeAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    console.log("[AnalyzeAccess] Checking account:", {
      userId: context.userId,
      email: context.claims?.email,
    });

    const [profileRes, rolesRes] = await Promise.all([
      context.supabase
        .from("profiles")
        .select("credits, status, email")
        .eq("user_id", context.userId)
        .maybeSingle(),

      context.supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", context.userId),
    ]);

    console.log("[AnalyzeAccess] Profile result:", {
      userId: context.userId,
      data: profileRes.data,
      error: profileRes.error,
    });

    console.log("[AnalyzeAccess] Roles result:", {
      userId: context.userId,
      data: rolesRes.data,
      error: rolesRes.error,
    });

    if (profileRes.error) {
      throw new Error(
        `Unable to read profile: ${profileRes.error.message}`,
      );
    }

    if (rolesRes.error) {
      throw new Error(
        `Unable to read roles: ${rolesRes.error.message}`,
      );
    }

    const roles = (rolesRes.data ?? []).map(
      (r) => r.role as string,
    );

    const claims = context.claims as {
      user_metadata?: Record<string, unknown>;
      email?: string;
    };

    const nameValue =
      claims.user_metadata?.full_name ??
      claims.user_metadata?.name ??
      claims.user_metadata?.user_name;

    const profile = profileRes.data;

    return {
      email: profile?.email ?? claims.email ?? null,

      name:
        typeof nameValue === "string" && nameValue.trim()
          ? nameValue.trim()
          : null,

      credits: profile?.credits ?? 0,

      status: profile?.status ?? "pending_payment",

      isAdmin: roles.includes("admin"),
    };
  });

export const chatAboutDomain = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        report: z.unknown(),
        history: z.array(
          z.object({
            role: z.enum(["user", "assistant"]),
            content: z.string(),
          }),
        ),
        message: z.string().min(1),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    return chatAboutAnalysis(data);
  });