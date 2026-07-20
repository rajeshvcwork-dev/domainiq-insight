// Free domain intelligence collectors — DNS-over-HTTPS, HTTP probe, Wayback.
// Runs inside Cloudflare Worker via fetch(). No paid APIs.

export type DnsRecord = { type: string; value: string };

export interface DomainSignals {
  domain: string;
  http: {
    reachable: boolean;
    status?: number;
    finalUrl?: string;
    server?: string;
    contentType?: string;
    redirected?: boolean;
    title?: string;
    excerpt?: string;
    poweredBy?: string;
    securityHeaders: Record<string, string | null>;
    error?: string;
  };
  dns: {
    a: string[];
    aaaa: string[];
    mx: string[];
    ns: string[];
    txt: string[];
    cname: string[];
    dnssec: boolean;
  };
  wayback: {
    firstSnapshot?: string; // YYYYMMDDhhmmss
    lastSnapshot?: string;
    totalYearsIndexed?: number;
    sampleTimeline: { year: number; url: string }[];
  };
  tls: {
    hasHttps: boolean;
    hstsEnabled: boolean;
  };
}

const DOH = "https://cloudflare-dns.com/dns-query";

async function doh(name: string, type: string): Promise<string[]> {
  try {
    const res = await fetch(`${DOH}?name=${encodeURIComponent(name)}&type=${type}`, {
      headers: { accept: "application/dns-json" },
    });
    if (!res.ok) return [];
    const json = (await res.json()) as { Answer?: { data: string; type: number }[] };
    return (json.Answer ?? []).map((a) => a.data);
  } catch {
    return [];
  }
}

async function dnssecEnabled(name: string): Promise<boolean> {
  try {
    const res = await fetch(`${DOH}?name=${encodeURIComponent(name)}&type=A&do=1`, {
      headers: { accept: "application/dns-json" },
    });
    if (!res.ok) return false;
    const json = (await res.json()) as { AD?: boolean };
    return !!json.AD;
  } catch {
    return false;
  }
}

const SECURITY_HEADER_KEYS = [
  "strict-transport-security",
  "content-security-policy",
  "x-frame-options",
  "x-content-type-options",
  "referrer-policy",
  "permissions-policy",
];

async function probeHttp(domain: string): Promise<DomainSignals["http"]> {
  const attempts = [`https://${domain}`, `http://${domain}`];
  for (const url of attempts) {
    try {
      const res = await fetch(url, {
        method: "GET",
        redirect: "follow",
        signal: AbortSignal.timeout(8000),
      });
      const securityHeaders: Record<string, string | null> = {};
      for (const k of SECURITY_HEADER_KEYS) securityHeaders[k] = res.headers.get(k);
      let title: string | undefined;
      let excerpt: string | undefined;
      const ct = res.headers.get("content-type") ?? "";
      if (ct.includes("text/html")) {
        const text = (await res.text()).slice(0, 40000);
        const t = text.match(/<title[^>]*>([^<]{1,200})<\/title>/i);
        title = t?.[1]?.trim();
        const desc = text.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']{1,400})/i);
        excerpt =
          desc?.[1]?.trim() ??
          text
            .replace(/<script[\s\S]*?<\/script>/gi, " ")
            .replace(/<style[\s\S]*?<\/style>/gi, " ")
            .replace(/<[^>]+>/g, " ")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 400);
      }
      return {
        reachable: true,
        status: res.status,
        finalUrl: res.url,
        server: res.headers.get("server") ?? undefined,
        contentType: ct || undefined,
        redirected: res.url !== url,
        title,
        excerpt,
        poweredBy: res.headers.get("x-powered-by") ?? undefined,
        securityHeaders,
      };
    } catch (err) {
      if (url.startsWith("http://"))
        return {
          reachable: false,
          securityHeaders: {},
          error: err instanceof Error ? err.message : "unreachable",
        };
    }
  }
  return { reachable: false, securityHeaders: {} };
}

async function wayback(domain: string) {
  try {
    const res = await fetch(
      `https://web.archive.org/cdx/search/cdx?url=${encodeURIComponent(domain)}&output=json&fl=timestamp,original&limit=1000&filter=statuscode:200`,
      { signal: AbortSignal.timeout(8000) },
    );
    if (!res.ok) return { sampleTimeline: [] };
    const rows = (await res.json()) as string[][];
    if (rows.length <= 1) return { sampleTimeline: [] };
    const data = rows.slice(1);
    const firstSnapshot = data[0][0];
    const lastSnapshot = data[data.length - 1][0];
    const years = new Map<number, { timestamp: string; url: string }>();
    for (const [ts, url] of data) {
      const y = Number(ts.slice(0, 4));
      if (!years.has(y)) years.set(y, { timestamp: ts, url });
    }
    const sampleTimeline = Array.from(years.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([year, v]) => ({
        year,
        url: `https://web.archive.org/web/${v.timestamp}/${v.url}`,
      }));
    return {
      firstSnapshot,
      lastSnapshot,
      totalYearsIndexed: years.size,
      sampleTimeline,
    };
  } catch {
    return { sampleTimeline: [] };
  }
}

export async function collectDomainSignals(rawDomain: string): Promise<DomainSignals> {
  const domain = rawDomain
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "");

  const [a, aaaa, mx, ns, txt, cname, dnssec, http, wb] = await Promise.all([
    doh(domain, "A"),
    doh(domain, "AAAA"),
    doh(domain, "MX"),
    doh(domain, "NS"),
    doh(domain, "TXT"),
    doh(`www.${domain}`, "CNAME"),
    dnssecEnabled(domain),
    probeHttp(domain),
    wayback(domain),
  ]);

  return {
    domain,
    http,
    dns: { a, aaaa, mx, ns, txt, cname, dnssec },
    wayback: wb,
    tls: {
      hasHttps: http.reachable && (http.finalUrl?.startsWith("https://") ?? false),
      hstsEnabled: !!http.securityHeaders["strict-transport-security"],
    },
  };
}
