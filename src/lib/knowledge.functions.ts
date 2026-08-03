import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const SlugInput = z.object({ slug: z.string().min(1).max(160) });

const ArticleInput = z.object({
  id: z.string().uuid().optional(),
  slug: z
    .string()
    .min(3)
    .max(160)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase words separated by hyphens"),
  section: z.enum(["guides", "dictionary", "academy", "comparison", "cornerstone"]),
  title: z.string().min(3).max(200),
  meta_title: z.string().max(200).optional().nullable(),
  meta_description: z.string().max(320).optional().nullable(),
  executive_summary: z.string().max(4000).default(""),
  introduction: z.string().max(8000).default(""),
  why_it_matters: z.string().max(8000).default(""),
  body_md: z.string().max(80000).default(""),
  best_practices: z.string().max(8000).default(""),
  common_mistakes: z.string().max(8000).default(""),
  faq: z.array(z.object({ q: z.string().min(1).max(300), a: z.string().min(1).max(3000) })).max(25).default([]),
  related_metrics: z.array(z.string().max(60)).max(20).default([]),
  keywords: z.array(z.string().max(80)).max(30).default([]),
  reading_minutes: z.number().int().min(1).max(90).default(6),
  is_published: z.boolean().default(false),
  is_featured: z.boolean().default(false),
  is_cornerstone: z.boolean().default(false),
});

/** Public: everything needed to render the Knowledge Center landing page. */
export const getKnowledgeIndex = createServerFn({ method: "GET" }).handler(async () => {
  const { fetchKnowledgeIndex } = await import("./knowledge.server");
  return fetchKnowledgeIndex();
});

/** Public: one published article plus related reading. */
export const getArticle = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => SlugInput.parse(input))
  .handler(async ({ data }) => {
    const { fetchArticleBySlug } = await import("./knowledge.server");
    return fetchArticleBySlug(data.slug);
  });

/** Public: keyword search across the Knowledge Center. */
export const searchKnowledge = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) =>
    z.object({ q: z.string().max(160).default(""), section: z.string().max(40).optional() }).parse(input),
  )
  .handler(async ({ data }) => {
    const { searchArticles } = await import("./knowledge.server");
    return searchArticles(data.q, data.section);
  });

/** Public: articles that explain the metrics shown in a report. */
export const getArticlesForMetrics = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ metrics: z.array(z.string().max(60)).max(40) }).parse(input))
  .handler(async ({ data }) => {
    const { fetchArticlesForMetrics } = await import("./knowledge.server");
    return fetchArticlesForMetrics(data.metrics);
  });

/** Admin: every article, published or not. */
export const adminListArticles = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { assertAdmin } = await import("./admin.server");
    await assertAdmin(context.supabase, context.userId);
    const { data, error } = await context.supabase
      .from("knowledge_articles")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(500);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

/** Admin: create or update an article. */
export const adminSaveArticle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => ArticleInput.parse(input))
  .handler(async ({ data, context }) => {
    const { assertAdmin } = await import("./admin.server");
    await assertAdmin(context.supabase, context.userId);

    const { id, ...fields } = data;
    const payload = {
      ...fields,
      author_id: context.userId,
      published_at: fields.is_published ? new Date().toISOString() : null,
    };

    if (id) {
      const existing = await context.supabase
        .from("knowledge_articles")
        .select("published_at, is_published")
        .eq("id", id)
        .maybeSingle();
      if (existing.data?.is_published && existing.data.published_at && fields.is_published) {
        payload.published_at = existing.data.published_at;
      }
      const { error } = await context.supabase.from("knowledge_articles").update(payload).eq("id", id);
      if (error) throw new Error(error.message);
      return { ok: true, id };
    }

    const { data: inserted, error } = await context.supabase
      .from("knowledge_articles")
      .insert(payload)
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { ok: true, id: inserted.id };
  });

/** Admin: delete an article. */
export const adminDeleteArticle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { assertAdmin } = await import("./admin.server");
    await assertAdmin(context.supabase, context.userId);
    const { error } = await context.supabase.from("knowledge_articles").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
