import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Undo2 } from "lucide-react";

import { adminListPayments, adminRefundOrder } from "@/lib/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/payments")({
  head: () => ({
    meta: [{ title: "Payments — Admin — DomainIQ AI" }, { name: "description", content: "Admin payments view." }],
  }),
  component: AdminPayments,
});

function AdminPayments() {
  const listPayments = useServerFn(adminListPayments);
  const refund = useServerFn(adminRefundOrder);
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin", "payments"], queryFn: () => listPayments() });

  const refundMutation = useMutation({
    mutationFn: (order_id: string) => refund({ data: { order_id } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "payments"] });
      qc.invalidateQueries({ queryKey: ["admin", "users"] });
    },
  });

  const totalPaid = (q.data ?? []).filter((o: any) => o.status === "paid").reduce((s: number, o: any) => s + o.amount_paise, 0);
  const paidCount = (q.data ?? []).filter((o: any) => o.status === "paid").length;
  const refundedCount = (q.data ?? []).filter((o: any) => o.status === "refunded").length;


  return (
    <div>
      <h1 className="mb-6 font-display text-2xl font-semibold">Payments</h1>

      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <div className="panel p-5">
          <div className="text-xs text-muted-foreground">Total revenue</div>
          <div className="mt-1 font-display text-2xl font-semibold">₹{(totalPaid / 100).toFixed(2)}</div>
        </div>
        <div className="panel p-5">
          <div className="text-xs text-muted-foreground">Paid transactions</div>
          <div className="mt-1 font-display text-2xl font-semibold">{paidCount}</div>
        </div>
        <div className="panel p-5">
          <div className="text-xs text-muted-foreground">Total orders</div>
          <div className="mt-1 font-display text-2xl font-semibold">{q.data?.length ?? 0}</div>
        </div>
      </div>

      {q.isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>
      ) : (
        <div className="panel overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-card/40 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-left">Date</th>
                <th className="px-4 py-3 text-left">Order ID</th>
                <th className="px-4 py-3 text-left">Payment ID</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-left">Status</th>
              </tr>
            </thead>
            <tbody>
              {q.data?.map((o: any) => (
                <tr key={o.id} className="border-t border-border/50">
                  <td className="px-4 py-3 whitespace-nowrap">{new Date(o.created_at).toLocaleString()}</td>
                  <td className="px-4 py-3 font-mono text-xs">{o.razorpay_order_id}</td>
                  <td className="px-4 py-3 font-mono text-xs">{o.razorpay_payment_id ?? "—"}</td>
                  <td className="px-4 py-3 text-right">₹{(o.amount_paise / 100).toFixed(2)}</td>
                  <td className="px-4 py-3 capitalize">
                    <span className={`rounded px-2 py-0.5 text-xs ${o.status === "paid" ? "bg-primary/20 text-primary" : "bg-muted/50"}`}>
                      {o.status}
                    </span>
                  </td>
                </tr>
              ))}
              {!q.data?.length && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">No payments recorded yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
