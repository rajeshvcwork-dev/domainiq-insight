import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useState } from "react";
import {
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Plus,
  Minus,
  UserX,
  UserCheck,
} from "lucide-react";

import {
  adminListUsers,
  adminAdjustCredits,
  adminSetUserStatus,
} from "@/lib/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/")({
  head: () => ({
    meta: [
      { title: "Users — Admin — DomainIQ AI" },
      {
        name: "description",
        content: "Admin user management.",
      },
    ],
  }),
  component: AdminUsers,
});

function AdminUsers() {
  const listUsers = useServerFn(adminListUsers);
  const adjust = useServerFn(adminAdjustCredits);
  const setStatus = useServerFn(adminSetUserStatus);

  const qc = useQueryClient();
  const [filter, setFilter] = useState("");

  const users = useQuery({
    queryKey: ["admin", "users"],
    queryFn: async () => {
      console.log("[AdminUsers] Calling adminListUsers...");
      const result = await listUsers();
      console.log("[AdminUsers] Result:", result);
      return result;
    },
    retry: false,
  });

  const adjustMutation = useMutation({
    mutationFn: (v: {
      user_id: string;
      delta: number;
      reason: string;
    }) => adjust({ data: v }),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: ["admin", "users"],
      });
    },
  });

  const statusMutation = useMutation({
    mutationFn: (v: {
      user_id: string;
      status:
        | "pending_payment"
        | "active"
        | "suspended";
    }) => setStatus({ data: v }),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: ["admin", "users"],
      });
    },
  });

  const filtered = (users.data ?? []).filter(
    (u: any) =>
      !filter ||
      u.email
        ?.toLowerCase()
        .includes(filter.toLowerCase()),
  );

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold">
          Users
        </h1>

        <input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Search email…"
          className="rounded-lg border border-border bg-card/60 px-3 py-2 text-sm outline-none"
        />
      </div>

      {users.isLoading && (
        <div className="flex justify-center py-12">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
        </div>
      )}

      {users.isError && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-5">
          <div className="flex items-center gap-2 font-semibold text-destructive">
            <ShieldAlert className="h-5 w-5" />
            Unable to load users
          </div>

          <pre className="mt-3 whitespace-pre-wrap text-xs text-destructive">
            {users.error instanceof Error
              ? users.error.message
              : String(users.error)}
          </pre>

          <button
            onClick={() => users.refetch()}
            className="mt-4 rounded-md border border-border px-3 py-2 text-xs hover:bg-card"
          >
            Retry
          </button>
        </div>
      )}

      {!users.isLoading && !users.isError && (
        <div className="panel overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-card/40 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-left">Email</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-right">Credits</th>
                <th className="px-4 py-3 text-right">Paid (₹)</th>
                <th className="px-4 py-3 text-left">Signed up</th>
                <th className="px-4 py-3 text-left">Actions</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map((u: any) => (
                <tr
                  key={u.user_id}
                  className="border-t border-border/50"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {u.roles?.includes("admin") && (
                        <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                      )}

                      <span className="truncate">
                        {u.email}
                      </span>
                    </div>

                    {u.mobile && (
                      <div className="text-xs text-muted-foreground">
                        {u.mobile}
                      </div>
                    )}
                  </td>

                  <td className="px-4 py-3">
                    <select
                      value={u.status}
                      onChange={(e) =>
                        statusMutation.mutate({
                          user_id: u.user_id,
                          status:
                            e.target.value as
                              | "pending_payment"
                              | "active"
                              | "suspended",
                        })
                      }
                      className="rounded border border-border bg-card px-2 py-1 text-xs"
                    >
                      <option value="pending_payment">
                        Pending
                      </option>
                      <option value="active">
                        Active
                      </option>
                      <option value="suspended">
                        Suspended
                      </option>
                    </select>
                  </td>

                  <td className="px-4 py-3 text-right font-mono">
                    {u.credits}
                  </td>

                  <td className="px-4 py-3 text-right">
                    {(
                      (u.total_paid_paise ?? 0) / 100
                    ).toFixed(0)}
                  </td>

                  <td className="px-4 py-3 text-xs">
                    {u.created_at
                      ? new Date(
                          u.created_at,
                        ).toLocaleDateString()
                      : "—"}
                  </td>

                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {u.status === "active" ? (
                        <button
                          onClick={() =>
                            statusMutation.mutate({
                              user_id: u.user_id,
                              status: "suspended",
                            })
                          }
                          className="inline-flex items-center gap-1 rounded border border-destructive/50 px-2 py-1 text-xs text-destructive hover:bg-destructive/10"
                        >
                          <UserX className="h-3 w-3" />
                          Deactivate
                        </button>
                      ) : (
                        <button
                          onClick={() =>
                            statusMutation.mutate({
                              user_id: u.user_id,
                              status: "active",
                            })
                          }
                          className="inline-flex items-center gap-1 rounded border border-primary/50 px-2 py-1 text-xs text-primary hover:bg-primary/10"
                        >
                          <UserCheck className="h-3 w-3" />
                          Activate
                        </button>
                      )}

                      <button
                        onClick={() =>
                          adjustMutation.mutate({
                            user_id: u.user_id,
                            delta: 100,
                            reason: "manual grant",
                          })
                        }
                        className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-xs hover:border-primary/60"
                      >
                        <Plus className="h-3 w-3" />
                        100
                      </button>

                      <button
                        onClick={() =>
                          adjustMutation.mutate({
                            user_id: u.user_id,
                            delta: -100,
                            reason: "manual deduct",
                          })
                        }
                        className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-xs hover:border-destructive/60"
                      >
                        <Minus className="h-3 w-3" />
                        100
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {!filtered.length && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-muted-foreground"
                  >
                    <ShieldAlert className="mx-auto mb-2 h-6 w-6" />
                    No users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}