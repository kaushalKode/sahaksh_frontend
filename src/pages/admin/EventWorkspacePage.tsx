import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { useUiStore } from "../../app/store/uiStore";
import { Button, Panel } from "../../components/ui";
import { useAuth } from "../../features/auth/AuthProvider";
import { isOwner } from "../../features/auth/permissions";
import { useEvents } from "../../features/events/hooks";
import { duties, eventDayApi, type DisplaySettings, type Duty, type EventAdmin } from "../../services/api/eventDay";
import { eventsApi } from "../../services/api/events";
import { operationsApi } from "../../services/api/operations";
import { errorMessage, idOf } from "../../utils/format";

const labels: Record<Duty, string> = { CHECK_IN: "Check-in", PHOTO_VERIFICATION: "Public media moderation", JUDGE: "Judging and disputes", ORGANIZATION_REGISTRATION: "Organization registration", PARTICIPANT_CREATION: "Participant account creation", VISITOR_CREATION: "Visitor account creation", EVENT_OPERATIONS: "Event and competition settings" };
const settingLabels: Record<keyof Omit<DisplaySettings, "eventId">, string> = { enabled: "Enable display", showParticipants: "Participants", showCompetitions: "Competitions", showScores: "Scores", showActivities: "Approved public media" };

function TeamMember({ admin, eventId }: { admin: EventAdmin; eventId: string }) {
  const client = useQueryClient();
  const [selected, setSelected] = useState<Duty[]>(admin.duties);
  const save = useMutation({ mutationFn: () => eventDayApi.duties(eventId, admin.user.id, selected), onSuccess: () => client.invalidateQueries({ queryKey: ["event-admins", eventId] }) });
  const revoke = useMutation({ mutationFn: () => eventDayApi.revoke(eventId, admin.user.id), onSuccess: () => client.invalidateQueries({ queryKey: ["event-admins", eventId] }) });
  return <article className="event-row"><div><h3>{admin.user.name}</h3><p>{[admin.user.email, admin.user.phone, admin.user.status].filter(Boolean).join(" · ")}</p><p>Assignment: {admin.assignmentId}</p><fieldset><legend>Duties for this event</legend>{duties.map(duty => <label key={duty} style={{ display: "block" }}><input type="checkbox" checked={selected.includes(duty)} onChange={e => setSelected(e.target.checked ? [...selected, duty] : selected.filter(d => d !== duty))} /> {labels[duty]}</label>)}</fieldset><div className="row-actions"><Button type="button" disabled={save.isPending} onClick={() => save.mutate()}>Save duties</Button><Button type="button" className="secondary" disabled={revoke.isPending} onClick={() => { if (window.confirm(`Revoke ${admin.user.name}'s assignment and duties for this event?`)) revoke.mutate(); }}>Revoke assignment</Button></div>{save.isSuccess && <p role="status">Duties saved.</p>}{(save.error || revoke.error) && <p className="field-error" role="alert">{errorMessage(save.error || revoke.error)}</p>}</div></article>;
}

function DisplayControls({ eventId, slug }: { eventId: string; slug?: string }) {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["display-settings", eventId], queryFn: ({ signal }) => eventDayApi.display(eventId, signal) });
  const [draft, setDraft] = useState<Partial<DisplaySettings>>({});
  const save = useMutation({ mutationFn: (settings: Omit<DisplaySettings, "eventId">) => eventDayApi.saveDisplay(eventId, settings), onSuccess: data => { client.setQueryData(["display-settings", eventId], data); setDraft({}); } });
  const settings = query.data && { ...query.data, ...draft };
  return <Panel title="Event-day display"><p className="muted">These settings control the event-day display only.</p>{query.isLoading && <p>Loading display settings…</p>}{query.error && <p className="field-error" role="alert">{errorMessage(query.error)}</p>}{settings && <form onSubmit={e => { e.preventDefault(); const { eventId: _eventId, ...values } = settings; save.mutate(values); }}>{(Object.keys(settingLabels) as Array<keyof typeof settingLabels>).map(key => <label key={key} style={{ display: "block" }}><input type="checkbox" checked={settings[key]} onChange={e => setDraft({ ...draft, [key]: e.target.checked })} /> {settingLabels[key]}</label>)}<Button disabled={save.isPending}>Save display settings</Button>{save.isSuccess && <p role="status">Display settings saved.</p>}{save.error && <p className="field-error" role="alert">{errorMessage(save.error)}</p>}</form>}{slug && <p><Link to={`/events/${encodeURIComponent(slug)}/event-day`}>Open public event-day display</Link></p>}</Panel>;
}

