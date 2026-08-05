import type { ReactNode } from "react";

/** Minimal markdown renderer: headings, lists, tables, bold and paragraphs. */
function inline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={i} className="rounded bg-card px-1.5 py-0.5 font-mono text-[0.85em] text-primary">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

export function Markdown({ source }: { source: string }) {
  const lines = source.split("\n");
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  let table: string[][] = [];

  const flush = () => {
    if (list.length) {
      blocks.push(
        <ul key={`ul-${blocks.length}`} className="my-4 space-y-2 pl-5">
          {list.map((item, i) => (
            <li key={i} className="list-disc text-sm leading-relaxed text-muted-foreground">
              {inline(item)}
            </li>
          ))}
        </ul>,
      );
      list = [];
    }
    if (table.length) {
      const [head, ...rows] = table;
      blocks.push(
        <div key={`tb-${blocks.length}`} className="my-5 overflow-x-auto rounded-xl border border-border/70">
          <table className="w-full text-sm">
            <thead className="bg-card/60">
              <tr>
                {(head ?? []).map((c, i) => (
                  <th key={i} className="px-3 py-2 text-left font-semibold text-foreground">
                    {inline(c)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {rows.map((r, ri) => (
                <tr key={ri}>
                  {r.map((c, ci) => (
                    <td key={ci} className="px-3 py-2 text-muted-foreground">
                      {inline(c)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      table = [];
    }
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      flush();
      continue;
    }
    if (/^\|/.test(line)) {
      const cells = line.split("|").slice(1, -1).map((c) => c.trim());
      if (cells.every((c) => /^-{2,}$/.test(c.replace(/\s/g, "")) || c === "---")) continue;
      table.push(cells);
      continue;
    }
    if (/^###\s/.test(line)) {
      flush();
      blocks.push(
        <h3 key={blocks.length} className="mt-6 font-display text-base font-semibold text-foreground">
          {inline(line.replace(/^###\s/, ""))}
        </h3>,
      );
      continue;
    }
    if (/^##\s/.test(line)) {
      flush();
      blocks.push(
        <h2 key={blocks.length} className="mt-8 font-display text-xl font-semibold text-foreground">
          {inline(line.replace(/^##\s/, ""))}
        </h2>,
      );
      continue;
    }
    if (/^[-*]\s/.test(line)) {
      table.length && flush();
      list.push(line.replace(/^[-*]\s/, ""));
      continue;
    }
    if (/^\d+\.\s/.test(line)) {
      list.push(line.replace(/^\d+\.\s/, ""));
      continue;
    }
    flush();
    blocks.push(
      <p key={blocks.length} className="my-3 text-sm leading-relaxed text-muted-foreground">
        {inline(line)}
      </p>,
    );
  }
  flush();

  return <div>{blocks}</div>;
}
