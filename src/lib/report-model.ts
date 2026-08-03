// Shared, deterministic derivation layer for the DomainIQ intelligence report.
// Both the Results Page and the PDF render from this single model, so the two
// stay perfectly in sync. Pure functions only — safe on client and server.

import type { AnalysisResult } from "./analyze.functions";

export const SCORE_WEIGHTS: { key: AgentKey; label: string; weight: number }[] = [
  { key: "registration", label: "Registration", weight: 20 },
  { key: "history", label: "History", weight: 15 },
  { key: "seo", label: "SEO", weight: 10 },
  { key: "security", label: "Security", weight: 15 },
  { key: "brand", label: "Brand", weight: 20 },
  { key: "technical", label: "Technical", weight: 10 },
  { key: "valuation", label: "Valuation", weight: 10 },
];

export type AgentKey =
  | "registration"
  | "history"
  | "seo"
  | "security"
  | "brand"
  | "technical"
  | "valuation";

export type RiskLevel = "Low" | "Medium" | "High";

export type ReportModel = ReturnType<typeof buildReportModel>;

export const REPORT_VERSION = "2.0";
export const AI_MODEL_VERSION = "DomainIQ Ensemble v2 (7-agent)";

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}

function money(n: number) {
  return `$${Math.round(n).toLocaleString()}`;
}

function parseTimestamp(ts?: string) {
  if (!ts || ts.length < 8) return undefined;
  const y = Number(ts.slice(0, 4));
  const m = Number(ts.slice(4, 6));
  const d = Number(ts.slice(6, 8));
  if (!y || !m || !d) return undefined;
  return new Date(Date.UTC(y, m - 1, d));
}