export default function EventWorkspacePage() {
  const { activeEventId } = useUiStore();
  const { session } = useAuth();
  const owner = isOwner(session ?? undefined);
  const events = useEvents();
  const eventId = activeEventId || "";
  const client = useQueryClient();
  const admins = useQuery({ queryKey: ["event-admins", eventId, session?.user.id], queryFn: ({ signal }) => eventDayApi.admins(eventId, signal), enabled: owner && !!eventId });
  const users = useQuery({ queryKey: ["workspace-users", session?.user.id], queryFn: ({ signal }) => operationsApi.users(signal), enabled: owner && !!eventId });
  const organizations = useQuery({ queryKey: ["event-organizations", eventId, session?.user.id], queryFn: ({ signal }) => eventsApi.organizations(eventId, signal), enabled: !!eventId });
  const [userId, setUserId] = useState("");
  const [newAdmin, setNewAdmin] = useState({ name: "", email: "", phone: "", password: "" });
  const [attendeeOrganizationId, setAttendeeOrganizationId] = useState("");
  const refreshTeam = () => { client.invalidateQueries({ queryKey: ["event-admins", eventId] }); client.invalidateQueries({ queryKey: ["workspace-users"] }); };
  const assign = useMutation({ mutationFn: () => eventDayApi.assign(eventId, userId), onSuccess: () => { setUserId(""); refreshTeam(); } });
  const create = useMutation({ mutationFn: () => operationsApi.createUser({ name: newAdmin.name.trim(), password: newAdmin.password, email: newAdmin.email.trim() || undefined, phone: newAdmin.phone.trim() || undefined, roleCode: "EVENT_ADMIN", scopeType: "EVENT", scopeId: eventId }), onSuccess: () => { setNewAdmin({ name: "", email: "", phone: "", password: "" }); refreshTeam(); } });
  const attendeeOrganization = organizations.data?.find((item) => idOf(item) === attendeeOrganizationId);
  const organization = attendeeOrganization?.organization ?? (typeof attendeeOrganization?.organizationId === "object" ? attendeeOrganization.organizationId : undefined);
  const attendeeRegistrationCode = organization?.inviteCode ?? organization?.slug;
  const attendeeRegistrationPath = attendeeRegistrationCode
    ? `/join/${encodeURIComponent(attendeeRegistrationCode)}?eventId=${encodeURIComponent(eventId)}`
    : `/join?eventId=${encodeURIComponent(eventId)}`;
  if (!eventId) return <div className="page"><h1>Event workspace</h1><p>Select an assigned event to continue.</p></div>;
  return <div className="page"><h1>Event workspace</h1><p>Tasks and duties are separate. Assigning a task does not grant access.</p>{!owner && <p className="muted">Your duties are checked by the server when you use an action. Contact the Owner if access is denied or your assignment has been revoked.</p>}<div className="dashboard-grid">
    <DisplayControls key={eventId} eventId={eventId} slug={events.data?.find(e => e.id === eventId)?.slug} />
    <Panel title="Paid attendee registration">
      <p className="muted">Participant and visitor accounts must use the event registration checkout. Share the link below so they can choose their role, competitions or ticket quantity, pay, and receive a QR pass.</p>
      <label>
        Approved organization
        <select value={attendeeOrganizationId} onChange={(event) => setAttendeeOrganizationId(event.target.value)} required={!organizations.error} disabled={!!organizations.error}>
          <option value="">Select organization</option>
          {organizations.data?.filter((item) => item.status === "APPROVED").map((item) => {
            const linkedOrganization = item.organization ?? (typeof item.organizationId === "object" ? item.organizationId : undefined);
            return <option key={item.id} value={idOf(item)}>{linkedOrganization?.name ?? item.organizationName ?? idOf(item)}</option>;
          })}
        </select>
      </label>
      {organizations.error && <p className="field-error" role="alert">{errorMessage(organizations.error)} Enter an approved organization ID below if the list is unavailable.</p>}
      {organizations.error && <label>Approved organization ID<input required value={attendeeOrganizationId} onChange={(event) => setAttendeeOrganizationId(event.target.value)} /></label>}
      <div className="row-actions">
        <Link className="button" to={attendeeRegistrationPath}>Open paid registration</Link>
        {attendeeRegistrationCode && <Button type="button" className="secondary" onClick={() => void navigator.clipboard?.writeText(new URL(attendeeRegistrationPath, window.location.origin).toString())}>Copy registration link</Button>}
      </div>
    </Panel>
    {owner && <Panel title="Event team" eyebrow="Owner only" className="full-span"><p>New assignments have no duties until you grant them. Public media moderation does not verify identity photos.</p><form className="form-inline-two" onSubmit={e => { e.preventDefault(); assign.mutate(); }}><label>Assign existing active user<select required value={userId} onChange={e => setUserId(e.target.value)}><option value="">Select user</option>{users.data?.users.filter(u => u.status === "ACTIVE").map(u => <option key={u.id} value={u.id}>{u.name} · {u.email || u.phone || u.id}</option>)}</select></label><Button disabled={assign.isPending || !userId}>Assign</Button></form>{users.error && <p className="field-error">{errorMessage(users.error)}</p>}{assign.error && <p className="field-error">{errorMessage(assign.error)}</p>}<h3>Create event admin</h3><form className="form-grid" onSubmit={e => { e.preventDefault(); create.mutate(); }}><label>Name<input required value={newAdmin.name} onChange={e => setNewAdmin({ ...newAdmin, name: e.target.value })} /></label><label>Email<input type="email" value={newAdmin.email} onChange={e => setNewAdmin({ ...newAdmin, email: e.target.value })} /></label><label>Phone<input value={newAdmin.phone} onChange={e => setNewAdmin({ ...newAdmin, phone: e.target.value })} /></label><label>Password<input type="password" autoComplete="new-password" required minLength={8} value={newAdmin.password} onChange={e => setNewAdmin({ ...newAdmin, password: e.target.value })} /></label><Button disabled={create.isPending || (!newAdmin.email.trim() && !newAdmin.phone.trim())}>Create admin</Button>{create.error && <p className="field-error">{errorMessage(create.error)}</p>}</form>{admins.isLoading && <p>Loading team…</p>}{admins.error && <p className="field-error">{errorMessage(admins.error)}</p>}{admins.data?.map(admin => <TeamMember key={`${eventId}-${admin.assignmentId}`} admin={admin} eventId={eventId} />)}{admins.data?.length === 0 && <p>No event admins assigned.</p>}</Panel>}
  </div></div>;
}
