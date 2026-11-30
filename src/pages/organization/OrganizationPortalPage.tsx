import { useEffect, useMemo, useState } from "react";
import { Button, ErrorState, LoadingState, Panel } from "../../components/ui";
import { SessionShell } from "../../layouts/SessionShell";
import { useCreateAndRegisterParticipant, useCreateOrganizationUser, useEventPricingForOrganization, useOrganizationCompetitions, useOrganizationEvents, useOrganizationMembers, useOrganizationParticipants, useOrganizations } from "../../features/organizations/hooks";
import type { Event } from "../../types/api";

type UserForm = { name: string; email: string; phone: string; password: string; role: "PARTICIPANT" | "VISITOR" };
const emptyUser: UserForm = { name: "", email: "", phone: "", password: "", role: "PARTICIPANT" };
const idOf = (value: { id?: string; _id?: string } | string | undefined) => typeof value === "string" ? value : value?.id ?? value?._id ?? "";
const eventOf = (value: unknown) => typeof value === "object" && value !== null ? value as Event : undefined;
const recordOf = (value: unknown) => value && typeof value === "object" ? value as Record<string, unknown> : {};
const memberName = (value: unknown) => { const record = recordOf(value); const user = recordOf(record.userId ?? record.user); return typeof user.name === "string" ? user.name : "Member"; };
const participantName = (value: unknown) => { const record = recordOf(value); const participant = recordOf(record.participantId ?? record.participant); const user = recordOf(participant.userId ?? participant.user); return typeof user.name === "string" ? user.name : typeof participant.displayName === "string" ? participant.displayName : "Participant"; };

