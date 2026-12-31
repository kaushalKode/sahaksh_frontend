import { Pencil, RefreshCw, Trash2, UsersRound } from "lucide-react";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, LoadingState, Modal, Panel, StatusBadge } from "../../components/ui";
import { useAuth } from "../../features/auth/AuthProvider";
import { isOwner } from "../../features/auth/permissions";
import { operationsApi, type OwnerUser } from "../../services/api/operations";
import { errorMessage, formatDateTime, idOf } from "../../utils/format";
import { sanitizeUsername } from "../../utils/username";

type UserForm = {
  name: string;
  username: string;
  email: string;
  phone: string;
  age: string;
  weight: string;
  avatarUrl: string;
  bio: string;
  status: string;
};

const emptyForm: UserForm = {
  name: "",
  username: "",
  email: "",
  phone: "",
  age: "",
  weight: "",
  avatarUrl: "",
  bio: "",
  status: "ACTIVE",
};

const formFromUser = (user: OwnerUser): UserForm => ({
  name: user.name ?? "",
  username: user.username ?? "",
  email: user.email ?? "",
  phone: user.phone ?? "",
  age: user.age === null || user.age === undefined ? "" : String(user.age),
  weight: user.weight === null || user.weight === undefined ? "" : String(user.weight),
  avatarUrl: user.avatarUrl ?? "",
  bio: user.bio ?? "",
  status: user.status ?? "ACTIVE",
});

const roleLabel = (user: OwnerUser) =>
  user.roles?.length ? user.roles.map((role) => role.code.replace(/_/g, " ")).join(" · ") : "No role assignment";

const organizationLabel = (user: OwnerUser) => {
  const names = user.organizationMemberships?.map((membership) => membership.organization?.name).filter(Boolean) ?? [];
  return names.length ? names.join(" · ") : "—";
};

