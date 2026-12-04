import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { Button, ErrorState, LoadingState, Panel, StatusBadge } from "../../components/ui";
import { useAuth } from "../../features/auth/AuthProvider";
import { authApi } from "../../features/auth/auth";
import { useMyTickets } from "../../features/events/hooks";
import { eventsApi } from "../../services/api/events";
import type { TicketQr } from "../../types/api";
import { errorMessage, idOf } from "../../utils/format";
import { SessionShell } from "../../layouts/SessionShell";

const schema = z.object({ name: z.string().min(2, "Enter your name."), phone: z.string().min(7, "Enter a valid phone number.").optional().or(z.literal("")) });
type FormValues = z.infer<typeof schema>;

export default function AccountPage() {
  const { session, isRestoring, clearSession } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const myTickets = useMyTickets();
  const [revealedQr, setRevealedQr] = useState<TicketQr | null>(null);
  const [qrLoadingId, setQrLoadingId] = useState("");
  const [qrError, setQrError] = useState("");
  const form = useForm<FormValues>({ resolver: zodResolver(schema) });
  useEffect(() => { if (session) form.reset({ name: session.user.name, phone: session.user.phone ?? "" }); }, [form, session]);
  const update = useMutation({ mutationFn: authApi.updateMe, onSuccess: () => queryClient.invalidateQueries({ queryKey: ["auth", "session"] }) });
  const logout = useMutation({ mutationFn: authApi.logout, onSettled: () => { clearSession(); navigate("/login", { replace: true }); } });

  const loadQr = async (ticketId: string) => {
    setQrError("");
    setQrLoadingId(ticketId);
    try {
      const qr = await eventsApi.getTicketQr(ticketId);
      setRevealedQr(qr);
    } catch (err) {
      setQrError(errorMessage(err, "Unable to load ticket QR token."));
    } finally {
      setQrLoadingId("");
    }
  };
  if (isRestoring) return <LoadingState />;
  if (!session) return <ErrorState message="Your session has ended." />;
  return (
    <SessionShell>
      <div className="page account-layout">
        <header className="workspace-header">
          <p className="eyebrow">Account</p>
          <h1>Profile settings</h1>
          <p>Update the name and phone on this account. Role access is assigned by Sahaksh League administrators.</p>
        </header>
        <Panel title="Personal details">
          <form className="form-grid" onSubmit={form.handleSubmit((values) => update.mutate({ name: values.name, phone: values.phone || undefined }))}>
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
        <Panel title="My event tickets" eyebrow="Gate passes" className="account-access">
          <div className="event-list">
            {myTickets.isLoading && <p className="muted">Loading tickets…</p>}
            {myTickets.data?.length ? myTickets.data.map((ticket) => {
              const tId = idOf(ticket);
              const eventName = typeof ticket.event === "object" && ticket.event?.name
                ? ticket.event.name
                : typeof ticket.eventId === "object" && ticket.eventId?.name
                  ? ticket.eventId.name
                  : "Event pass";
              return (
                <article className="event-row" key={tId}>
                  <div>
                    <h3>{ticket.ticketNo ?? tId}</h3>
                    <p>{eventName}</p>
                  </div>
                  <div className="row-actions">
                    <StatusBadge tone={ticket.status === "USED" ? "warning" : "success"}>
                      {ticket.status ?? "VALID"}
                    </StatusBadge>
                    <Button
                      type="button"
                      className="secondary"
                      disabled={qrLoadingId === tId}
                      onClick={() => loadQr(tId)}
                    >
                      {qrLoadingId === tId ? "Loading…" : "Show QR"}
                    </Button>
                  </div>
                </article>
              );
            }) : !myTickets.isLoading && <p className="muted">No tickets issued for this account yet.</p>}
          </div>
          {qrError && <p className="field-error" role="alert">{qrError}</p>}
          {revealedQr && (
            <div className="price-preview">
              <b>Ticket QR Pass ({revealedQr.ticketNo ?? revealedQr.ticketId})</b>
              <span>Status: {revealedQr.status ?? "VALID"}</span>
              <span>QR Token: <code>{revealedQr.qrToken}</code></span>
            </div>
          )}
        </Panel>
      </div>
    </SessionShell>
  );
}
