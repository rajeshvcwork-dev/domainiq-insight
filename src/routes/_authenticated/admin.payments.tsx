import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Loader2, Undo2 } from "lucide-react";

import {
  adminListPayments,
  adminRefundOrder,
} from "@/lib/admin.functions";

export const Route = createFileRoute(
  "/_authenticated/admin/payments",
)({
  head: () => ({
    meta: [
      {
        title: "Payments — Admin — DomainIQ AI",
      },
      {
        name: "description",
        content: "Admin payments view.",
      },
    ],
  }),
  component: AdminPayments,
});

function AdminPayments() {
  const listPayments = useServerFn(adminListPayments);
  const refund = useServerFn(adminRefundOrder);
  const qc = useQueryClient();

  const q = useQuery({
    queryKey: ["admin", "payments"],
    queryFn: async () => {
      console.log("[AdminPayments] Calling adminListPayments...");
      const result = await listPayments();
      console.log("[AdminPayments] Result:", result);
      return result;
    },
    retry: false,
  });

  const refundMutation = useMutation({
    mutationFn: (order_id: string) =>
      refund({ data: { order_id } }),

    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: ["admin", "payments"],
      });

      qc.invalidateQueries({
        queryKey: ["admin", "users"],
      });
    },
  });

  const totalPaid = (q.data ?? [])
    .filter((o: any) => o.status === "paid")
    .reduce(
      (s: number, o: any) =>
        s + (o.amount_paise ?? 0),
      0,
    );

  const paidCount = (q.data ?? []).filter(
    (o: any) => o.status === "paid",
  ).length;

  const refundedCount = (q.data ?? []).filter(
    (o: any) => o.status === "refunded",
  ).length;

  return (
    <div>
      <h1 className="mb-6 font-display text-2xl font-semibold">
        Payments
      </h1>

      {q.isError && (
        <div className="mb-6 rounded-lg border border-destructive/40 bg-destructive/10 p-5">
          <div className="font-semibold text-destructive">
            Unable to load payments
          </div>

          <pre className="mt-3 whitespace-pre-wrap text-xs text-destructive">
            {q.error instanceof Error
              ? q.error.message
              : String(q.error)}
          </pre>

          <button
            onClick={() => q.refetch()}
            className="mt-4 rounded-md border border-border px-3 py-2 text-xs hover:bg-card"
          >
            Retry
          </button>
        </div>
      )}

      <div className="mb-6 grid gap-4 md:grid-cols-4">
        <div className="panel p-5">
          <div className="text-xs text-muted-foreground">
            Total revenue
          </div>
          <div className="mt-1 font-display text-2xl font-semibold">
            ₹{(totalPaid / 100).toFixed(2)}
          </div>
        </div>

        <div className="panel p-5">
          <div className="text-xs text-muted-foreground">
            Paid transactions
          </div>
          <div className="mt-1 font-display text-2xl font-semibold">
            {paidCount}
          </div>
        </div>

        <div className="panel p-5">
          <div className="text-xs text-muted-foreground">
            Refunded
          </div>
          <div className="mt-1 font-display text-2xl font-semibold">
            {refundedCount}
          </div>
        </div>

        <div className="panel p-5">
          <div className="text-xs text-muted-foreground">
            Total orders
          </div>
          <div className="mt-1 font-display text-2xl font-semibold">
            {q.data?.length ?? 0}
          </div>
        </div>
      </div>

      {q.isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
        </div>
      ) : !q.isError ? (
        <div className="panel overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-card/40 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-left">
                  Date
                </th>
                <th className="px-4 py-3 text-left">
                  Order ID
                </th>
                <th className="px-4 py-3 text-left">
                  Payment ID
                </th>
                <th className="px-4 py-3 text-right">
                  Amount
                </th>
                <th className="px-4 py-3 text-left">
                  Status
                </th>
                <th className="px-4 py-3 text-left">
                  Action
                </th>
              </tr>
            </thead>

            <tbody>
              {q.data?.map((o: any) => (
                <tr
                  key={o.id}
                  className="border-t border-border/50"
                >
                  <td className="px-4 py-3 whitespace-nowrap">
                    {o.created_at
                      ? new Date(
                          o.created_at,
                        ).toLocaleString()
                      : "—"}
                  </td>

                  <td className="px-4 py-3 font-mono text-xs">
                    {o.razorpay_order_id}
                  </td>

                  <td className="px-4 py-3 font-mono text-xs">
                    {o.razorpay_payment_id ?? "—"}
                  </td>

                  <td className="px-4 py-3 text-right">
                    ₹
                    {(
                      (o.amount_paise ?? 0) / 100
                    ).toFixed(2)}
                  </td>

                  <td className="px-4 py-3 capitalize">
                    <span
                      className={`rounded px-2 py-0.5 text-xs ${
                        o.status === "paid"
                          ? "bg-primary/20 text-primary"
                          : o.status === "refunded"
                            ? "bg-destructive/20 text-destructive"
                            : "bg-muted/50"
                      }`}
                    >
                      {o.status}
                    </span>

                    {o.refunded_at && (
                      <div className="mt-1 text-[10px] text-muted-foreground">
                        {new Date(
                          o.refunded_at,
                        ).toLocaleDateString()}
                      </div>
                    )}
                  </td>

                  <td className="px-4 py-3">
                    {o.status === "paid" ? (
                      <button
                        onClick={() => {
                          if (
                            confirm(
                              "Mark this payment refunded? The user's account will be deactivated and remaining credits removed.",
                            )
                          ) {
                            refundMutation.mutate(
                              o.id,
                            );
                          }
                        }}
                        disabled={
                          refundMutation.isPending
                        }
                        className="inline-flex items-center gap-1 rounded border border-destructive/50 px-2 py-1 text-xs text-destructive hover:bg-destructive/10 disabled:opacity-50"
                      >
                        <Undo2 className="h-3 w-3" />
                        Refund
                      </button>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        —
                      </span>
                    )}
                  </td>
                </tr>
              ))}

              {!q.data?.length && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-muted-foreground"
                  >
                    No payments recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}