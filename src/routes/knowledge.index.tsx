import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, Sparkles, TrendingUp } from "lucide-react";

import { PageShell } from "@/components/site-chrome";
import { getKnowledgeIndex } from "@/lib/knowledge.functions";
import { KNOWLEDGE_SECTIONS, sectionLabel, type ArticleListItem } from "@/lib/knowledge-shared";

const TITLE = "Domain Knowledge Center — Guides, Dictionary & Academy | DomainIQ";
const DESC =
  "Free, in-depth guides on domain valuation, expired domains, backlinks, WHOIS, trademarks and SEO — the reference library behind every DomainIQ report.";

export const Route = createFileRoute("/knowledge/")({
  loader: () => getKnowledgeIndex(),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { name: "keywords", content: "domain knowledge center, domain valuation guide, expired domain guide, domain dictionary, domain investing academy" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://domainiq-insight.lovable.app/knowledge" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESC },
    ],
    links: [{ rel: "canonical", href: "https://domainiq-insight.lovable.app/knowledge" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "DomainIQ Knowledge Center",
          description: DESC,
          url: "https://domainiq-insight.lovable.app/knowledge",
        }),
      },
    ],
  }),
  component: KnowledgeIndex,
});

function ArticleCard({ article }: { article: ArticleListItem }) {
  return (
    <Link
      to="/knowledge/$slug"
      params={{ slug: article.slug }}
      className="block rounded-xl border border-border/70 bg-card/40 p-5 transition hover:border-primary/60"
    >
      <div className="text-[11px] uppercase tracking-wide text-primary">{sectionLabel(article.section)}</div>
      <h3 className="mt-2 font-display text-base font-semibold text-foreground">{article.title}</h3>
      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
        {article.meta_description ?? article.executive_summary}
      </p>
      <div className="mt-3 text-xs text-muted-foreground">{article.reading_minutes} min read</div>
    </Link>
  );
}

function KnowledgeIndex() {
  const data = Route.useLoaderData() as {
    all: ArticleListItem[];
    cornerstone: ArticleListItem[];
    featured: ArticleListItem[];
    popular: ArticleListItem[];
    latest: ArticleListItem[];
  };

  return (
    <PageShell>
      <div className="mx-auto max-w-6xl px-6 py-12">
        <header className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/50 px-3 py-1 text-xs text-muted-foreground">
            <BookOpen className="h-3.5 w-3.5 text-primary" /> Knowledge Center
          </div>
          <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight md:text-4xl">
            Everything you need to buy, value and vet a domain name
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {DESC} Every metric in a DomainIQ report links straight into these articles, so you always know what a
            number means before you act on it.
          </p>
        </header>

        {data.cornerstone.length > 0 && (
          <section className="mt-12">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
              <Sparkles className="h-4 w-4 text-primary" /> Cornerstone articles
            </h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {data.cornerstone.map((a) => (
                <ArticleCard key={a.slug} article={a} />
              ))}
            </div>
          </section>
        )}

        {data.popular.length > 0 && (
          <section className="mt-12">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
              <TrendingUp className="h-4 w-4 text-primary" /> Most read
            </h2>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {data.popular.map((a) => (
                <ArticleCard key={a.slug} article={a} />
              ))}
            </div>
          </section>
        )}

        {KNOWLEDGE_SECTIONS.map((section) => {
          const items = data.all.filter((a) => a.section === section.key);
          if (!items.length) return null;
          return (
            <section key={section.key} className="mt-14">
              <h2 className="font-display text-xl font-semibold">{section.label}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{section.blurb}</p>
              <div className="mt-4 grid gap-4 md:grid-cols-3">
                {items.map((a) => (
                  <ArticleCard key={a.slug} article={a} />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </PageShell>
  );
}
