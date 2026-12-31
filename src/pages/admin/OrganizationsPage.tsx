import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Building2, Link2, Users } from "lucide-react";
import { Button, ErrorState, LoadingState, Panel, StatusBadge } from "../../components/ui";
import { useUiStore } from "../../app/store/uiStore";
import { useAuth } from "../../features/auth/AuthProvider";
import { sanitizeUsername } from "../../utils/username";
import { isOwner } from "../../features/auth/permissions";
import {
  useEventOrganizations,
  useEvents,
  useLinkEventOrganization,
} from "../../features/events/hooks";
import {
  useAddOrganizationMember,
  useCreateOrganizationWithAdmin,
  useOrganizationAnalytics,
  useOrganizationCommissions,
  useOrganizationMembers,
  useOrganizations,
  useUpdateOrganization,
  useUpdateOrganizationMember,
} from "../../features/organizations/hooks";
import type { Organization } from "../../types/api";
import { organizationsApi } from "../../services/api/organizations";
import { displayName, errorMessage, formatCurrency, idOf, organizationName } from "../../utils/format";

const blank = {
  eventId: "",
  name: "",
  slug: "",
  type: "GYM" as const,
  contactEmail: "",
  contactPhone: "",
  adminName: "",
  adminUsername: "",
  adminEmail: "",
  adminPhone: "",
  adminPassword: "",
};

