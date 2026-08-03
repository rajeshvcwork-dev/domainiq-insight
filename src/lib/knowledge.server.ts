// Server-only helpers for the Knowledge Center. Public reads go through a
// publishable-key client (RLS: published articles are readable by anon).
import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";
import type { Article, ArticleFaq, ArticleListItem } from "./knowledge-shared";

export const LIST_COLUMNS =
  "slug, section, title, meta_description, executive_summary, keywords, related_metrics, is_featured, is_cornerstone, view_count, reading_minutes, published_at, updated_at";

export const DETAIL_COLUMNS = `id, ${LIST_COLUMNS}, meta_title, introduction, why_it_matters, body_md, best_practices, common_mistakes, faq, is_published`;

export function publicSupabase() {
  return createClient<Database>(
    process.env["SUPABASE_URL"]!,
    process.env["SUPABASE_PUBLISHABLE_KEY"]!,
    { auth: { storage: undefined, persistSession: false, autoRefreshToken: false } },
  );
}

function normalizeFaq(value: unknown): ArticleFaq[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is { q?: unknown; a?: unknown } => !!v && typeof v === "object")
    .map((v) => ({ q: String(v.q ?? ""), a: String(v.a ?? "") }))
    .filter((v) => v.q && v.a);
}

export async function fetchKnowledgeIndex() {
  const supabase = publicSupabase();
  const { data, error } = await supabase
    .from("knowledge_articles")
    .select(LIST_COLUMNS)
    .eq("is_published", true)
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(300);
  if (error) throw new Error(error.message);
  const all = (data ?? []) as unknown as ArticleListItem[];
  return {
    all,
    cornerstone: all.filter((a) => a.is_cornerstone).slice(0, 8),
    featured: all.filter((a) => a.is_featured).slice(0, 6),
    popular: [...all].sort((a, b) => b.view_count - a.view_count).slice(0, 6),
    latest: all.slice(0, 6),
  };
}

export async function fetchArticleBySlug(slug: string) {
  const supabase = publicSupabase();
  const { data, error } = await supabase
    .from("knowledge_articles")
    .select(DETAIL_COLUMNS)
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const article = { ...(data as unknown as Article), faq: normalizeFaq((data as { faq?: unknown }).faq) };

  const { data: related } = await supabase
    .from("knowledge_articles")
    .select(LIST_COLUMNS)
    .eq("is_published", true)
    .neq("slug", slug)
    .or(
      article.related_metrics.length
        ? `related_metrics.ov.{${article.related_metrics.join(",")}},section.eq.${article.section}`
        : `section.eq.${article.section}`,
    )
    .limit(4);

  void supabase.rpc("bump_article_views", { _slug: slug });

  return { article, related: (related ?? []) as unknown as ArticleListItem[] };
}

export async function searchArticles(query: string, section?: string) {
  const supabase = publicSupabase();
  let q = supabase
    .from("knowledge_articles")
    .select(LIST_COLUMNS)
    .eq("is_published", true)
    .limit(60);
  if (section) q = q.eq("section", section);
  const term = query.trim();
  if (term) {
    const safe = term.replace(/[%,()]/g, " ");
    q = q.or(`title.ilike.%${safe}%,executive_summary.ilike.%${safe}%,body_md.ilike.%${safe}%`);
  }
  const { data, error } = await q.order("view_count", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as ArticleListItem[];
}

export async function fetchArticlesForMetrics(metrics: string[]) {
  if (!metrics.length) return [] as ArticleListItem[];
  const supabase = publicSupabase();
  const { data } = await supabase
    .from("knowledge_articles")
    .select(LIST_COLUMNS)
    .eq("is_published", true)
    .overlaps("related_metrics", metrics)
    .limit(30);
  return (data ?? []) as unknown as ArticleListItem[];
}
