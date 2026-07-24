import { Loader2 } from "lucide-react";

/**
 * 3D rotating wireframe globe rendered with pure CSS 3D transforms.
 * Shown while a domain analysis is running.
 */
export function AnalyzingGlobe() {
  const rings = Array.from({ length: 8 });
  const meridians = Array.from({ length: 8 });
  return (
    <div className="scene relative mx-auto flex h-64 w-64 items-center justify-center [perspective:900px]">
      <div className="globe absolute inset-0 rounded-full [transform-style:preserve-3d] animate-[spinY_9s_linear_infinite]">
        {rings.map((_, i) => (
          <div
            key={`r${i}`}
            className="absolute inset-0 rounded-full border border-primary/40"
            style={{
              transform: `rotateX(${(i * 180) / rings.length}deg)`,
              boxShadow: "0 0 20px hsl(var(--primary) / 0.15) inset",
            }}
          />
        ))}
        {meridians.map((_, i) => (
          <div
            key={`m${i}`}
            className="absolute inset-0 rounded-full border border-primary/30"
            style={{ transform: `rotateY(${(i * 180) / meridians.length}deg)` }}
          />
        ))}
        <div className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary shadow-[0_0_40px_10px_hsl(var(--primary)/0.6)]" />
      </div>
      <div className="absolute -inset-6 -z-10 rounded-full bg-gradient-brand opacity-20 blur-3xl" />
      <style>{`
        @keyframes spinY {
          from { transform: rotateY(0deg) rotateX(15deg); }
          to   { transform: rotateY(360deg) rotateX(15deg); }
        }
      `}</style>
    </div>
  );
}

export function AnalyzingLoader({ domain }: { domain?: string }) {
  const stages = [
    "Resolving DNS + WHOIS",
    "Probing HTTP & TLS headers",
    "Fetching Wayback timeline",
    "Running 7 AI intelligence agents",
    "Estimating aftermarket valuation",
    "Synthesizing executive report",
  ];
  return (
    <div className="panel mt-12 overflow-hidden p-8">
      <div className="grid gap-8 md:grid-cols-2 md:items-center">
        <AnalyzingGlobe />
        <div>
          <div className="mb-4 flex items-center gap-3">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            <p className="font-display text-lg">
              Analyzing {domain ? <span className="font-mono text-primary">{domain}</span> : "your domain"}…
            </p>
          </div>
          <ul className="space-y-2 text-sm text-muted-foreground">
            {stages.map((s, i) => (
              <li key={s} className="flex items-center gap-3">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-primary"
                  style={{ animation: `pulse 1.4s ease-in-out ${i * 0.25}s infinite` }}
                />
                {s}
              </li>
            ))}
          </ul>
          <p className="mt-6 text-xs text-muted-foreground">
            Reports usually complete in 15–40 seconds depending on domain age and depth.
          </p>
        </div>
      </div>
    </div>
  );
}
