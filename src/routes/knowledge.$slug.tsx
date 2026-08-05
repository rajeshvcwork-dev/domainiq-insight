import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { Markdown } from "@/components/markdown";
import { FaqList, PageShell, Rule } from "@/components/site-chrome";
import { getArticle } from "@/lib/knowledge.functions";
import { sectionLabel, type Article, type ArticleListItem } from "@/lib/knowledge-shared";

const BASE = "https://domainiq-insight.lovable.app";

export const Route = createFileRoute("/knowledge/$slug")({
  loader: async ({ params }) => {
    const result = await getArticle({ data: { slug: params.slug } });
    if (!result) throw notFound();
    return result as { article: Article; related: ArticleListItem[] };
  },
  head: ({ params, loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "Article unavailable — DomainIQ" }, { name: "robots", content: "noindex" }] };
    }
    const a = loaderData.article;
    const title = a.meta_title ?? `${a.title} | DomainIQ`;
    const desc = a.meta_description ?? a.executive_summary.slice(0, 155);
    const url = `${BASE}/knowledge/${params.slug}`;
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { name: "keywords", content: a.keywords.join(", ") },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: desc },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: a.title,
            description: desc,
            url,
            datePublished: a.published_at,
            dateModified: a.updated_at,
            author: { "@type": "Organization", name: "DomainIQ AI" },
            publisher: { "@type": "Organization", name: "DomainIQ AI" },
          }),
        },
        ...(a.faq.length
          ? [
              {
                type: "application/ld+json",
                children: JSON.stringify({
                  "@context": "https://schema.org",
                  "@type": "FAQPage",
                  mainEntity: a.faq.map((f) => ({
                    "@type": "Question",
                    name: f.q,
                    acceptedAnswer: { "@type": "Answer", text: f.a },
                  })),
                }),
              },
            ]
          : []),
      ],
    };
  },
  component: ArticlePage,
});

function Block({ title, body }: { title: string; body: string }) {
  if (!body.trim()) return null;
  return (
    <section className="mt-8">
      <h2 className="font-display text-xl font-semibold text-foreground">{title}</h2>
      <Markdown source={body} />
    </section>
  );
}

function ArticlePage() {
  const { article, related } = Route.useLoaderData() as { article: Article; related: ArticleListItem[] };

  return (
    <PageShell>
      <article className="mx-auto max-w-3xl px-6 py-12">
        <Link to="/knowledge" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-3.5 w-3.5" /> Knowledge Center
        </Link>
        <div className="mt-4 text-[11px] uppercase tracking-wide text-primary">{sectionLabel(article.section)}</div>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">{article.title}</h1>
        <div className="mt-2 text-xs text-muted-foreground">{article.reading_minutes} min read</div>

        {article.executive_summary && (
          <div className="mt-6 rounded-xl border border-primary/30 bg-primary/5 p-5">
            <div className="text-xs font-semibold uppercase tracking-wide text-primary">Executive summary</div>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{article.executive_summary}</p>
          </div>
        )}

        <Block title="Introduction" body={article.introduction} />
        <Rule />
        <Block title="Why it matters" body={article.why_it_matters} />
        <Rule />
        <Markdown source={article.body_md} />
        <Rule />
        <Block title="Best practices" body={article.best_practices} />
        <Block title="Common mistakes" body={article.common_mistakes} />

        {article.faq.length > 0 && (
          <section className="mt-10">
            <h2 className="font-display text-xl font-semibold">Frequently asked questions</h2>
            <FaqList items={article.faq} />
          </section>
        )}

        {related.length > 0 && (
          <section className="mt-12">
            <h2 className="font-display text-xl font-semibold">Related reading</h2>
            <ul className="mt-4 divide-y divide-border/70 rounded-xl border border-border/70">
              {related.map((r) => (
                <li key={r.slug}>
                  <Link
                    to="/knowledge/$slug"
                    params={{ slug: r.slug }}
                    className="block px-5 py-4 text-sm text-muted-foreground transition hover:text-foreground"
                  >
                    <span className="font-medium text-foreground">{r.title}</span>
                    <span className="mt-1 block text-xs">{r.meta_description}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-12 rounded-xl border border-border/70 bg-card/40 p-6 text-center">
          <div className="font-display text-lg font-semibold">Run this analysis on a real domain</div>
          <p className="mt-2 text-sm text-muted-foreground">
            DomainIQ turns every concept on this page into an evidence-backed report in seconds.
          </p>
          <Link
            to="/"
            className="mt-4 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Analyse a domain
          </Link>
        </div>
      </article>
    </PageShell>
  );
}
