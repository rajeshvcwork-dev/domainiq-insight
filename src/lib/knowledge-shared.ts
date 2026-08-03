// Client-safe constants and types for the DomainIQ Knowledge Center.
// Pure data only — imported by routes, components and server helpers alike.

export type KnowledgeSection = "guides" | "dictionary" | "academy" | "comparison" | "cornerstone";

export const KNOWLEDGE_SECTIONS: {
  key: KnowledgeSection;
  label: string;
  blurb: string;
}[] = [
  {
    key: "cornerstone",
    label: "Cornerstone Articles",
    blurb: "The definitive long-form guides that anchor everything else in the Knowledge Center.",
  },
  {
    key: "guides",
    label: "Domain Guides",
    blurb: "Practical, step-by-step guides for buying, valuing and vetting domain names.",
  },
  {
    key: "dictionary",
    label: "Domain Dictionary",
    blurb: "Plain-language definitions of every term you will meet in a DomainIQ report.",
  },
  {
    key: "academy",
    label: "Domain Academy",
    blurb: "Structured lessons that take you from beginner to confident domain investor.",
  },
  {
    key: "comparison",
    label: "Comparison Articles",
    blurb: "Head-to-head comparisons of extensions, strategies, marketplaces and tools.",
  },
];

export function sectionLabel(section: string) {
  return KNOWLEDGE_SECTIONS.find((s) => s.key === section)?.label ?? "Article";
}

/**
 * Canonical mapping between a report metric and the Knowledge Center article
 * that explains it. Report sections use this to deep-link every metric, and
 * articles use `related_metrics` to link back to the matching report section.
 */
export const METRIC_ARTICLES: Record<string, { slug: string; label: string }> = {
  brandability: { slug: "what-is-brandability", label: "What is Brandability?" },
  whois: { slug: "understanding-whois", label: "Understanding WHOIS" },
  dnssec: { slug: "what-is-dnssec", label: "What is DNSSEC?" },
  trademark: { slug: "trademark-risks", label: "Trademark Risks" },
  seo: { slug: "domain-names-and-seo", label: "Domain Names & SEO" },
  "domain-age": { slug: "does-domain-age-matter", label: "Does Domain Age Matter?" },
  registration: { slug: "domain-registration-explained", label: "Domain Registration Explained" },
  history: { slug: "domain-history-and-archives", label: "Domain History & Archives" },
  security: { slug: "domain-security-signals", label: "Domain Security Signals" },
  technical: { slug: "domain-technical-health", label: "Domain Technical Health" },
  valuation: { slug: "how-domain-valuation-works", label: "How Domain Valuation Works" },
  liquidity: { slug: "domain-liquidity-explained", label: "Domain Liquidity Explained" },
  "comparable-sales": { slug: "comparable-domain-sales", label: "Comparable Domain Sales" },
  negotiation: { slug: "how-to-negotiate-a-domain-purchase", label: "How to Negotiate a Domain Purchase" },
  backlinks: { slug: "domain-backlinks-explained", label: "Domain Backlinks Explained" },
  expired: { slug: "expired-domains-explained", label: "Expired Domains Explained" },
  confidence: { slug: "decision-confidence-explained", label: "Decision Confidence Explained" },
  availability: { slug: "is-this-domain-available", label: "Is This Domain Available?" },
  recommendation: { slug: "how-domainiq-recommendations-work", label: "How DomainIQ Recommendations Work" },
};

export const METRIC_KEYS = Object.keys(METRIC_ARTICLES);

export type ArticleListItem = {
  slug: string;
  section: string;
  title: string;
  meta_description: string | null;
  executive_summary: string;
  keywords: string[];
  related_metrics: string[];
  is_featured: boolean;
  is_cornerstone: boolean;
  view_count: number;
  reading_minutes: number;
  published_at: string | null;
  updated_at: string;
};

export type ArticleFaq = { q: string; a: string };

export type Article = ArticleListItem & {
  id: string;
  meta_title: string | null;
  introduction: string;
  why_it_matters: string;
  body_md: string;
  best_practices: string;
  common_mistakes: string;
  faq: ArticleFaq[];
  is_published: boolean;
};
