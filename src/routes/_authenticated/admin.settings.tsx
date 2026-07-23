import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { Loader2, Save } from "lucide-react";

import { adminGetSettings, adminUpdateSettings } from "@/lib/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/settings")({
  head: () => ({
    meta: [{ title: "Settings — Admin — DomainIQ AI" }, { name: "description", content: "Admin settings." }],
  }),
  component: AdminSettings,
});

function AdminSettings() {
  const get = useServerFn(adminGetSettings);
  const update = useServerFn(adminUpdateSettings);
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin", "settings"], queryFn: () => get() });

  const [fee, setFee] = useState(199);
  const [credits, setCredits] = useState(500);
  const [perSearch, setPerSearch] = useState(1);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (q.data) {
      setFee(q.data.registration_fee_paise / 100);
      setCredits(q.data.signup_credits);
      setPerSearch(q.data.credits_per_search);
    }
  }, [q.data]);

  const mutation = useMutation({
    mutationFn: () =>
      update({
        data: {
          registration_fee_paise: Math.round(fee * 100),
          signup_credits: credits,
          credits_per_search: perSearch,
        },
      }),
    onSuccess: () => {
      setMsg("Saved.");
      qc.invalidateQueries({ queryKey: ["admin", "settings"] });
      setTimeout(() => setMsg(null), 2000);
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    mutation.mutate();
  }

  if (q.isLoading) return <div className="flex justify-center py-12"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>;

  return (
    <div>
      <h1 className="mb-6 font-display text-2xl font-semibold">Global settings</h1>

      <form onSubmit={onSubmit} className="panel max-w-lg space-y-5 p-6">
        <label className="block">
          <div className="mb-1 text-xs uppercase tracking-wider text-muted-foreground">Registration fee (₹)</div>
          <input
            type="number"
            step="0.01"
            min="1"
            value={fee}
            onChange={(e) => setFee(parseFloat(e.target.value))}
            className="w-full rounded-lg border border-border bg-card/60 px-3 py-2 text-sm outline-none"
          />
        </label>

        <label className="block">
          <div className="mb-1 text-xs uppercase tracking-wider text-muted-foreground">Credits granted on activation</div>
          <input
            type="number"
            min="1"
            value={credits}
            onChange={(e) => setCredits(parseInt(e.target.value))}
            className="w-full rounded-lg border border-border bg-card/60 px-3 py-2 text-sm outline-none"
          />
        </label>

        <label className="block">
          <div className="mb-1 text-xs uppercase tracking-wider text-muted-foreground">Credits per domain search</div>
          <input
            type="number"
            min="1"
            value={perSearch}
            onChange={(e) => setPerSearch(parseInt(e.target.value))}
            className="w-full rounded-lg border border-border bg-card/60 px-3 py-2 text-sm outline-none"
          />
        </label>

        <button
          type="submit"
          disabled={mutation.isPending}
          className="inline-flex items-center gap-2 rounded-lg bg-gradient-brand px-4 py-2 text-sm font-semibold text-primary-foreground shadow-lg transition hover:opacity-95 disabled:opacity-50"
        >
          {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save
        </button>
        {msg && <p className="text-xs text-primary">{msg}</p>}
      </form>
    </div>
  );
}