export default function OwnerUsersPage() {
  const { session } = useAuth();
  const owner = isOwner(session ?? undefined);
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [editingUser, setEditingUser] = useState<OwnerUser | null>(null);
  const [form, setForm] = useState<UserForm>(emptyForm);

  const users = useQuery({
    queryKey: ["owner", "users"],
    queryFn: ({ signal }) => operationsApi.users(signal),
    enabled: owner,
  });

  const updateUser = useMutation({
    mutationFn: () => {
      if (!editingUser) throw new Error("Select a user first.");
      return operationsApi.updateUser(idOf(editingUser), {
        name: form.name.trim(),
        username: form.username.trim() || null,
        email: form.email.trim() || null,
        phone: form.phone.trim() || null,
        age: form.age.trim() ? Number(form.age) : null,
        weight: form.weight.trim() ? Number(form.weight) : null,
        avatarUrl: form.avatarUrl.trim() || null,
        bio: form.bio.trim() || null,
        status: form.status,
      });
    },
    onSuccess: () => {
      setEditingUser(null);
      setForm(emptyForm);
      queryClient.invalidateQueries({ queryKey: ["owner", "users"] });
    },
  });

  const deleteUser = useMutation({
    mutationFn: (userId: string) => operationsApi.deleteUser(userId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["owner", "users"] }),
  });

  const visibleUsers = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return users.data?.users ?? [];
    return (users.data?.users ?? []).filter((user) =>
      [user.name, user.username, user.email, user.phone, user.status, roleLabel(user), organizationLabel(user)]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle)),
    );
  }, [search, users.data?.users]);

  const beginEdit = (user: OwnerUser) => {
    setEditingUser(user);
    setForm(formFromUser(user));
    updateUser.reset();
  };

  const confirmDelete = (user: OwnerUser) => {
    const confirmation = window.confirm(
      `Delete ${user.name}? This permanently removes the account and its dependent participant/visitor records, orders, tickets, activity, memberships, roles, and verification records.`,
    );
    if (confirmation) deleteUser.mutate(idOf(user));
  };

  if (!owner) return null;

  return (
    <div className="page owner-workspace">
      <header className="workspace-header">
        <p className="eyebrow">Owner-only data cleaning</p>
        <h1>User directory</h1>
        <p>
          Every user row is shown as returned by the database, including duplicates. Edit profile data or permanently
          clean a participant, visitor, or eligible gym-admin account.
        </p>
      </header>

      <Panel
        title="All users"
        eyebrow={`${users.data?.total ?? 0} database record${users.data?.total === 1 ? "" : "s"} · no deduplication`}
        className="full-span"
        action={
          <Button type="button" className="secondary" onClick={() => users.refetch()} disabled={users.isFetching}>
            <RefreshCw size={15} /> {users.isFetching ? "Refreshing…" : "Refresh"}
          </Button>
        }
      >
        <div className="user-directory-toolbar">
          <input
            type="search"
            aria-label="Search users"
            placeholder="Search name, username, email, phone, role, gym…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <span className="muted">Showing {visibleUsers.length} record{visibleUsers.length === 1 ? "" : "s"}</span>
        </div>

        {users.isLoading && <LoadingState message="Loading every user record…" />}
        {users.error && <p className="field-error" role="alert">{errorMessage(users.error)}</p>}
        {deleteUser.error && <p className="field-error" role="alert">{errorMessage(deleteUser.error)}</p>}

        <div className="owner-user-list">
          {visibleUsers.map((user) => (
            <article className="owner-user-card" key={idOf(user)}>
              <div className="owner-user-card-heading">
                <div>
                  <p className="eyebrow">ID: {idOf(user)}</p>
                  <h3>{user.name}</h3>
                  <p className="muted">{user.username ? `@${user.username} · ` : ""}{roleLabel(user)}</p>
                </div>
                <StatusBadge tone={user.status === "ACTIVE" ? "success" : "warning"}>{user.status ?? "UNKNOWN"}</StatusBadge>
              </div>
              <div className="owner-user-details">
                <span><b>Contact</b>{user.email ?? "—"}{user.phone ? ` · ${user.phone}` : ""}</span>
                <span><b>Role scope</b>{organizationLabel(user)}</span>
                <span><b>Created</b>{formatDateTime(user.createdAt)}</span>
                <span><b>Updated</b>{formatDateTime(user.updatedAt)}</span>
                {user.participant && <span><b>Participant profile</b>{user.participant.displayName ?? user.participant.id}</span>}
              </div>
              <div className="row-actions">
                <Button type="button" className="secondary" onClick={() => beginEdit(user)} disabled={deleteUser.isPending}>
                  <Pencil size={14} /> Edit
                </Button>
                <Button type="button" className="secondary" onClick={() => confirmDelete(user)} disabled={deleteUser.isPending}>
                  <Trash2 size={14} /> Delete &amp; clean
                </Button>
              </div>
            </article>
          ))}
        </div>
        {!users.isLoading && !users.error && !visibleUsers.length && <p className="muted">No user records match this search.</p>}
      </Panel>

      <Modal open={Boolean(editingUser)} onClose={() => setEditingUser(null)} title={`Edit ${editingUser?.name ?? "user"}`} eyebrow="Owner data cleaning">
        <form
          className="form-grid"
          onSubmit={(event) => {
            event.preventDefault();
            updateUser.mutate();
          }}
        >
          <label>Name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label>
          <label>Username<input value={form.username} onChange={(event) => setForm({ ...form, username: sanitizeUsername(event.target.value) })} /></label>
          <label>Email<input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
          <label>Phone<input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label>
          <label>Age<input type="number" min={5} max={120} value={form.age} onChange={(event) => setForm({ ...form, age: event.target.value })} /></label>
          <label>Weight (kg)<input type="number" min={20} max={400} step="0.1" value={form.weight} onChange={(event) => setForm({ ...form, weight: event.target.value })} /></label>
          <label>Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}><option value="ACTIVE">Active</option><option value="SUSPENDED">Suspended</option><option value="PENDING">Pending</option></select></label>
          <label>Avatar URL<input value={form.avatarUrl} onChange={(event) => setForm({ ...form, avatarUrl: event.target.value })} /></label>
          <label className="full-span">Bio<textarea rows={3} value={form.bio} onChange={(event) => setForm({ ...form, bio: event.target.value })} /></label>
          {updateUser.error && <p className="field-error" role="alert">{errorMessage(updateUser.error)}</p>}
          <p className="muted full-span"><UsersRound size={14} /> Roles, role scopes, registrations, and memberships are displayed for inspection; role assignments are not changed by this edit.</p>
          <div className="row-actions full-span"><Button type="button" className="secondary" onClick={() => setEditingUser(null)}>Cancel</Button><Button disabled={updateUser.isPending}>{updateUser.isPending ? "Saving…" : "Save user"}</Button></div>
        </form>
      </Modal>
    </div>
  );
}
