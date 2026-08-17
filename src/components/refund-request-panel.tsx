import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Loader2, ReceiptText } from "lucide-react";

import {
  getRefundEligibility,
  listMyRefundRequests,
  submitRefundRequest,
} from "@/lib/refunds.functions";

const OPEN_STATUSES = ["submitted", "under_review", "info_requested"];

export function RefundRequestPanel() {
  const eligibilityFn = useServerFn(getRefundEligibility);
  const listFn = useServerFn(listMyRefundRequests);
  const submitFn = useServerFn(submitRefundRequest);
  const qc = useQueryClient();

  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [confirmation, setConfirmation] = useState<string | null>(null);

  const eligibility = useQuery({ queryKey: ["refund", "eligibility"], queryFn: () => eligibilityFn() });
  const requests = useQuery({ queryKey: ["refund", "mine"], queryFn: () => listFn() });

  const mutation = useMutation({
    mutationFn: () => submitFn({ data: { reason: reason.trim() } }),
    onSuccess: (res) => {
      setConfirmation(
        res.eligibility.meets_standard_policy
          ? "Your refund request has been received and meets our standard refund conditions. It is now under review and we will get back to you."
          : "Your refund request has been received and is now under review. We will review your request and get back to you.",
      );
      setReason("");
      setOpen(false);
      qc.invalidateQueries({ queryKey: ["refund"] });
    },
  });

  const hasOpenRequest = (requests.data ?? []).some((r: any) => OPEN_STATUSES.includes(r.status));

  return (
    <section className="mt-10">
      <h2 className="mb-3 flex items-center gap-2 font-display text-lg">
        <ReceiptText className="h-4 w-4 text-primary" /> Refunds
      </h2>

      <div className="panel p-5">
        {confirmation ? (
          <div className="mb-4 flex items-start gap-2 rounded-lg border border-primary/40 bg-primary/10 p-3 text-sm">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span>{confirmation}</span>
          </div>
        ) : null}

        <p className="text-sm text-muted-foreground">
          {eligibility.isLoading
            ? "Checking your refund eligibility…"
            : eligibility.data?.meets_standard_policy
              ? "Your account currently meets our standard refund conditions."
              : "Your account falls outside the standard refund conditions — you can still submit a request for manual review."}
        </p>
        {eligibility.data?.notes ? (
          <p className="mt-1 text-xs text-muted-foreground">{eligibility.data.notes}</p>
        ) : null}

        {hasOpenRequest ? (
          <p className="mt-4 rounded-lg border border-border bg-card/60 p-3 text-sm">
            You already have an open refund request under review. We will get back to you on that request.
          </p>
        ) : open ? (
          <form
            className="mt-4 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (reason.trim().length < 20) return;
              mutation.mutate();
            }}
          >
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={4}
              placeholder="Tell us why you're requesting a refund (at least 20 characters)…"
              className="w-full rounded-lg border border-border bg-background p-3 text-sm outline-none focus:border-primary/60"
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={mutation.isPending || reason.trim().length < 20}
                className="inline-flex items-center gap-2 rounded-lg bg-gradient-brand px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50"
              >
                {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Submit refund request
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg border border-border px-4 py-2 text-sm"
              >
                Cancel
              </button>
            </div>
            {mutation.error ? (
              <p className="text-sm text-destructive">{(mutation.error as Error).message}</p>
            ) : null}
          </form>
        ) : (
          <button
            onClick={() => setOpen(true)}
            className="mt-4 inline-flex items-center gap-2 rounded-lg border border-primary/40 bg-primary/10 px-4 py-2 text-sm font-medium text-primary"
          >
            <ReceiptText className="h-4 w-4" /> Request refund
          </button>
        )}

        {requests.data?.length ? (
          <div className="mt-6 overflow-hidden rounded-lg border border-border/60">
            <table className="w-full text-sm">
              <thead className="bg-card/40 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-2 text-left">Submitted</th>
                  <th className="px-4 py-2 text-left">Status</th>
                  <th className="px-4 py-2 text-left">Reviewed</th>
                  <th className="px-4 py-2 text-left">Administrator note</th>
                </tr>
              </thead>
              <tbody>
                {requests.data.map((r: any) => (
                  <tr key={r.id} className="border-t border-border/50">
                    <td className="px-4 py-2">{new Date(r.created_at).toLocaleString()}</td>
                    <td className="px-4 py-2 capitalize">{String(r.status).replace("_", " ")}</td>
                    <td className="px-4 py-2">{r.decided_at ? new Date(r.decided_at).toLocaleString() : "—"}</td>
                    <td className="px-4 py-2 text-muted-foreground">{r.admin_note ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </section>
  );
}
