import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { QrTicketPass } from "../../components/QrCodeCard";
import { Button, ErrorState, LoadingState, Panel, StatusBadge } from "../../components/ui";
import { useAuth } from "../../features/auth/AuthProvider";
import { authApi } from "../../features/auth/auth";
import { useMyTickets } from "../../features/events/hooks";
import { idOf } from "../../utils/format";
import { SessionShell } from "../../layouts/SessionShell";

const schema = z.object({
  name: z.string().min(2, "Enter your name."),
  username: z
    .string()
    .regex(/^[a-zA-Z0-9_.-]{3,30}$/, "3–30 characters (letters, numbers, _, ., -).")
    .optional()
    .or(z.literal("")),
  phone: z.string().min(7, "Enter a valid phone number.").optional().or(z.literal("")),
  age: z.coerce.number().int().min(5).max(120).optional().or(z.nan()),
  weight: z.coerce.number().min(20).max(400).optional().or(z.nan()),
  avatarUrl: z.string().max(2048).optional().or(z.literal("")),
  bio: z.string().max(1000).optional().or(z.literal("")),
});
type FormValues = z.infer<typeof schema>;

export default function AccountPage() {
  const { session, isRestoring, clearSession } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const myTickets = useMyTickets();
  const form = useForm<FormValues>({ resolver: zodResolver(schema) });
  useEffect(() => {
    if (session) {
      form.reset({
        name: session.user.name,
        username: session.user.username ?? "",
        phone: session.user.phone ?? "",
        age: session.user.age ?? undefined,
        weight: session.user.weight ?? undefined,
        avatarUrl: session.user.avatarUrl ?? "",
        bio: session.user.bio ?? "",
      });
    }
  }, [form, session]);
  const update = useMutation({
    mutationFn: authApi.updateMe,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["auth", "session"] }),
  });
  const logout = useMutation({
    mutationFn: authApi.logout,
    onSettled: () => {
      clearSession();
      navigate("/login", { replace: true });
    },
  });

  if (isRestoring) return <LoadingState />;
  if (!session) return <ErrorState message="Your session has ended." />;

  const previewAvatar = form.watch("avatarUrl");

  return (
    <SessionShell>
      <div className="page account-layout">
        <header className="workspace-header">
          <p className="eyebrow">Account</p>
          <h1>Profile settings</h1>
          <p>Update your DP, bio, username, weight, and contact details. Role access is assigned by Sahaksh League administrators.</p>
        </header>
        <Panel title="Personal details">
          {previewAvatar && (
            <div className="profile-avatar-row">
              <img src={previewAvatar} alt={session.user.name} className="profile-avatar" />
              <span className="muted">Profile photo preview</span>
            </div>
          )}
          <form
            className="form-grid"
            onSubmit={form.handleSubmit((values) =>
              update.mutate({
                name: values.name,
                username: values.username || undefined,
                phone: values.phone || undefined,
                age: Number.isFinite(values.age) ? values.age : undefined,
                weight: Number.isFinite(values.weight) ? values.weight : undefined,
                avatarUrl: values.avatarUrl || undefined,
                bio: values.bio || undefined,
              }),
            )}
          >
            <label>
              Name
              <input
                aria-invalid={Boolean(form.formState.errors.name)}
                aria-describedby={form.formState.errors.name ? "account-name-error" : undefined}
                {...form.register("name")}
              />
              {form.formState.errors.name && (
                <small id="account-name-error" className="field-error" role="alert">
                  {form.formState.errors.name.message}
                </small>
              )}
            </label>
            <label>
              Unique username
              <input placeholder="e.g. athlete_01" {...form.register("username")} />
              {form.formState.errors.username && (
                <small className="field-error" role="alert">
                  {form.formState.errors.username.message}
                </small>
              )}
            </label>
            <label>
              Email
              <input value={session.user.email ?? "Not provided"} disabled />
            </label>
            <label>
              Phone
              <input
                aria-invalid={Boolean(form.formState.errors.phone)}
                aria-describedby={form.formState.errors.phone ? "account-phone-error" : undefined}
                {...form.register("phone")}
              />
              {form.formState.errors.phone && (
                <small id="account-phone-error" className="field-error" role="alert">
                  {form.formState.errors.phone.message}
                </small>
              )}
            </label>
            <label>
              Age
              <input type="number" min={5} max={120} {...form.register("age")} />
            </label>
            <label>
              Weight (kg)
              <input type="number" step="0.1" min={20} max={400} {...form.register("weight")} />
            </label>
            <label className="full-span">
              DP / Avatar image URL
              <input type="url" placeholder="https://..." {...form.register("avatarUrl")} />
            </label>
            <label className="full-span">
              Bio
              <textarea rows={3} placeholder="Tell the league about your training or goals…" {...form.register("bio")} />
            </label>
            <label>
              Account ID
              <input value={session.user.id} disabled />
            </label>
            {update.error && (
              <p className="field-error" role="alert">
                {(update.error as { message?: string }).message}
              </p>
            )}
            {update.isSuccess && (
              <p className="success-message" role="status">
                Profile updated.
              </p>
            )}
            <div className="form-actions">
              <Button disabled={update.isPending}>{update.isPending ? "Saving…" : "Save profile"}</Button>
              <Button type="button" className="secondary" disabled={logout.isPending} onClick={() => logout.mutate()}>Sign out</Button>
            </div>
          </form>
        </Panel>
        <Panel title="Assigned access" eyebrow="Roles" className="account-access">
          <div className="role-list">
            {session.roles.length ? session.roles.map((role) => (
              <article key={`${role.code}-${role.scopeType}-${role.scopeId ?? "global"}`}>
                <StatusBadge tone={role.code === "OWNER" ? "live" : "neutral"}>{role.code.replace(/_/g, " ")}</StatusBadge>
                <p>{role.scopeType === "GLOBAL" ? "Platform-wide" : `${role.scopeType.toLowerCase()} scope`}</p>
              </article>
            )) : <p className="muted">No roles are assigned to this account yet.</p>}
          </div>
        </Panel>
        <Panel title="My event tickets" eyebrow="Downloadable QR passes" className="full-span">
          <div className="ticket-pass-grid">
            {myTickets.isLoading && <p className="muted">Loading tickets…</p>}
            {myTickets.data?.length
              ? myTickets.data.map((ticket) => <QrTicketPass key={idOf(ticket)} ticket={ticket} />)
              : !myTickets.isLoading && <p className="muted">No tickets issued for this account yet.</p>}
          </div>
        </Panel>
      </div>
    </SessionShell>
  );
}