export default function OrganizationsPage() {
  const { session } = useAuth();
  const owner = isOwner(session ?? undefined);
  const { activeEventId, setActiveEventId } = useUiStore();

  const events = useEvents();
  const organizations = useOrganizations();
  const create = useCreateOrganizationWithAdmin();
  const linkOrg = useLinkEventOrganization();
  const updateOrg = useUpdateOrganization();
  const addMember = useAddOrganizationMember();
  const updateMember = useUpdateOrganizationMember();

  const [form, setForm] = useState(blank);
  const [linkOrgId, setLinkOrgId] = useState("");
  const [selectedOrgId, setSelectedOrgId] = useState("");
  const [editOrgForm, setEditOrgForm] = useState<Partial<Organization>>({});
  const [newMemberUserId, setNewMemberUserId] = useState("");

  const eventId = useMemo(
    () =>
      events.data?.find((e) => idOf(e) === activeEventId)
        ? activeEventId
        : idOf(events.data?.[0]),
    [activeEventId, events.data],
  );

  useEffect(() => {
    if (eventId && activeEventId !== eventId) setActiveEventId(eventId);
    if (eventId && !form.eventId) setForm((c) => ({ ...c, eventId }));
  }, [activeEventId, eventId, form.eventId, setActiveEventId]);

  const eventOrgs = useEventOrganizations(eventId);
  const activeOrgId = useMemo(
    () =>
      organizations.data?.find((o) => idOf(o) === selectedOrgId)
        ? selectedOrgId
        : idOf(organizations.data?.[0]),
    [organizations.data, selectedOrgId],
  );
  const selectedOrg = useMemo(
    () => (organizations.data ?? []).find((o) => idOf(o) === activeOrgId),
    [activeOrgId, organizations.data],
  );

  useEffect(() => {
    if (selectedOrg) {
      setEditOrgForm({
        name: selectedOrg.name,
        slug: selectedOrg.slug,
        type: selectedOrg.type,
        contactEmail: selectedOrg.contactEmail ?? "",
        contactPhone: selectedOrg.contactPhone ?? "",
        status: selectedOrg.status ?? "ACTIVE",
      });
    }
  }, [selectedOrg]);

  const members = useOrganizationMembers(owner ? activeOrgId : undefined);
  const orgAnalytics = useOrganizationAnalytics(owner ? activeOrgId : undefined);
  const orgCommissions = useOrganizationCommissions(owner ? activeOrgId : undefined);
  const directorySummary = useQuery({
    queryKey: ["organizations", "directory-summary"],
    queryFn: ({ signal }) => organizationsApi.directorySummary(signal),
  });
  const directoryDetailsById = useMemo(
    () => new Map((directorySummary.data ?? []).map((item) => [item.organizationId, item])),
    [directorySummary.data],
  );

  if (events.isLoading || organizations.isLoading) return <LoadingState />;
  if (events.error || organizations.error) {
    return <ErrorState message={errorMessage(events.error ?? organizations.error)} />;
  }

  const set = <K extends keyof typeof blank>(key: K, value: (typeof blank)[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  return (
    <div className="page owner-workspace">
      <header className="workspace-header">
        <p className="eyebrow">Gym onboarding &amp; management</p>
        <h1>Organizations &amp; gyms</h1>
        <p>
          Register a gym for an event and designate its Org Admin, link existing organizations to events, and inspect accessible gyms.
        </p>
      </header>

      <Panel title="Register organization & Org Admin" eyebrow="Owner and scoped Event Admin">
        <p className="muted">
          The selected event receives a pending gym association. The Owner configures fixed participant and visitor commission amounts, then approves it before registrations open.
        </p>
        <form
          className="form-grid"
          onSubmit={(event) => {
            event.preventDefault();
            create.mutate(
              {
                organization: {
                  eventId: form.eventId,
                  name: form.name,
                  slug: form.slug,
                  type: form.type,
                  contactEmail: form.contactEmail || undefined,
                  contactPhone: form.contactPhone || undefined,
                },
                admin: {
                  name: form.adminName,
                  username: form.adminUsername || undefined,
                  email: form.adminEmail || undefined,
                  phone: form.adminPhone || undefined,
                  password: form.adminPassword,
                },
              },
              { onSuccess: () => setForm({ ...blank, eventId: form.eventId }) },
            );
          }}
        >
          <label>
            Event
            <select
              value={form.eventId}
              onChange={(event) => set("eventId", event.target.value)}
              required
            >
              <option value="">Select event</option>
              {events.data?.map((event) => (
                <option key={idOf(event)} value={idOf(event)}>
                  {event.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Organization name
            <input
              value={form.name}
              onChange={(event) => set("name", event.target.value)}
              required
            />
          </label>
          <label>
            Public name
            <input
              value={form.slug}
              onChange={(event) =>
                set("slug", event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))
              }
              required
            />
          </label>
          <label>
            Type
            <select
              value={form.type}
              onChange={(event) => set("type", event.target.value as typeof form.type)}
            >
              <option value="GYM">Gym</option>
              <option value="CLUB">Club</option>
              <option value="ACADEMY">Academy</option>
              <option value="TEAM">Team</option>
              <option value="COMMUNITY">Community</option>
              <option value="OTHER">Other</option>
            </select>
          </label>
          <label>
            Organization email
            <input
              type="email"
              value={form.contactEmail}
              onChange={(event) => set("contactEmail", event.target.value)}
            />
          </label>
          <label>
            Organization phone
            <input
              value={form.contactPhone}
              onChange={(event) => set("contactPhone", event.target.value)}
            />
          </label>
          <p className="eyebrow form-section-title">Designated organization administrator</p>
          <label>
            Name
            <input
              value={form.adminName}
              onChange={(event) => set("adminName", event.target.value)}
              required
            />
          </label>
          <label>
            Username
            <input value={form.adminUsername} onChange={(event) => set("adminUsername", sanitizeUsername(event.target.value))} placeholder="gym_admin_01" required />
          </label>
          <label>
            Email
            <input
              type="email"
              value={form.adminEmail}
              onChange={(event) => set("adminEmail", event.target.value)}
            />
          </label>
          <label>
            Phone
            <input
              value={form.adminPhone}
              onChange={(event) => set("adminPhone", event.target.value)}
            />
          </label>
          <label>
            Temporary password
            <input
              type="password"
              minLength={8}
              value={form.adminPassword}
              onChange={(event) => set("adminPassword", event.target.value)}
              required
            />
          </label>
          {create.error && (
            <p className="field-error" role="alert">
              {errorMessage(create.error, "Unable to register this organization.")}
            </p>
          )}
          {create.isSuccess && (
            <p className="success-message" role="status">
              Organization registered and Org Admin assigned.
            </p>
          )}
          <Button disabled={create.isPending}>
            <Building2 size={15} aria-hidden="true" />{" "}
            {create.isPending ? "Registering…" : "Register organization"}
          </Button>
        </form>
      </Panel>

      <Panel title="Accessible organizations" eyebrow="Directory & event linking" className="event-directory">
        <div className="table-scroll">
          <table className="roster-table organization-table">
            <thead><tr><th>Gym</th><th>Owner</th><th>Contact</th><th>Participants</th><th>Visitors</th><th>Status</th><th /></tr></thead>
            <tbody>
          {organizations.data?.length ? (
            organizations.data.map((organization) => {
              const oId = idOf(organization);
              const active = activeOrgId === oId;
              const directoryDetails = directoryDetailsById.get(oId);
              return (
                <tr key={oId}><td><strong>{organization.name}</strong><small className="muted">{organization.type}</small></td><td>{directoryDetails?.owner?.name ?? organization.ownerName ?? organization.owner?.name ?? "—"}</td><td>{organization.contactPhone || organization.contactEmail || "—"}</td><td>{directoryDetails?.participantCount ?? organization.participantCount ?? organization._count?.participants ?? "—"}</td><td>{directoryDetails?.visitorCount ?? organization.visitorCount ?? organization._count?.visitors ?? "—"}</td><td>
                    <StatusBadge tone={organization.status === "SUSPENDED" ? "warning" : "success"}>
                      {organization.status ?? "ACTIVE"}
                    </StatusBadge>
                    </td><td>{owner && (
                      <Button
                        type="button"
                        className={active ? "" : "secondary"}
                        onClick={() => setSelectedOrgId(oId)}
                      >
                        {active ? "Inspecting" : "Inspect"}
                      </Button>
                    )}</td></tr>
              );
            })
          ) : (
            <tr><td colSpan={7} className="muted">No organizations are accessible for this account.</td></tr>
          )}
            </tbody></table>
        </div>

        <p className="eyebrow form-section-title">Link existing organization to active event</p>
        <form
          className="form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            if (!eventId || !linkOrgId) return;
            linkOrg.mutate({ eventId, payload: { organizationId: linkOrgId } });
          }}
        >
          <label>
            Event
            <select value={eventId} onChange={(e) => setActiveEventId(e.target.value || undefined)}>
              {events.data?.map((ev) => (
                <option key={idOf(ev)} value={idOf(ev)}>
                  {ev.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Organization
            <select value={linkOrgId} onChange={(e) => setLinkOrgId(e.target.value)} required>
              <option value="">Select organization</option>
              {organizations.data?.map((org) => (
                <option key={idOf(org)} value={idOf(org)}>
                  {org.name}
                </option>
              ))}
            </select>
          </label>
          {linkOrg.error && (
            <p className="field-error" role="alert">
              {errorMessage(linkOrg.error)}
            </p>
          )}
          {linkOrg.isSuccess && (
            <p className="success-message" role="status">
              Organization linked to event as PENDING.
            </p>
          )}
          <Button type="submit" className="secondary" disabled={!eventId || !linkOrgId || linkOrg.isPending}>
            <Link2 size={15} aria-hidden="true" /> Link to event
          </Button>
        </form>

        <div className="event-list">
          {eventOrgs.data?.map((eo) => (
            <article className="event-row" key={idOf(eo)}>
              <div>
                <h3>{organizationName(eo, organizations.data)}</h3>
                <p>
                  Participant comm: {formatCurrency(eo.commissionParticipantAmount ?? 0)} · Visitor comm:{" "}
                  {formatCurrency(eo.commissionVisitorAmount ?? 0)}
                </p>
              </div>
              <StatusBadge
                tone={
                  eo.status === "APPROVED"
                    ? "success"
                    : eo.status === "SUSPENDED"
                      ? "live"
                      : "warning"
                }
              >
                {eo.status}
              </StatusBadge>
            </article>
          ))}
        </div>
      </Panel>

      {owner && selectedOrg && (
        <Panel title={`Manage ${selectedOrg.name}`} eyebrow="Owner organization details & members" className="full-span">
          {orgAnalytics.data && (
            <div className="quick-stat">
              <span>
                PARTICIPANTS: {orgAnalytics.data.participants} · ENTRIES: {orgAnalytics.data.competitionEntries}
              </span>
              <strong>
                {formatCurrency(orgAnalytics.data.commission)} (Settled{" "}
                {formatCurrency(orgAnalytics.data.settledCommission)})
              </strong>
            </div>
          )}

          <div className="competition-grid">
            <form
              className="form-grid"
              onSubmit={(e) => {
                e.preventDefault();
                updateOrg.mutate({
                  organizationId: activeOrgId,
                  payload: {
                    name: editOrgForm.name,
                    slug: editOrgForm.slug,
                    type: editOrgForm.type,
                    contactEmail: editOrgForm.contactEmail || undefined,
                    contactPhone: editOrgForm.contactPhone || undefined,
                    status: editOrgForm.status,
                  },
                });
              }}
            >
              <label>
                Name
                <input
                  value={editOrgForm.name ?? ""}
                  onChange={(e) => setEditOrgForm((c) => ({ ...c, name: e.target.value }))}
                  required
                />
              </label>
              <label>
                Public name
                <input
                  value={editOrgForm.slug ?? ""}
                  onChange={(e) =>
                    setEditOrgForm((c) => ({
                      ...c,
                      slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"),
                    }))
                  }
                  required
                />
              </label>
              <label>
                Status
                <select
                  value={editOrgForm.status ?? "ACTIVE"}
                  onChange={(e) =>
                    setEditOrgForm((c) => ({
                      ...c,
                      status: e.target.value as Organization["status"],
                    }))
                  }
                >
                  <option value="ACTIVE">Active</option>
                  <option value="SUSPENDED">Suspended</option>
                </select>
              </label>
              <label>
                Contact email
                <input
                  type="email"
                  value={editOrgForm.contactEmail ?? ""}
                  onChange={(e) => setEditOrgForm((c) => ({ ...c, contactEmail: e.target.value }))}
                />
              </label>
              <label>
                Contact phone
                <input
                  value={editOrgForm.contactPhone ?? ""}
                  onChange={(e) => setEditOrgForm((c) => ({ ...c, contactPhone: e.target.value }))}
                />
              </label>
              {updateOrg.error && (
                <p className="field-error" role="alert">
                  {errorMessage(updateOrg.error)}
                </p>
              )}
              {updateOrg.isSuccess && (
                <p className="success-message" role="status">
                  Organization updated.
                </p>
              )}
              <Button disabled={updateOrg.isPending}>
                {updateOrg.isPending ? "Saving…" : "Save organization"}
              </Button>
            </form>

            <div>
              <form
                className="form-grid"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newMemberUserId.trim()) return;
                  addMember.mutate(
                    { organizationId: activeOrgId, userId: newMemberUserId.trim() },
                    { onSuccess: () => setNewMemberUserId("") },
                  );
                }}
              >
                <label>
                  Add existing user ID as member
                  <input
                    value={newMemberUserId}
                    onChange={(e) => setNewMemberUserId(e.target.value)}
                    placeholder="Paste userId"
                    required
                  />
                </label>
                {addMember.error && (
                  <p className="field-error" role="alert">
                    {errorMessage(addMember.error)}
                  </p>
                )}
                <Button type="submit" className="secondary" disabled={addMember.isPending}>
                  <Users size={15} aria-hidden="true" /> Add member
                </Button>
              </form>

              <div className="event-list">
                {members.data?.map((member) => {
                  const mId = idOf(member);
                  return (
                    <article className="event-row" key={mId}>
                      <div>
                        <h3>{displayName(member.userId ?? member.user, "Member")}</h3>
                        <p>{member.status ?? "ACTIVE"}</p>
                      </div>
                      <Button
                        type="button"
                        className="secondary"
                        onClick={() =>
                          updateMember.mutate({
                            organizationId: activeOrgId,
                            memberId: mId,
                            status: member.status === "SUSPENDED" ? "ACTIVE" : "SUSPENDED",
                          })
                        }
                      >
                        {member.status === "SUSPENDED" ? "Activate" : "Suspend"}
                      </Button>
                    </article>
                  );
                })}
                {orgCommissions.data?.length ? (
                  <p className="muted">
                    {orgCommissions.data.length} commission ledger entries recorded for this organization.
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        </Panel>
      )}
    </div>
  );
}
