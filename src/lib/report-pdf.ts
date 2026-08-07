import { jsPDF } from "jspdf";

import type { AnalysisResult } from "./analyze.functions";
import { buildReportModel, SCORE_WEIGHTS, type ReportModel } from "./report-model";

const MARGIN = 44;
const BRAND = { r: 17, g: 18, b: 28 };
const ACCENT = { r: 56, g: 132, b: 255 };
const ACCENT2 = { r: 124, g: 92, b: 255 };
const MUTED = { r: 110, g: 114, b: 130 };
const TEXT = { r: 32, g: 34, b: 46 };

const AGENT_LABELS: Record<string, string> = Object.fromEntries(
  SCORE_WEIGHTS.map((w) => [w.key, w.label]),
);

export function downloadReportPdf(result: AnalysisResult, searchCount?: number) {
  const model = buildReportModel(result);
  const { signals, analysis } = result;

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const maxW = pageW - MARGIN * 2;
  const CONTENT_TOP = 78;
  const CONTENT_BOTTOM = pageH - 54;
  let y = 0;

  const toc: { n: number; title: string; page: number }[] = [];

  /* ---------------- primitives ---------------- */

  /** Never expose third-party AI vendor names in the deliverable. */
  const scrub = (text: string) =>
    String(text ?? "")
      .replace(/\bopen\s?ai\b(?!\.)/gi, "DomainIQ AI")
      .replace(/\bgpt[-\s]?[\w.]*/gi, "DomainIQ Ensemble")
      .replace(/\b(anthropic|claude|gemini|llama|mistral)\b/gi, "DomainIQ Ensemble");

  const setFill = (c: { r: number; g: number; b: number }) => doc.setFillColor(c.r, c.g, c.b);
  const setText = (c: { r: number; g: number; b: number }) => doc.setTextColor(c.r, c.g, c.b);

  function pageChrome() {
    setFill(BRAND);
    doc.rect(0, 0, pageW, 42, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(255, 255, 255);
    doc.text("DomainIQ AI", MARGIN, 26);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(178, 184, 210);
    doc.text(`Domain Due Diligence Report · ${model.domain}`, pageW - MARGIN, 26, {
      align: "right",
    });
  }

  function addPage() {
    doc.addPage();
    pageChrome();
    y = CONTENT_TOP;
  }

  function ensure(space = 20) {
    if (y + space > CONTENT_BOTTOM) addPage();
  }

  function sectionTitle(n: number, title: string) {
    ensure(70);
    if (y > CONTENT_TOP) y += 14;
    toc.push({ n, title, page: doc.getCurrentPageInfo().pageNumber });
    setFill(ACCENT);
    doc.roundedRect(MARGIN, y - 11, 26, 16, 3, 3, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(255, 255, 255);
    doc.text(String(n).padStart(2, "0"), MARGIN + 13, y, { align: "center" });
    doc.setFontSize(13);
    setText(TEXT);
    doc.text(title, MARGIN + 34, y);
    y += 10;
    doc.setDrawColor(222, 226, 236);
    doc.setLineWidth(1);
    doc.line(MARGIN, y, pageW - MARGIN, y);
    y += 16;
  }

  function subheading(text: string) {
    ensure(26);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    setText(TEXT);
    doc.text(text, MARGIN, y);
    y += 14;
  }

  function body(text: string, size = 9.5, indent = 0) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(size);
    doc.setTextColor(64, 68, 84);
    for (const line of doc.splitTextToSize(scrub(text), maxW - indent) as string[]) {
      ensure(size + 5);
      doc.text(line, MARGIN + indent, y);
      y += size + 4;
    }
    y += 3;
  }

  function muted(text: string, size = 8) {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(size);
    setText(MUTED);
    for (const line of doc.splitTextToSize(scrub(text), maxW) as string[]) {
      ensure(size + 5);
      doc.text(line, MARGIN, y);
      y += size + 3;
    }
    y += 4;
    doc.setFont("helvetica", "normal");
  }

  function bullets(items: string[]) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(64, 68, 84);
    for (const item of items) {
      const lines = doc.splitTextToSize(scrub(item), maxW - 16) as string[];
      lines.forEach((line, i) => {
        ensure(14);
        if (i === 0) {
          setFill(ACCENT);
          doc.circle(MARGIN + 3, y - 3, 1.6, "F");
          doc.setTextColor(64, 68, 84);
        }
        doc.text(line, MARGIN + 12, y);
        y += 13;
      });
    }
    y += 4;
  }

  function checklist(items: string[]) {
    doc.setFontSize(9.5);
    for (const item of items) {
      ensure(16);
      doc.setDrawColor(150, 156, 175);
      doc.setLineWidth(0.8);
      doc.rect(MARGIN + 1, y - 7.5, 9, 9);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(64, 68, 84);
      doc.text(scrub(item), MARGIN + 17, y);
      y += 16;
    }
    y += 4;
  }

  /** Two-column key/value grid. */
  function kvGrid(rows: { label: string; value: string }[], cols = 2) {
    const colW = maxW / cols;
    let col = 0;
    let rowTop = y;
    let rowH = 0;
    for (const row of rows) {
      const valueLines = doc.splitTextToSize(scrub(row.value) || "—", colW - 20) as string[];
      const h = 16 + valueLines.length * 11;
      if (col === 0) {
        ensure(h + 4);
        rowTop = y;
        rowH = h;
      } else {
        rowH = Math.max(rowH, h);
      }
      const x = MARGIN + col * colW;
      doc.setFillColor(246, 248, 252);
      doc.setDrawColor(228, 232, 241);
      doc.roundedRect(x, rowTop - 10, colW - 8, rowH, 3, 3, "FD");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7);
      setText(MUTED);
      doc.text(row.label.toUpperCase(), x + 8, rowTop + 1);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      setText(TEXT);
      valueLines.forEach((line, i) => doc.text(line, x + 8, rowTop + 13 + i * 11));
      col += 1;
      if (col === cols) {
        col = 0;
        y = rowTop + rowH + 6;
      }
    }
    if (col !== 0) y = rowTop + rowH + 6;
    y += 4;
  }

  function scoreBar(label: string, score: number, max = 100, note?: string) {
    ensure(30);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    setText(TEXT);
    doc.text(label, MARGIN, y);
    doc.setFont("helvetica", "normal");
    setText(MUTED);
    doc.text(note ?? `${score}/${max}`, pageW - MARGIN, y, { align: "right" });
    y += 6;
    doc.setFillColor(232, 236, 244);
    doc.roundedRect(MARGIN, y, maxW, 7, 3.5, 3.5, "F");
    const w = Math.max(6, (Math.min(score, max) / max) * maxW);
    setFill(
      score / max >= 0.7
        ? { r: 32, g: 168, b: 118 }
        : score / max >= 0.45
          ? ACCENT
          : { r: 226, g: 116, b: 60 },
    );
    doc.roundedRect(MARGIN, y, w, 7, 3.5, 3.5, "F");
    y += 20;
  }

  function table(headers: string[], rows: string[][], widths: number[]) {
    const total = widths.reduce((a, b) => a + b, 0);
    const cols = widths.map((w) => (w / total) * maxW);
    ensure(40);
    doc.setFillColor(238, 242, 249);
    doc.rect(MARGIN, y - 10, maxW, 18, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    setText(MUTED);
    let x = MARGIN + 6;
    headers.forEach((h, i) => {
      doc.text(h.toUpperCase(), x, y + 2);
      x += cols[i];
    });
    y += 20;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    for (const row of rows) {
      const cellLines = row.map(
        (cell, i) => doc.splitTextToSize(scrub(cell), cols[i] - 12) as string[],
      );
      const h = Math.max(...cellLines.map((l) => l.length)) * 11 + 8;
      ensure(h + 4);
      x = MARGIN + 6;
      setText(TEXT);
      cellLines.forEach((lines, i) => {
        lines.forEach((line, j) => doc.text(line, x, y + j * 11));
        x += cols[i];
      });
      y += h;
      doc.setDrawColor(232, 236, 244);
      doc.setLineWidth(0.6);
      doc.line(MARGIN, y - 6, pageW - MARGIN, y - 6);
    }
    y += 8;
  }

  function radarChart(data: { axis: string; value: number }[]) {
    const size = 210;
    ensure(size + 24);
    const cx = pageW / 2;
    const cy = y + size / 2;
    const rad = size / 2 - 24;
    const n = data.length;
    const pt = (i: number, v: number) => {
      const a = (Math.PI * 2 * i) / n - Math.PI / 2;
      const rr = (rad * Math.max(4, Math.min(100, v))) / 100;
      return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)] as const;
    };
    doc.setDrawColor(220, 225, 236);
    doc.setLineWidth(0.7);
    for (const ring of [25, 50, 75, 100]) {
      for (let i = 0; i < n; i++) {
        const [x1, y1] = pt(i, ring);
        const [x2, y2] = pt((i + 1) % n, ring);
        doc.line(x1, y1, x2, y2);
      }
    }
    for (let i = 0; i < n; i++) {
      const [x1, y1] = pt(i, 100);
      doc.line(cx, cy, x1, y1);
    }
    doc.setDrawColor(ACCENT.r, ACCENT.g, ACCENT.b);
    doc.setFillColor(ACCENT.r, ACCENT.g, ACCENT.b);
    doc.setLineWidth(1.4);
    for (let i = 0; i < n; i++) {
      const [x1, y1] = pt(i, data[i].value);
      const [x2, y2] = pt((i + 1) % n, data[(i + 1) % n].value);
      doc.line(x1, y1, x2, y2);
      doc.circle(x1, y1, 2, "F");
    }
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    setText(MUTED);
    data.forEach((d, i) => {
      const [lx, ly] = pt(i, 118);
      doc.text(`${d.axis} ${Math.round(d.value)}`, lx, ly, { align: "center", baseline: "middle" });
    });
    y = cy + size / 2 + 12;
  }

  function trendChart(points: { year: number; value: number }[]) {
    const h = 110;
    ensure(h + 30);
    const top = y;
    const max = Math.max(...points.map((p) => p.value)) || 1;
    const colW = maxW / points.length;
    points.forEach((p, i) => {
      const barH = Math.max(10, (p.value / max) * (h - 26));
      const x = MARGIN + i * colW + colW * 0.28;
      const w = colW * 0.44;
      setFill(i === points.length - 1 ? ACCENT2 : ACCENT);
      doc.roundedRect(x, top + (h - 20) - barH, w, barH, 2, 2, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      setText(TEXT);
      doc.text(`$${p.value.toLocaleString()}`, x + w / 2, top + (h - 20) - barH - 5, {
        align: "center",
      });
      doc.setFont("helvetica", "normal");
      setText(MUTED);
      doc.text(String(p.year), x + w / 2, top + h - 6, { align: "center" });
    });
    y = top + h + 10;
  }

  /* ---------------- cover page ---------------- */

  setFill(BRAND);
  doc.rect(0, 0, pageW, pageH, "F");
  setFill(ACCENT);
  doc.rect(0, 0, pageW, 6, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  doc.text("DomainIQ AI", MARGIN, 72);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(150, 158, 190);
  doc.text("AI-POWERED DOMAIN INVESTMENT ADVISORY", MARGIN, 88);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(30);
  doc.setTextColor(255, 255, 255);
  doc.text("Domain Due Diligence", MARGIN, 190);
  doc.setTextColor(120, 170, 255);
  doc.text("Report", MARGIN, 224);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(20);
  doc.setTextColor(230, 234, 250);
  doc.text(model.domain, MARGIN, 268);

  const coverStats: [string, string][] = [
    ["Investment verdict", model.verdict],
    ["Decision confidence", `${model.confidence}% (${model.confidenceLabel})`],
    ["Overall score", `${Math.round(analysis.overallScore)} / 100`],
    ["Investment rating", `${model.investmentStars} of 5 stars`],
    ["Estimated value", model.decisionValue.estimated],
    ["Availability", model.availability.label],
  ];

  let cy0 = 320;
  coverStats.forEach(([label, value], i) => {
    const col = i % 2;
    const x = MARGIN + col * (maxW / 2);
    if (col === 0 && i > 0) cy0 += 62;
    doc.setDrawColor(52, 56, 84);
    doc.setFillColor(26, 28, 42);
    doc.roundedRect(x, cy0 - 18, maxW / 2 - 10, 50, 4, 4, "FD");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(150, 158, 190);
    doc.text(label.toUpperCase(), x + 12, cy0 - 2);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(255, 255, 255);
    doc.text(value, x + 12, cy0 + 20);
  });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(150, 158, 190);
  doc.text(`Generated ${model.generatedAt.toLocaleString()}`, MARGIN, pageH - 90);
  doc.text(
    `Report v${"2.0"} · ${searchCount && searchCount > 1 ? `Analyzed ${searchCount}x by you` : "First analysis"}`,
    MARGIN,
    pageH - 74,
  );
  doc.setFontSize(8);
  doc.setTextColor(120, 126, 156);
  doc.text(
    "Confidential - Generated by DomainIQ AI. Informational only; not investment, legal or tax advice.",
    MARGIN,
    pageH - 44,
  );

  /* ---------------- body — mirrors the on-screen 6-step report ---------------- */

  addPage();

  // STEP 1 — Is this domain available?
  sectionTitle(1, "Is this domain available?");
  kvGrid([
    { label: "Domain name", value: model.domain },
    { label: "Domain extension", value: `.${model.tld || "n/a"}` },
    { label: "Availability status", value: model.availability.label },
    { label: "Registrar", value: model.registration.registrar },
    { label: "Expiry date", value: model.registration.expiryDate },
    { label: "Domain age", value: model.registration.domainAge },
  ]);
  body(model.availability.detail);
  body(`Acquisition path: ${model.availability.acquisitionPath}`);

  // STEP 2 — Should I buy this domain?
  sectionTitle(2, "Should I buy this domain?");
  subheading(`AI recommendation: ${model.verdict.toUpperCase()}`);
  body(model.finalVerdict.headline);
  subheading("Why?");
  bullets(model.verdictReasons);
  kvGrid([
    { label: "Decision confidence", value: `${model.confidence}% (${model.confidenceLabel})` },
    { label: "Estimated market value", value: model.decisionValue.estimated },
    { label: "Suggested purchase price", value: model.decisionValue.purchaseRange },
    { label: "Suggested maximum offer", value: model.decisionValue.walkAway },
  ]);
  muted(model.decisionValue.confidenceBasis);

  // STEP 3 — Executive summary
  sectionTitle(3, "Why is this recommendation being made?");
  subheading("Executive summary");
  body(analysis.executiveSummary);
  subheading("Strengths");
  bullets(analysis.strengths);
  subheading("Weaknesses");
  bullets(analysis.weaknesses);
  subheading("Risks");
  bullets(analysis.risks);
  subheading("Opportunities");
  bullets(analysis.opportunities);
  subheading("AI conclusion");
  body(model.executiveConclusion.aiRecommendation);
  body(model.executiveConclusion.brandStrength);
  body(model.executiveConclusion.investmentPotential);

  // STEP 4 — Evidence
  sectionTitle(4, "Show me the evidence");
  subheading("Executive dashboard");
  kvGrid(model.dashboard.map((d) => ({ label: d.label, value: d.value })));
  kvGrid([
    { label: "Overall score", value: `${Math.round(analysis.overallScore)} / 100` },
    { label: "Investment rating", value: `${model.investmentStars} of 5 stars` },
    { label: "Domain status", value: model.domainStatus },
    { label: "Analysis date & time", value: model.generatedAt.toLocaleString() },
  ]);

  subheading("Due diligence — score breakdown & weighting");
  for (const b of model.breakdown) {
    scoreBar(`${b.label} (${b.weight}% weight)`, b.score, 100, `${b.score}/100`);
  }
  muted(
    "Weights are fixed across every DomainIQ report so that scores remain comparable between domains.",
  );

  subheading("Domain strength radar");
  radarChart(model.radar);

  for (const key of Object.keys(analysis.agents) as (keyof typeof analysis.agents)[]) {
    const agent = analysis.agents[key];
    ensure(70);
    subheading(`${AGENT_LABELS[key] ?? key} — ${agent.score}/100`);
    body(agent.summary);
    bullets(agent.findings);
  }

  subheading("Registration detail");
  kvGrid([
    { label: "Registrar", value: model.registration.registrar },
    { label: "Registration date", value: model.registration.registrationDate },
    { label: "Expiry date", value: model.registration.expiryDate },
    { label: "WHOIS privacy", value: model.registration.whoisPrivacy },
    {
      label: "DNS status",
      value: `${model.registration.dnsStatus} - DNSSEC ${model.registration.dnssec}`,
    },
    { label: "Nameservers", value: model.registration.nameservers.join(", ") },
    { label: "Mail records", value: model.registration.mailRecords.join(", ") },
    { label: "Last archive activity", value: model.registration.lastArchiveActivity },
  ]);

  subheading("Brand — best-fit use cases");
  table(
    ["Use case", "Suitability"],
    model.useCases.map((u) => [u.name, `${u.rating}/5`]),
    [70, 30],
  );

  subheading("Security — trademark & risk assessment");
  table(
    ["Risk", "Level", "Assessment"],
    model.riskMatrix.map((r) => [r.label, r.level, r.note]),
    [22, 12, 66],
  );
  subheading("Legal recommendations");
  bullets(model.legalRecommendations);

  subheading("History — domain lifecycle");
  table(
    ["Year", "Type", "Event"],
    model.lifecycle.map((l) => [String(l.year), l.kind, l.event]),
    [10, 14, 76],
  );

  subheading("Valuation — value improvement plan");
  table(
    ["Action", "Status", "Estimated uplift"],
    model.improvementPlan.items.map((i) => [
      i.action,
      i.done ? "Already in place" : "Recommended",
      i.done ? "-" : `+${i.impact}`,
    ]),
    [58, 22, 20],
  );
  body(
    `Combined estimated value increase if the outstanding actions are completed: ${model.improvementPlan.estimatedUplift}.`,
  );

  subheading("Supporting evidence");
  for (const e of model.evidence) {
    ensure(50);
    body(e.claim, 9.5);
    bullets(e.support.filter(Boolean));
  }

  // STEP 5 — Market intelligence & acquisition strategy
  sectionTitle(5, "Market intelligence & acquisition strategy");
  kvGrid([
    { label: "Estimated value", value: model.pricing.estimatedValue },
    { label: "Recommended initial offer", value: model.negotiation.firstOffer },
    { label: "Maximum offer", value: model.negotiation.maximumOffer },
    { label: "Buyer demand", value: model.demand },
    { label: "Resale liquidity", value: `${model.liquidity.score} / 10` },
    { label: "Negotiation difficulty", value: model.negotiation.difficulty },
    { label: "Expected negotiation range", value: model.pricing.negotiationRange },
    { label: "Suggested listing price", value: model.pricing.suggestedListing },
    { label: "AI fair value", value: model.negotiation.fairValue },
    { label: "Probability of overpaying", value: model.pricing.overpayProbability },
  ]);
  body(model.liquidity.explanation);
  bullets(model.liquidity.drivers);

  subheading("Comparable sales");
  table(
    ["Domain", "Sold price", "Sale date", "Reason for similarity"],
    model.comparables.map((c) => [c.domain, c.price, c.date, c.reason]),
    [24, 16, 12, 48],
  );
  muted(model.comparablesNote);

  subheading("Buyer demand & personas");
  table(
    ["Ideal buyer", "Fit", "Why this domain suits them"],
    model.buyers.map((b) => [b.persona, `${b.fit}/5`, b.why]),
    [22, 10, 68],
  );
  body(`Most suitable industries: ${model.industries.join(", ")}`);

  subheading("AI negotiation strategy");
  bullets(model.negotiation.tips);

  subheading("Historical value trend");
  trendChart(model.trend);
  muted("Modelled from category price drift, not recorded sale prices.");

  // STEP 6 — Final decision
  sectionTitle(6, "Final decision");
  kvGrid([
    { label: "Recommendation", value: model.verdict.toUpperCase() },
    { label: "Confidence", value: `${model.confidence}% (${model.confidenceLabel})` },
    { label: "Investment rating", value: `${model.investmentStars} of 5 stars` },
    { label: "Estimated value", value: model.decisionValue.estimated },
  ]);
  subheading("Key risks");
  bullets(
    analysis.risks.length
      ? analysis.risks.slice(0, 3)
      : ["No dominant risk isolated - trademark clearance still required."],
  );
  subheading("Next action");
  body(
    `Acquire below ${model.decisionValue.walkAway}, targeting ${model.decisionValue.purchaseRange}. Conduct a trademark search before payment and transact through a licensed escrow provider.`,
  );
  checklist(model.nextSteps);
  body(model.finalVerdict.body);

  // Advanced technical details
  sectionTitle(7, "Advanced technical details");
  muted(
    "For technical reviewers: raw signals, DNS, headers, archive history, metadata and methodology.",
  );
  subheading("Raw signals");
  table(
    ["Signal", "Value"],
    model.rawSignals.map((r) => [r.label, r.value]),
    [30, 70],
  );
  subheading("Report metadata");
  kvGrid(model.metadata.map((m) => ({ label: m.label, value: m.value })));
  subheading("Methodology & disclaimer");
  for (const m of model.methodology) {
    subheading(m.heading);
    body(m.body);
  }

  /* ---------------- table of contents ---------------- */

  const bodyPages = doc.getNumberOfPages();
  if (bodyPages > 4) {
    doc.insertPage(2);
    doc.setPage(2);
    pageChrome();
    y = CONTENT_TOP;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    setText(TEXT);
    doc.text("Table of contents", MARGIN, y);
    y += 10;
    doc.setDrawColor(222, 226, 236);
    doc.line(MARGIN, y, pageW - MARGIN, y);
    y += 22;
    const seen = new Set<number>();
    for (const entry of toc) {
      if (seen.has(entry.n)) continue;
      seen.add(entry.n);
      const target = entry.page + 1;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      setText(TEXT);
      const label = entry.n <= 6 ? `Step ${entry.n}   ${entry.title}` : entry.title;
      doc.text(label, MARGIN, y);
      setText(MUTED);
      doc.text(String(target), pageW - MARGIN, y, { align: "right" });
      doc.setDrawColor(232, 236, 244);
      doc.setLineWidth(0.5);
      doc.line(MARGIN + doc.getTextWidth(label) + 8, y - 3, pageW - MARGIN - 18, y - 3);
      doc.link(MARGIN, y - 10, maxW, 14, { pageNumber: target });
      y += 20;
    }
  }

  /* ---------------- footers ---------------- */

  const pages = doc.getNumberOfPages();
  for (let i = 2; i <= pages; i++) {
    doc.setPage(i);
    doc.setDrawColor(230, 234, 242);
    doc.setLineWidth(0.6);
    doc.line(MARGIN, pageH - 42, pageW - MARGIN, pageH - 42);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    setText(MUTED);
    doc.text(
      `Confidential - Generated by DomainIQ AI  ·  ${model.generatedAt.toLocaleString()}`,
      MARGIN,
      pageH - 28,
    );
    doc.text(`Page ${i} of ${pages}`, pageW - MARGIN, pageH - 28, { align: "right" });
  }

  doc.save(`domainiq-${signals.domain.replace(/[^a-z0-9.-]/gi, "_")}-due-diligence.pdf`);
}

export type { ReportModel };