export default function OrganizationPortalPage() {
  const organizations = useOrganizations();
  const createVisitor = useCreateOrganizationUser();
  const createParticipant = useCreateAndRegisterParticipant();
  const [organizationId, setOrganizationId] = useState("");
  const [eventId, setEventId] = useState("");
  const [selectedCompetitions, setSelectedCompetitions] = useState<string[]>([]);
  const [user, setUser] = useState<UserForm>(emptyUser);
  const organizationEvents = useOrganizationEvents(organizationId);
  const members = useOrganizationMembers(organizationId);
  const participants = useOrganizationParticipants(organizationId);
  const competitions = useOrganizationCompetitions(organizationId, eventId);
  const pricing = useEventPricingForOrganization(eventId);

  useEffect(() => { if (!organizationId && organizations.data?.[0]) setOrganizationId(idOf(organizations.data[0])); }, [organizationId, organizations.data]);
  useEffect(() => { setEventId(""); setSelectedCompetitions([]); }, [organizationId]);
  useEffect(() => { setSelectedCompetitions([]); }, [eventId]);
  const activePricing = useMemo(() => pricing.data?.filter((item) => item.status !== "INACTIVE") ?? [], [pricing.data]);
  const participantPricingReady = activePricing.some((item) => item.chargeType === "EVENT_REGISTRATION") && activePricing.some((item) => item.chargeType === "COMPETITION_ENTRY");
  const toggleCompetition = (id: string) => setSelectedCompetitions((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const payload = { organizationId, ...user, email: user.email || undefined, phone: user.phone || undefined };
    if (user.role === "VISITOR") createVisitor.mutate(payload);
    else createParticipant.mutate({ organizationId, user: payload, eventId, competitionIds: selectedCompetitions });
  };

  if (organizations.isLoading) return <SessionShell><LoadingState /></SessionShell>;
  if (organizations.error) return <SessionShell><ErrorState message={(organizations.error as { message?: string }).message} /></SessionShell>;

  return <SessionShell><div className="portal-page">
    <header className="portal-header"><p className="eyebrow">Organization portal</p><h1>Register athletes & visitors</h1><p>Participant registration is completed as one protected workflow: organization membership, an approved event, pricing, and one or more competition entries. Pricing is displayed from the server and never submitted by this form.</p></header>
    <div className="portal-grid">
      <Panel title="Create account & registration" eyebrow="Organization roster">
        <form className="form-grid" onSubmit={submit}>
          <label>Organization<select value={organizationId} onChange={(event) => setOrganizationId(event.target.value)} required><option value="">Select organization</option>{organizations.data?.map((organization) => <option key={idOf(organization)} value={idOf(organization)}>{organization.name}</option>)}</select></label>
          <label>Account type<select value={user.role} onChange={(event) => setUser((current) => ({ ...current, role: event.target.value as UserForm["role"] }))}><option value="PARTICIPANT">Participant</option><option value="VISITOR">Visitor</option></select></label>
          <label>Full name<input value={user.name} onChange={(event) => setUser((current) => ({ ...current, name: event.target.value }))} required /></label>
          <label>Email<input type="email" value={user.email} onChange={(event) => setUser((current) => ({ ...current, email: event.target.value }))} /></label>
          <label>Phone<input value={user.phone} onChange={(event) => setUser((current) => ({ ...current, phone: event.target.value }))} /></label>
          <label>Temporary password<input type="password" minLength={8} value={user.password} onChange={(event) => setUser((current) => ({ ...current, password: event.target.value }))} required /></label>
          {user.role === "PARTICIPANT" && <>
            <label>Approved event<select value={eventId} onChange={(event) => setEventId(event.target.value)} required disabled={organizationEvents.isLoading}><option value="">Select event</option>{organizationEvents.data?.filter((association) => association.status === "APPROVED").map((association) => { const event = eventOf(association.eventId); return <option key={idOf(association)} value={idOf(association.eventId)}>{event?.name ?? idOf(association.eventId)}</option>; })}</select></label>
            <fieldset className="competition-select">
              <legend>Competitions</legend>
              {!eventId && <p className="muted">Select an approved event above to choose competitions.</p>}
              {competitions.isLoading && <p className="muted">Loading competitions...</p>}
              {competitions.data?.map((competition) => {
                const id = idOf(competition);
                return (
                  <label className="competition-option" key={id}>
                    <input type="checkbox" checked={selectedCompetitions.includes(id)} onChange={() => toggleCompetition(id)} />
                    <span>{competition.name}</span>
                    <small>{competition.type}</small>
                  </label>
                );
              })}
              {eventId && !competitions.isLoading && !competitions.data?.length && <p className="muted">No available competitions for this event.</p>}
            </fieldset>
            <div className="price-preview"><b>Server pricing</b>{activePricing.length ? activePricing.map((item) => <span key={idOf(item)}>{item.chargeType.replace(/_/g, " ")}: {new Intl.NumberFormat("en-IN", { style: "currency", currency: item.currency }).format(item.amount)}</span>) : <span>Owner pricing has not been configured yet.</span>}</div>
            {eventId && !pricing.isLoading && !participantPricingReady && <p className="field-error" role="alert">Participant registration is unavailable until the owner configures both event registration and additional competition prices.</p>}
          </>}
          {(createVisitor.error || createParticipant.error) && <p className="field-error" role="alert">{((createVisitor.error ?? createParticipant.error) as { message?: string }).message ?? "Unable to complete this request."}</p>}
          {(createVisitor.isSuccess || createParticipant.isSuccess) && <p className="success-message" role="status">{user.role === "PARTICIPANT" ? "Participant created and registered for the selected competitions." : "Visitor account created and added to the organization."}</p>}
          <Button disabled={createVisitor.isPending || createParticipant.isPending || !organizations.data?.length || (user.role === "PARTICIPANT" && (!eventId || selectedCompetitions.length === 0 || !participantPricingReady))}>{createVisitor.isPending || createParticipant.isPending ? "Saving..." : user.role === "PARTICIPANT" ? "Create & register participant" : "Create visitor"}</Button>
        </form>
      </Panel>
      <Panel title="Organization access" eyebrow="Scope"><div className="event-list">{organizations.data?.length ? organizations.data.map((organization) => <article className="event-row" key={idOf(organization)}><div><h3>{organization.name}</h3><p>{organization.type} - You manage this organization</p></div></article>) : <p className="muted">No active organization memberships were returned for this account.</p>}</div></Panel>
      <Panel title="Registered participants" eyebrow="Organization roster"><div className="event-list">{participants.isLoading && <p className="muted">Loading participants...</p>}{participants.data?.length ? participants.data.map((registration, index) => <article className="event-row" key={String(recordOf(registration).id ?? recordOf(registration)._id ?? index)}><div><h3>{participantName(registration)}</h3><p>Registered for an organization event</p></div></article>) : <p className="muted">No participants have been registered yet.</p>}</div></Panel>
      <Panel title="Visitors & members" eyebrow="Organization roster"><div className="event-list">{members.isLoading && <p className="muted">Loading members...</p>}{members.data?.length ? members.data.map((member, index) => <article className="event-row" key={String(recordOf(member).id ?? recordOf(member)._id ?? index)}><div><h3>{memberName(member)}</h3><p>{String(recordOf(member).status ?? "ACTIVE")}</p></div></article>) : <p className="muted">No visitors or members have been added yet.</p>}</div></Panel>
    </div>
  </div></SessionShell>;
}
