"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { useSession } from "@/components/auth/session-provider";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { apiFetch } from "@/lib/session";

type Role = "buyer" | "seller" | "admin";
type UserStatus = "active" | "blocked";

type UserRow = {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: UserStatus;
  createdAt: string;
};

type ListResponse = {
  users: UserRow[];
  total: number;
  page: number;
  limit: number;
};

export default function AdminUsersPage() {
  const { user, loading } = useSession();
  const router = useRouter();

  const [users, setUsers] = useState<UserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [busy, setBusy] = useState(true);
  const [saving, setSaving] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const response = await apiFetch(
        `/api/admin/users?page=${page}&limit=${limit}`,
      );
      const data = (await response.json()) as ListResponse & { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not load users.");
        return;
      }
      setUsers(Array.isArray(data.users) ? data.users : []);
      setTotal(typeof data.total === "number" ? data.total : 0);
    } catch {
      setError("Could not load users.");
    } finally {
      setBusy(false);
    }
  }, [page, limit]);

  useEffect(() => {
    // Wait for the session to resolve; redirecting on the initial null user
    // would bounce admins to /account before their role is known.
    if (loading) return;
    if (!user || user.role !== "admin") {
      router.replace("/account");
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadUsers();
  }, [loading, user, router, loadUsers]);

  async function patchUser(
    id: string,
    field: "role" | "status",
    value: string,
  ) {
    setSaving((prev) => new Set([...prev, id]));
    setError(null);
    setMessage(null);

    const response = await apiFetch(`/api/admin/users/${id}/${field}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: value }),
    });

    const data = await response.json();
    if (!response.ok) {
      setError(data?.error ?? `Could not update ${field}.`);
      setSaving((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      return;
    }

    setMessage(`${field} updated.`);
    await loadUsers();
    setSaving((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }

  const pages = Math.ceil(total / limit);

  return (
    <DashboardShell
      role="admin"
      eyebrow="Administration"
      title="User management"
      description={`${total} user${total !== 1 ? "s" : ""} across ${pages} page${pages !== 1 ? "s" : ""}. Manage roles and account access.`}
    >
      {error ? (
        <p role="alert" className="rounded-md border border-destructive/40 px-3 py-2 text-sm text-danger-brand mb-6">
          {error}
        </p>
      ) : null}
      {message ? (
        <p role="status" className="rounded-md border border-mint/40 px-3 py-2 text-sm text-muted-foreground mb-6">
          {message}
        </p>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>All users</CardTitle>
        </CardHeader>
        <CardContent>
          {busy ? (
            <div className="p-5">
              <div className="h-5 w-32 animate-pulse rounded bg-muted-surface" />
            </div>
          ) : users.length === 0 ? (
            <div className="p-10 text-center text-sm text-muted-foreground">
              No users found.
            </div>
          ) : (
            <div
              role="region"
              aria-label="Users"
              tabIndex={0}
              className="min-w-0 max-w-full overflow-x-auto"
            >
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-line text-left text-xs font-medium text-muted-foreground">
                    <th className="pb-3">Name</th>
                    <th className="pb-3">Email</th>
                    <th className="pb-3">Role</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr
                      key={user.id}
                      className="border-b border-line hover:bg-muted-surface transition-colors"
                    >
                      <td className="py-4 text-sm font-medium">{user.name}</td>
                      <td className="py-4 text-sm text-muted-foreground">{user.email}</td>
                      <td className="py-4 text-sm">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                            user.role === "admin"
                              ? "bg-primary-soft text-primary"
                              : user.role === "seller"
                                ? "bg-amber/20 text-amber"
                                : "bg-mint/15 text-mint"
                          }`}
                        >
                          {user.role}
                        </span>
                      </td>
                      <td className="py-4 text-sm">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                            user.status === "active"
                              ? "bg-success/10 text-success"
                              : "bg-destructive/10 text-destructive"
                          }`}
                        >
                          {user.status}
                        </span>
                      </td>
                      <td className="py-4 text-right">
                        <div className="flex items-center gap-2 justify-end">
                          <select
                            value={user.role}
                            disabled={saving.has(user.id)}
                            onChange={(event) =>
                              patchUser(user.id, "role", event.target.value)
                            }
                            className="h-8 w-20 rounded-md border border-input bg-surface px-2 py-1 text-xs text-ink disabled:opacity-50"
                          >
                            <option value="buyer">Buyer</option>
                            <option value="seller">Seller</option>
                            <option value="admin">Admin</option>
                          </select>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={saving.has(user.id)}
                            onClick={() =>
                              patchUser(
                                user.id,
                                "status",
                                user.status === "active" ? "blocked" : "active",
                              )
                            }
                          >
                            {user.status === "active" ? "Block" : "Unblock"}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
        {pages > 1 && (
          <CardFooter className="border-t border-line pt-4 pb-6">
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">
                Page {page} of {pages}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page === 1 || busy}
                  onClick={() => setPage(page - 1)}
                >
                  Prev
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page === pages || busy}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          </CardFooter>
        )}
      </Card>
    </DashboardShell>
  );
}