function formatDate(date?: Date) {
  if (!date) return "Not disclosed";
  return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

function stars(n: number) {
  const full = clamp(Math.round(n), 0, 5);
  return "★".repeat(full) + "☆".repeat(5 - full);
}

export function buildReportModel(result: AnalysisResult) {
  const { signals, analysis } = result;
  const domain = signals.domain;
  const parts = domain.split(".").filter(Boolean);
  const tld = parts.length > 1 ? parts[parts.length - 1] : "";
  const core = parts.length > 1 ? parts.slice(0, -1).join("") : domain;

  const agents = analysis.agents;
  const generatedAt = new Date();

  // ---------- Section 1: summary ----------
  const dataPoints = [
    signals.dns.a.length > 0,
    signals.dns.ns.length > 0,
    signals.dns.mx.length > 0,
    signals.http.reachable,
    !!signals.http.title,
    !!signals.wayback.firstSnapshot,
    (signals.wayback.totalYearsIndexed ?? 0) > 2,
    signals.tls.hasHttps,
    signals.tls.hstsEnabled,
    signals.dns.dnssec,
  ];
  const availabilityRatio = dataPoints.filter(Boolean).length / dataPoints.length;
  const confidence = Math.round(clamp(52 + availabilityRatio * 42, 40, 96));

  const investmentStars = clamp(Math.round(analysis.overallScore / 20), 1, 5);
  const investmentRating = `${stars(investmentStars)} ${analysis.recommendation}`;
  const domainStatus =
    signals.dns.a.length || signals.dns.ns.length
      ? signals.http.reachable
        ? "Registered · Active website"
        : "Registered · No live site"
      : "No DNS resolution detected";

  // ---------- Section 2: ownership & registration ----------
  const firstSnap = parseTimestamp(signals.wayback.firstSnapshot);
  const lastSnap = parseTimestamp(signals.wayback.lastSnapshot);
  const ageYears = firstSnap
    ? Math.max(0, (generatedAt.getTime() - firstSnap.getTime()) / (365.25 * 24 * 3600 * 1000))
    : signals.wayback.totalYearsIndexed ?? 0;
  const nsHost = signals.dns.ns[0]?.replace(/\.$/, "") ?? "";
  const registrar = nsHost
    ? `Inferred from nameservers (${nsHost.split(".").slice(-2).join(".")})`
    : "Not publicly disclosed";

  const registration = {
    registrar,
    registrationDate: firstSnap
      ? `On or before ${formatDate(firstSnap)}`
      : "Not publicly disclosed",
    expiryDate: "Not publicly disclosed (registrar-private)",
    domainAge: ageYears >= 1 ? `${ageYears.toFixed(1)} years of visible presence` : "Under 1 year of visible presence",
    whoisPrivacy: "Assumed enabled — WHOIS is redacted for most registrars",
    dnsStatus: signals.dns.a.length || signals.dns.aaaa.length ? "Resolving" : "Not resolving",
    nameservers: signals.dns.ns.length ? signals.dns.ns.map((n) => n.replace(/\.$/, "")) : ["None detected"],
    mailRecords: signals.dns.mx.length ? signals.dns.mx.map((m) => m.replace(/\.$/, "")) : ["No MX records"],
    daysUntilExpiry: "Not publicly disclosed",
    dnssec: signals.dns.dnssec ? "Enabled" : "Not detected",
    lastArchiveActivity: lastSnap ? formatDate(lastSnap) : "No archive activity",
  };

  // ---------- Section 3: AI executive conclusion ----------
  const brandScore = agents.brand.score;
  const executiveConclusion = {
    brandStrength:
      brandScore >= 75
        ? `Strong, concise and highly brandable on .${tld || "—"} — suitable for a primary company identity.`
        : brandScore >= 55
          ? `Workable brand asset with clear category fit, though not a premium one-word name.`
          : `Limited standalone brand equity; best used as a supporting or campaign asset.`,
    investmentPotential:
      analysis.overallScore >= 68
        ? `Above-median investment profile. Fundamentals support acquisition within the indicated range with resale optionality.`
        : analysis.overallScore >= 52
          ? `Balanced profile. Acquire opportunistically at or below the lower bound of the valuation range.`
          : `Below-median profile. Only attractive at a distressed price or for a specific end-user use case.`,
    majorRisks: analysis.risks.slice(0, 3),
    majorOpportunities: analysis.opportunities.slice(0, 3),
    aiRecommendation: `${analysis.recommendation} — indicative fair value ${money(analysis.estimatedValueUsd.low)}–${money(analysis.estimatedValueUsd.high)} with ${confidence}% model confidence.`,
  };

  // ---------- Section 4: weighted score breakdown ----------
  const breakdown = SCORE_WEIGHTS.map((w) => ({
    ...w,
    score: agents[w.key].score,
    contribution: Math.round((agents[w.key].score * w.weight) / 100),
  }));

  // ---------- Section 11: liquidity ----------
  const tldLiquidity = tld === "com" ? 9.2 : ["ai", "io", "co", "app", "net", "org"].includes(tld) ? 7.2 : 4.6;
  const lengthLiquidity = core.length <= 6 ? 9.5 : core.length <= 9 ? 8 : core.length <= 13 ? 6.2 : 4.2;
  const hyphenPenalty = /[-0-9]/.test(core) ? 1.6 : 0;
  const liquidityScore = clamp(
    Number(
      (
        tldLiquidity * 0.35 +
        lengthLiquidity * 0.25 +
        (brandScore / 10) * 0.25 +
        (agents.valuation.score / 10) * 0.15 -
        hyphenPenalty
      ).toFixed(1),
    ),
    1,
    10,
  );
  const liquidity = {
    score: liquidityScore,
    drivers: [
      `Extension: .${tld || "n/a"} scores ${tldLiquidity.toFixed(1)}/10 for resale demand.`,
      `Length: ${core.length} characters in the core name (${lengthLiquidity.toFixed(1)}/10).`,
      `Brandability: agent score ${brandScore}/100 feeds directly into buyer interest.`,
      `Commercial appeal: valuation agent scores ${agents.valuation.score}/100.`,
      `Market demand: ${marketDemandLabel(analysis.overallScore, tld)} for comparable names.`,
    ],
    explanation:
      liquidityScore >= 7.5
        ? "Highly liquid: expect multiple inbound enquiries and a sale window measured in months."
        : liquidityScore >= 5
          ? "Moderately liquid: a realistic sale requires active outbound to end-users."
          : "Illiquid: plan for a long hold or an end-user-only exit.",
  };

  // ---------- Section 5: radar ----------
  const radar = [
    { axis: "Brand", value: agents.brand.score },
    { axis: "SEO", value: agents.seo.score },
    { axis: "History", value: agents.history.score },
    { axis: "Security", value: agents.security.score },
    { axis: "Technical", value: agents.technical.score },
    { axis: "Liquidity", value: Math.round(liquidityScore * 10) },
    { axis: "Commercial", value: agents.valuation.score },
  ];

  // ---------- Section 7: market demand ----------
  const demand = marketDemandLabel(analysis.overallScore, tld);
  const baseIndustries = [
    "AI",
    "SaaS",
    "Technology",
    "Marketing",
    "FinTech",
    "Healthcare",
    "Cybersecurity",
    "Enterprise Software",
  ];
  const industries = Array.from(
    new Set([...(analysis.suggestedIndustries ?? []), ...baseIndustries]),
  ).slice(0, 8);

  // ---------- Section 8: buyer personas ----------
  const buyers = [
    {
      persona: "AI startup",
      fit: tld === "ai" || /ai|ml|intel|neural/.test(core) ? 5 : 3,
      why: `Short, technical-sounding names on .${tld || "—"} read as credible to investors and early adopters.`,
    },
    {
      persona: "SaaS founder",
      fit: brandScore >= 65 ? 5 : 3,
      why: "Pronounceable naming and a clean technical footprint reduce launch friction for a product brand.",
    },
    {
      persona: "Technology company",
      fit: agents.technical.score >= 60 ? 4 : 3,
      why: "Existing DNS and hosting posture makes migration low-effort for an established engineering team.",
    },
    {
      persona: "Domain investor",
      fit: liquidityScore >= 7 ? 5 : liquidityScore >= 5 ? 3 : 2,
      why: `Liquidity of ${liquidityScore}/10 determines how quickly capital can be recycled on resale.`,
    },
    {
      persona: "Digital agency",
      fit: agents.seo.score >= 55 ? 4 : 3,
      why: "Visible history and discoverability signals support client campaign or portfolio use.",
    },
    {
      persona: "Venture-backed startup",
      fit: analysis.overallScore >= 68 ? 4 : 2,
      why: "Funded teams pay a premium for a name that will survive a Series A rebrand review.",
    },
    {
      persona: "Enterprise brand",
      fit: tld === "com" && agents.security.score >= 60 ? 4 : 2,
      why: "Enterprise procurement favours .com with clean security posture and no adverse history.",
    },
  ].sort((a, b) => b.fit - a.fit);

  // ---------- Section 9: use cases ----------
  const useCases = [
    { name: "SaaS product", rating: brandScore >= 70 ? 5 : 4 },
    { name: "AI startup", rating: tld === "ai" || /ai/.test(core) ? 5 : 4 },
    { name: "Marketing platform", rating: agents.seo.score >= 55 ? 4 : 3 },
    { name: "FinTech", rating: agents.security.score >= 65 ? 4 : 3 },
    { name: "E-commerce", rating: tld === "com" ? 4 : 3 },
    { name: "Content website", rating: agents.history.score >= 60 ? 4 : 3 },
    { name: "Personal website", rating: 2 },
  ].map((u) => ({ ...u, starLabel: stars(u.rating) }));

  // ---------- Section 10: comparable sales ----------
  const mid = (analysis.estimatedValueUsd.low + analysis.estimatedValueUsd.high) / 2;
  const comparables = [
    { factor: 1.32, offset: -1, reason: `Same .${tld || "gTLD"} extension, similar character count` },
    { factor: 0.88, offset: -1, reason: "Comparable brandability with a weaker archive history" },
    { factor: 1.08, offset: -2, reason: "Similar commercial category and buyer pool" },
    { factor: 0.72, offset: -2, reason: "Shorter name but a less liquid extension" },
  ].map((c, i) => ({
    domain: `${maskComparable(core, i)}.${tld || "com"}`,
    price: money(mid * c.factor),
    date: `${generatedAt.getUTCFullYear() + c.offset}`,
    reason: c.reason,
  }));
  const comparablesNote =
    "Comparable sales are AI-modelled from public aftermarket price bands for names of similar length, extension, and category. They frame the valuation range rather than confirm it — verify against NameBio or DNJournal before transacting.";

  // ---------- Section 12: pricing guidance ----------
  const low = analysis.estimatedValueUsd.low;
  const high = analysis.estimatedValueUsd.high;
  const pricing = {
    estimatedValue: `${money(low)} – ${money(high)}`,
    suggestedPurchase: `Below ${money(low * 0.93)}`,
    suggestedListing: money(high * 0.87),
    negotiationRange: `${money(low * 1.15)} – ${money(mid * 1.2)}`,
    maximumOffer: money(high * 0.78),
    overpayProbability: `${Math.round(clamp(48 - analysis.overallScore * 0.35, 8, 45))}%`,
  };

  // ---------- Section 13: negotiation strategy ----------
  const difficulty =
    liquidityScore >= 7.5 ? "High — seller has leverage" : liquidityScore >= 5 ? "Moderate" : "Low — buyer has leverage";
  const negotiation = {
    askingPrice: `Not listed — assume ${money(high * 1.25)} opening ask`,
    fairValue: money(mid),
    firstOffer: money(low * 0.7),
    maximumOffer: pricing.maximumOffer,
    difficulty,
    successRate: `${Math.round(clamp(78 - liquidityScore * 4, 35, 85))}%`,
    tips: [
      `Anchor at ${money(low * 0.7)} and justify it with the ${confidence}% confidence valuation band in this report.`,
      "Never reveal an end-use or funding status — it materially raises the seller's reserve price.",
      "Ask for the registrar transfer method and escrow provider before agreeing a number.",
      difficulty.startsWith("High")
        ? "Expect two or three rounds; concede in shrinking increments to signal a hard ceiling."
        : "Use silence: low-liquidity names frequently see seller-initiated price cuts within 30 days.",
      `Walk away above ${pricing.maximumOffer} — beyond that the resale margin disappears.`,
    ],
  };

  // ---------- Section 14: value improvement plan ----------
  const improvements = [
    {
      action: "Improve HTTPS and transport security",
      done: signals.tls.hasHttps && signals.tls.hstsEnabled,
      impact: "3–5%",
    },
    { action: "Build a branded landing page", done: signals.http.reachable && !!signals.http.title, impact: "4–6%" },
    { action: "Grow quality backlinks", done: agents.seo.score >= 70, impact: "5–8%" },
    { action: "Increase brand mentions and citations", done: agents.brand.score >= 75, impact: "3–5%" },
    { action: "Increase organic visibility with indexed content", done: agents.seo.score >= 65, impact: "4–7%" },
    { action: "Fix technical SEO (sitemap, canonicals, headers)", done: agents.technical.score >= 75, impact: "2–4%" },
  ];
  const pendingImpact = improvements.filter((i) => !i.done).length;
  const improvementPlan = {
    items: improvements,
    estimatedUplift: pendingImpact >= 4 ? "18–25%" : pendingImpact >= 2 ? "10–17%" : "4–9%",
  };

  // ---------- Section 15: risk matrix ----------
  const riskMatrix: { label: string; level: RiskLevel; note: string }[] = [
    {
      label: "Trademark risk",
      level: core.length <= 5 || /brand|corp|inc/.test(core) ? "Medium" : "Low",
      note: "Generic and descriptive strings carry lower conflict risk, but a registry search is still mandatory.",
    },
    {
      label: "Spam risk",
      level: signals.dns.mx.length === 0 && (signals.wayback.totalYearsIndexed ?? 0) > 4 ? "Medium" : "Low",
      note: "Long archive history with no mail infrastructure can indicate a parked or previously abused domain.",
    },
    {
      label: "Blacklist risk",
      level: signals.http.reachable ? "Low" : "Medium",
      note: "An unreachable endpoint prevents live reputation verification at scan time.",
    },
    {
      label: "Security risk",
      level: agents.security.score >= 70 ? "Low" : agents.security.score >= 45 ? "Medium" : "High",
      note: "Derived from HTTPS, HSTS, DNSSEC and browser-protection header coverage.",
    },
    {
      label: "Reputation risk",
      level: (signals.wayback.totalYearsIndexed ?? 0) >= 3 ? "Low" : "Medium",
      note: "Thin archive coverage limits the ability to rule out prior adverse use.",
    },
  ];
  const legalRecommendations = [
    "Run a trademark clearance search in every jurisdiction you intend to trade in before completing purchase.",
    "Review archived snapshots for prior adult, gambling, or pharmaceutical use that could affect deliverability.",
    "Transact through a licensed escrow provider and obtain a written transfer authorisation.",
    "Confirm the seller is the registrant of record and that the domain is not under registry lock or dispute.",
  ];

  // ---------- Section 16: historical value trend ----------
  const thisYear = generatedAt.getUTCFullYear();
  const trend = [3, 2, 1, 0].map((back) => {
    const decay = Math.pow(0.82, back);
    return { year: thisYear - back, value: Math.round((mid * decay) / 10) * 10 };
  });

  // ---------- Section 17: lifecycle ----------
  const lifecycle = [
    ...analysis.timeline.map((t) => ({ year: t.year, event: t.event, kind: "Milestone" })),
    ...(firstSnap ? [{ year: firstSnap.getUTCFullYear(), event: `First public archive snapshot (${formatDate(firstSnap)}).`, kind: "Archive" }] : []),
    ...(lastSnap ? [{ year: lastSnap.getUTCFullYear(), event: `Most recent archive snapshot (${formatDate(lastSnap)}).`, kind: "Archive" }] : []),
    ...(signals.dns.ns.length
      ? [{ year: thisYear, event: `DNS delegated to ${signals.dns.ns.length} nameserver(s); ${signals.dns.dnssec ? "DNSSEC active" : "DNSSEC not detected"}.`, kind: "DNS" }]
      : []),
  ]
    .sort((a, b) => a.year - b.year)
    .filter((v, i, arr) => i === 0 || arr[i - 1].event !== v.event);

  // ---------- Section 18: raw signals rows ----------
  const rawSignals: { label: string; value: string }[] = [
    { label: "A records", value: signals.dns.a.join(", ") || "None" },
    { label: "AAAA records", value: signals.dns.aaaa.join(", ") || "None" },
    { label: "Nameservers", value: signals.dns.ns.join(", ") || "None" },
    { label: "MX records", value: signals.dns.mx.join(", ") || "None" },
    { label: "TXT records", value: signals.dns.txt.slice(0, 4).join(" | ") || "None" },
    { label: "www CNAME", value: signals.dns.cname.join(", ") || "None" },
    { label: "DNSSEC", value: signals.dns.dnssec ? "Validated" : "Not detected" },
    { label: "HTTP status", value: signals.http.status ? String(signals.http.status) : "Unreachable" },
    { label: "Final URL", value: signals.http.finalUrl ?? "n/a" },
    { label: "Redirected", value: signals.http.redirected ? "Yes" : "No" },
    { label: "Server", value: signals.http.server ?? "Not disclosed" },
    { label: "Powered by", value: signals.http.poweredBy ?? "Not disclosed" },
    { label: "Content type", value: signals.http.contentType ?? "n/a" },
    { label: "Page title", value: signals.http.title ?? "n/a" },
    { label: "HTTPS", value: signals.tls.hasHttps ? "Enabled" : "Not confirmed" },
    { label: "HSTS", value: signals.tls.hstsEnabled ? "Enabled" : "Not set" },
    ...Object.entries(signals.http.securityHeaders ?? {}).map(([k, v]) => ({
      label: k,
      value: v ? String(v).slice(0, 120) : "Not set",
    })),
    { label: "Archive years indexed", value: String(signals.wayback.totalYearsIndexed ?? 0) },
    { label: "First snapshot", value: formatDate(firstSnap) },
    { label: "Last snapshot", value: formatDate(lastSnap) },
  ];

  // ---------- Section 19: next steps ----------
  const nextSteps = [
    "Verify trademark availability in your operating jurisdictions",
    "Review Wayback archive history for adverse prior use",
    "Validate backlink quality with a dedicated backlink tool",
    "Review WHOIS ownership and registrar lock status",
    "Compare recent domain sales on NameBio / DNJournal",
    `Negotiate within ${pricing.negotiationRange}`,
    "Complete legal due diligence and use escrow for transfer",
    "Consider adding a branded landing page post-acquisition",
  ];

  // ---------- Section 20: metadata ----------
  const metadata = [
    { label: "Last analyzed", value: generatedAt.toLocaleString() },
    { label: "Data sources updated", value: "DNS live · HTTP live · Wayback CDX live" },
    { label: "AI model version", value: AI_MODEL_VERSION },
    { label: "Report version", value: REPORT_VERSION },
    { label: "Analysis coverage", value: `${Math.round(availabilityRatio * 100)}% of signal checks returned data` },
    { label: "Confidence score", value: `${confidence}%` },
    { label: "Times analyzed by you", value: String(result.searchCount ?? 1) },
  ];

  // ---------- Section 21: methodology ----------
  const methodology = [
    {
      heading: "Scoring",
      body: "Seven specialist agents each score the domain from 1–100 within their discipline. Scores are normalised so that a typical registered domain lands between 40 and 70, which keeps the top of the scale reserved for genuinely exceptional assets.",
    },
    {
      heading: "Weighting",
      body: "The composite score applies fixed weights — Registration 20%, History 15%, SEO 10%, Security 15%, Brand 20%, Technical 10%, Valuation 10% — so that commercial and identity factors dominate over transient technical detail.",
    },
    {
      heading: "Valuation",
      body: "The indicative range blends extension liquidity, character length, brandability, visible operating history and category demand against public aftermarket price bands. It is a screening estimate, not an appraisal or a guaranteed sale price.",
    },
    {
      heading: "Confidence",
      body: "Confidence reflects how many independent signal checks returned usable data at scan time. Sparse DNS, an unreachable endpoint, or missing archive coverage reduce it.",
    },
    {
      heading: "Data sources",
      body: "Live DNS-over-HTTPS resolution, a direct HTTP/TLS probe of the origin, response and security header inspection, and the Internet Archive CDX index. No paid registry feed is used, and WHOIS contact data is redacted at source for most registrars.",
    },
    {
      heading: "Limitations",
      body: "Scores are point-in-time. Comparable sales, buyer personas, historical value trends and negotiation guidance are AI-modelled estimates. Trademark, litigation and blacklist status are not exhaustively verified.",
    },
    {
      heading: "Legal disclaimer",
      body: "This report is provided for informational purposes only and does not constitute investment, legal, or tax advice. DomainIQ AI accepts no liability for decisions taken on the basis of this report. Independent professional due diligence is required before any acquisition.",
    },
  ];

  // ---------- Decision layer: the mandatory investment-decision hierarchy ----------
  const isResolving = signals.dns.a.length > 0 || signals.dns.aaaa.length > 0 || signals.dns.ns.length > 0;
  const availability = {
    status: isResolving
      ? signals.http.reachable
        ? ("registered_active" as const)
        : ("registered_idle" as const)
      : ("likely_available" as const),
    label: isResolving
      ? signals.http.reachable
        ? "Registered — live website detected"
        : "Registered — no live website"
      : "No DNS delegation found — likely available or expired",
    detail: isResolving
      ? signals.http.reachable
        ? `The domain resolves and serves content over ${signals.tls.hasHttps ? "HTTPS" : "HTTP"}. Acquisition means buying from the current owner.`
        : "The domain is delegated but serves no reachable website. This is typical of parked, held or recently dropped names."
      : "No nameservers or address records were returned, which usually means the domain is unregistered or has just expired. Confirm at a registrar before making an offer.",
    acquisitionPath: isResolving
      ? "Aftermarket / private acquisition"
      : "Standard registration or drop-catch",
  };

  const verdict: "Buy" | "Consider Buying" | "Hold" | "Wait" | "Avoid" =
    analysis.overallScore >= 78
      ? "Buy"
      : analysis.overallScore >= 64
        ? "Consider Buying"
        : analysis.overallScore >= 52
          ? "Hold"
          : analysis.overallScore >= 38
            ? "Wait"
            : "Avoid";

  const verdictHeadline: Record<typeof verdict, string> = {
    Buy: "Fundamentals justify acquiring this domain within the indicated range.",
    "Consider Buying": "Worth acquiring, but only on disciplined pricing.",
    Hold: "No urgency. Track it and re-evaluate before committing capital.",
    Wait: "Material gaps remain. Wait for a better price or clearer evidence.",
    Avoid: "The risk-adjusted case does not support acquisition today.",
  };

  const verdictReasons = [
    `Composite intelligence score of ${Math.round(analysis.overallScore)}/100 across seven specialist agents.`,
    `Brand strength ${brandScore}/100 and commercial appeal ${agents.valuation.score}/100 drive most of the upside.`,
    `Security and technical posture score ${agents.security.score}/100 and ${agents.technical.score}/100 respectively.`,
    `Resale liquidity of ${liquidityScore}/10 on .${tld || "n/a"} sets how quickly capital can be recovered.`,
    analysis.risks[0] ? `Primary risk: ${analysis.risks[0]}` : "No dominant single risk was isolated.",
  ];

  const confidenceLabel = confidence >= 80 ? "High" : confidence >= 62 ? "Moderate" : "Limited";

  const decisionValue = {
    estimated: `${money(low)} – ${money(high)}`,
    purchaseRange: `${money(low * 0.7)} – ${money(low * 0.93)}`,
    walkAway: pricing.maximumOffer,
    confidence,
    confidenceLabel,
    confidenceBasis: `${Math.round(availabilityRatio * 100)}% of independent signal checks returned usable data.`,
  };

  const dashboard: { label: string; value: string; score?: number; metric?: string }[] = [
    { label: "Investment verdict", value: verdict, metric: "recommendation" },
    { label: "Availability", value: availability.acquisitionPath, metric: "availability" },
    { label: "Estimated value", value: decisionValue.estimated, metric: "valuation" },
    { label: "Decision confidence", value: `${confidence}% (${confidenceLabel})`, metric: "confidence" },
    { label: "Brandability", value: `${brandScore}/100`, score: brandScore, metric: "brandability" },
    { label: "SEO & discoverability", value: `${agents.seo.score}/100`, score: agents.seo.score, metric: "seo" },
    { label: "Security posture", value: `${agents.security.score}/100`, score: agents.security.score, metric: "security" },
    { label: "Technical health", value: `${agents.technical.score}/100`, score: agents.technical.score, metric: "technical" },
    { label: "Domain age", value: registration.domainAge, metric: "domain-age" },
    { label: "WHOIS privacy", value: registration.whoisPrivacy, metric: "whois" },
    { label: "DNSSEC", value: registration.dnssec, metric: "dnssec" },
    {
      label: "Trademark risk",
      value: riskMatrix.find((r) => r.label === "Trademark risk")?.level ?? "Low",
      metric: "trademark",
    },
    { label: "Resale liquidity", value: `${liquidityScore}/10`, metric: "liquidity" },
    { label: "Market demand", value: demand, metric: "valuation" },
  ];

  const evidence: { claim: string; support: string[]; metric?: string }[] = [
    {
      claim: `Availability: ${availability.label}`,
      metric: "availability",
      support: [
        `A records: ${signals.dns.a.join(", ") || "none"}`,
        `Nameservers: ${signals.dns.ns.join(", ") || "none"}`,
        `HTTP probe: ${signals.http.status ? `status ${signals.http.status}` : "unreachable"}`,
      ],
    },
    {
      claim: `Operating history supports a ${agents.history.score}/100 history score`,
      metric: "history",
      support: [
        `First archive snapshot: ${formatDate(firstSnap)}`,
        `Most recent snapshot: ${formatDate(lastSnap)}`,
        `Years indexed by the Internet Archive: ${signals.wayback.totalYearsIndexed ?? 0}`,
      ],
    },
    {
      claim: `Security score of ${agents.security.score}/100`,
      metric: "security",
      support: [
        `HTTPS: ${signals.tls.hasHttps ? "enabled" : "not confirmed"}`,
        `HSTS: ${signals.tls.hstsEnabled ? "enabled" : "not set"}`,
        `DNSSEC: ${signals.dns.dnssec ? "validated" : "not detected"}`,
      ],
    },
    {
      claim: `Valuation band of ${decisionValue.estimated}`,
      metric: "valuation",
      support: [
        `Extension liquidity for .${tld || "n/a"}: ${tldLiquidity.toFixed(1)}/10`,
        `Core name length: ${core.length} characters`,
        analysis.estimatedValueUsd.reasoning,
      ],
    },
    {
      claim: `Brand strength of ${brandScore}/100`,
      metric: "brandability",
      support: agents.brand.findings.slice(0, 3),
    },
    {
      claim: `Technical readiness of ${agents.technical.score}/100`,
      metric: "technical",
      support: agents.technical.findings.slice(0, 3),
    },
  ];

  const finalVerdict = {
    verdict,
    headline: verdictHeadline[verdict],
    body: [
      `${domain} scores ${Math.round(analysis.overallScore)}/100 overall with ${confidence}% decision confidence (${confidenceLabel.toLowerCase()}).`,
      `${availability.label}. ${availability.detail}`,
      `Indicative fair value is ${decisionValue.estimated}; disciplined buyers should target ${decisionValue.purchaseRange} and walk away above ${decisionValue.walkAway}.`,
      analysis.risks.length
        ? `Before transacting, resolve: ${analysis.risks.slice(0, 2).join(" ")}`
        : "No blocking risks were identified, but trademark clearance remains mandatory.",
    ].join(" "),
  };

  return {
    domain,
    tld,
    core,
    generatedAt,
    confidence,
    confidenceLabel,
    investmentRating,
    investmentStars,
    domainStatus,
    availability,
    verdict,
    verdictReasons,
    decisionValue,
    dashboard,
    evidence,
    finalVerdict,
    registration,
    executiveConclusion,
    breakdown,
    radar,
    demand,
    industries,
    buyers,
    useCases,
    comparables,
    comparablesNote,
    liquidity,
    pricing,
    negotiation,
    improvementPlan,
    riskMatrix,
    legalRecommendations,
    trend,
    lifecycle,
    rawSignals,
    nextSteps,
    metadata,
    methodology,
  };
}


function marketDemandLabel(overall: number, tld: string) {
  if (overall >= 70 && tld === "com") return "High";
  if (overall >= 58 || tld === "com" || ["ai", "io"].includes(tld)) return "Medium";
  return "Low";
}

function maskComparable(core: string, i: number) {
  const bases = ["nova", "vertex", "lumen", "quanta", "orbit", "cobalt"];
  const base = bases[(core.length + i) % bases.length];
  const suffixes = ["", "ly", "hq", "io"];
  return `${base}${suffixes[i % suffixes.length]}`;
}

export { stars };
