import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Fragment, useState } from "react";
import { Check, Loader2, X, MessageSquare } from "lucide-react";

import { adminDecideRefund, adminListRefundRequests } from "@/lib/refunds.functions";

export const Route = createFileRoute("/_authenticated/admin/refunds")({
  head: () => ({
    meta: [
      { title: "Refunds — Admin — DomainIQ AI" },
      { name: "description", content: "Review and process DomainIQ AI refund requests." },
    ],
  }),
  component: AdminRefunds,
});

const STATUS_LABEL: Record<string, string> = {
  submitted: "Requested",
  under_review: "Under review",
  info_requested: "Under review",
  approved: "Approved",
  declined: "Rejected",
  processed: "Processed",
};

function AdminRefunds() {
  const listFn = useServerFn(adminListRefundRequests);
  const decideFn = useServerFn(adminDecideRefund);
  const qc = useQueryClient();

  const q = useQuery({ queryKey: ["admin", "refunds"], queryFn: () => listFn() });
  const [openId, setOpenId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const decide = useMutation({
    mutationFn: (vars: { id: string; decision: "approve" | "decline" | "request_info" }) =>
      decideFn({ data: { id: vars.id, decision: vars.decision, note } }),
    onSuccess: () => {
      setNote("");
      setError(null);
      setOpenId(null);
      qc.invalidateQueries({ queryKey: ["admin", "refunds"] });
    },
    onError: (e: Error) => setError(e.message),
  });

  if (q.isLoading)
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
      </div>
    );

  const rows = q.data ?? [];

  return (
    <div>
      <h1 className="mb-6 font-display text-2xl font-semibold">Refund requests</h1>

      {error ? (
        <div className="mb-4 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      <div className="panel overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-card/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-left">User</th>
              <th className="px-4 py-3 text-left">Submitted</th>
              <th className="px-4 py-3 text-left">Account</th>
              <th className="px-4 py-3 text-right">Credits</th>
              <th className="px-4 py-3 text-left">Order</th>
              <th className="px-4 py-3 text-left">Eligibility</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.length ? (
              rows.map((r: any) => (
                <Fragment key={r.id}>
                  <tr className="border-t border-border/50">
                    <td className="px-4 py-3">{r.profile?.email ?? r.customer_email ?? r.user_id}</td>
                    <td className="px-4 py-3">{new Date(r.created_at).toLocaleString()}</td>
                    <td className="px-4 py-3 capitalize">{r.profile?.status?.replace("_", " ") ?? "—"}</td>
                    <td className="px-4 py-3 text-right font-mono">{r.profile?.credits ?? "—"}</td>
                    <td className="px-4 py-3 font-mono text-xs">{r.order?.razorpay_order_id ?? "—"}</td>
                    <td className="px-4 py-3 text-xs">
                      {r.meets_standard_policy ? (
                        <span className="text-primary">Meets policy</span>
                      ) : (
                        <span className="text-muted-foreground">Manual review</span>
                      )}
                    </td>
                    <td className="px-4 py-3">{STATUS_LABEL[r.status] ?? r.status}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => {
                          setOpenId(openId === r.id ? null : r.id);
                          setNote("");
                          setError(null);
                        }}
                        className="rounded-md border border-border px-2 py-1 text-xs"
                      >
                        {openId === r.id ? "Close" : "Review"}
                      </button>
                    </td>
                  </tr>

                  {openId === r.id ? (
                    <tr key={`${r.id}-detail`} className="border-t border-border/50 bg-card/30">
                      <td colSpan={8} className="px-4 py-4">
                        <div className="grid gap-4 md:grid-cols-2">
                          <div className="space-y-2 text-sm">
                            <div>
                              <div className="text-xs uppercase text-muted-foreground">Customer reason</div>
                              <p className="mt-1 whitespace-pre-wrap">{r.reason}</p>
                            </div>
                            <div>
                              <div className="text-xs uppercase text-muted-foreground">Eligibility notes</div>
                              <p className="mt-1 text-muted-foreground">{r.eligibility_notes ?? "—"}</p>
                            </div>
                            <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                              <div>Credits consumed: {r.credits_consumed}</div>
                              <div>Days since payment: {r.days_since_payment ?? "—"}</div>
                              <div>
                                Refund amount:{" "}
                                {r.refund_amount_paise ? `₹${(r.refund_amount_paise / 100).toFixed(2)}` : "—"}
                              </div>
                              <div>Reviewed: {r.decided_at ? new Date(r.decided_at).toLocaleString() : "—"}</div>
                            </div>
                            {r.ai_summary ? (
                              <div>
                                <div className="text-xs uppercase text-muted-foreground">Advisory summary</div>
                                <p className="mt-1 text-muted-foreground">{r.ai_summary}</p>
                                {r.ai_recommendation ? (
                                  <p className="mt-1 text-xs text-primary">{r.ai_recommendation}</p>
                                ) : null}
                              </div>
                            ) : null}
                            {r.admin_note ? (
                              <div>
                                <div className="text-xs uppercase text-muted-foreground">Administrator note</div>
                                <p className="mt-1">{r.admin_note}</p>
                              </div>
                            ) : null}
                          </div>

                          <div>
                            <div className="text-xs uppercase text-muted-foreground">
                              Administrator note (shown to the customer)
                            </div>
                            <textarea
                              value={note}
                              onChange={(e) => setNote(e.target.value)}
                              rows={5}
                              className="mt-2 w-full rounded-lg border border-border bg-background p-3 text-sm outline-none focus:border-primary/60"
                            />
                            <p className="mt-2 text-xs text-muted-foreground">
                              Approving a refund suspends the account and clears all remaining credits.
                            </p>
                            <div className="mt-3 flex flex-wrap gap-2">
                              <button
                                disabled={decide.isPending}
                                onClick={() => decide.mutate({ id: r.id, decision: "approve" })}
                                className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-50"
                              >
                                <Check className="h-3.5 w-3.5" /> Approve refund
                              </button>
                              <button
                                disabled={decide.isPending}
                                onClick={() => decide.mutate({ id: r.id, decision: "decline" })}
                                className="inline-flex items-center gap-1 rounded-lg border border-destructive/50 px-3 py-2 text-xs font-semibold text-destructive disabled:opacity-50"
                              >
                                <X className="h-3.5 w-3.5" /> Reject
                              </button>
                              <button
                                disabled={decide.isPending}
                                onClick={() => decide.mutate({ id: r.id, decision: "request_info" })}
                                className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-2 text-xs disabled:opacity-50"
                              >
                                <MessageSquare className="h-3.5 w-3.5" /> Request more info
                              </button>
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ) : null}
                </Fragment>
              ))
            ) : (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">
                  No refund requests yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
