import { createServerFn } from "@tanstack/react-start";
import { getRequest, setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";

import { DomainInputSchema, runAnalysis, type Analysis, type AnalysisResult } from "./analyze.server";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const PREVIEW_COOKIE = "domainiq_preview_used";

export type { Analysis, AnalysisResult };

/** Anonymous single-shot preview. Cookie-gated (30 days). */
export const analyzeDomainPreview = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => DomainInputSchema.parse(input))
  .handler(async ({ data }): Promise<AnalysisResult> => {
    const req = getRequest();
    const cookieHeader = req?.headers.get("cookie") ?? "";
    if (cookieHeader.includes(`${PREVIEW_COOKIE}=1`)) {
      throw new Error(
        "Free preview already used. Please sign up to continue analyzing domains.",
      );
    }
    const result = await runAnalysis(data.domain);
    setResponseHeader(
      "Set-Cookie",
      `${PREVIEW_COOKIE}=1; Path=/; Max-Age=2592000; SameSite=Lax; Secure; HttpOnly`,
    );
    return result;
  });

/** Authenticated analysis. Consumes 1 credit (or unlimited for admins). */
export const analyzeDomain = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => DomainInputSchema.parse(input))
  .handler(async ({ data, context }): Promise<AnalysisResult> => {
    const normalized = data.domain.trim().toLowerCase();
    const [profileRes, rolesRes, settingsRes] = await Promise.all([
      context.supabase
        .from("profiles")
        .select("credits, status")
        .eq("user_id", context.userId)
        .maybeSingle(),
      context.supabase.from("user_roles").select("role").eq("user_id", context.userId),
      context.supabase.from("app_settings").select("credits_per_search").eq("id", 1).maybeSingle(),
    ]);
    const roles = (rolesRes.data ?? []).map((r) => r.role as string);
    const isAdmin = roles.includes("admin");
    const cost = settingsRes.data?.credits_per_search ?? 1;
    const profile = profileRes.data;
    if (!isAdmin) {
      if (!profile || profile.status !== "active") throw new Error("PAYMENT_REQUIRED");
      if ((profile.credits ?? 0) < cost) throw new Error("INSUFFICIENT_CREDITS");
    }

    const result = await runAnalysis(data.domain);

    // Debit only after a complete report has been generated.
    const { data: remaining, error: rpcError } = await context.supabase.rpc(
      "consume_credit",
      { _domain: data.domain },
    );
    if (rpcError) {
      const msg = rpcError.message ?? "";
      if (msg.includes("payment_required")) throw new Error("PAYMENT_REQUIRED");
      if (msg.includes("insufficient_credits")) throw new Error("INSUFFICIENT_CREDITS");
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

/** Lightweight account snapshot used to gate the analyze button. */
export const getAnalyzeAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [profileRes, rolesRes] = await Promise.all([
      context.supabase
        .from("profiles")
        .select("credits, status, email")
        .eq("user_id", context.userId)
        .maybeSingle(),
      context.supabase.from("user_roles").select("role").eq("user_id", context.userId),
    ]);
    const roles = (rolesRes.data ?? []).map((r) => r.role as string);
    const claims = context.claims as { user_metadata?: Record<string, unknown>; email?: string };
    const nameValue = claims.user_metadata?.full_name ?? claims.user_metadata?.name ?? claims.user_metadata?.user_name;
    return {
      email: profileRes.data?.email ?? null,
      name: typeof nameValue === "string" && nameValue.trim() ? nameValue.trim() : null,
      credits: profileRes.data?.credits ?? 0,
      status: profileRes.data?.status ?? "pending_payment",
      isAdmin: roles.includes("admin"),
    };
  });


export const chatAboutDomain = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        report: z.unknown(),
        history: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string() })),
        message: z.string().min(1),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("LOVABLE_API_KEY not configured");
    const gateway = createLovableAiGatewayProvider(key);
    const model = gateway("openai/gpt-5.5");

    const { text } = await generateText({
      model,
      messages: [
        {
          role: "system",
          content: `You are DomainIQ, an AI domain-investment advisor. Answer the user's questions about the following analysis. Be concise, specific, and cite the numbers from the report. Report JSON:\n\n${JSON.stringify(data.report).slice(0, 12000)}`,
        },
        ...data.history,
        { role: "user", content: data.message },
      ],
    });
    return { text };
  });
