import { useState } from "react";
import { Button, Panel, StatusBadge } from "../../components/ui";
import { useConfigureOrganizationCommission, useEventOrganizations } from "../../features/events/hooks";
import { useOrganizations } from "../../features/organizations/hooks";
import type { Event, EventOrganization, Organization } from "../../types/api";
import { idOf, organizationName } from "../../utils/format";

function AssociationRow({
  eventId,
  association,
  organizations,
  isOrganizationsLoading,
}: {
  eventId: string;
  association: EventOrganization;
  organizations?: Organization[];
  isOrganizationsLoading?: boolean;
}) {
  const save = useConfigureOrganizationCommission();
  const [participant, setParticipant] = useState(association.commissionParticipantAmount ?? 0);
  const [visitor, setVisitor] = useState(association.commissionVisitorAmount ?? 0);
  const label = organizationName(
    association,
    organizations,
    isOrganizationsLoading ? "Loading…" : "Unknown",
  );
  return (
    <form
      className="association-row"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate({
          eventId,
          eventOrganizationId: idOf(association),
          payload: { commissionParticipantAmount: participant, commissionVisitorAmount: visitor, status: "APPROVED" },
        });
      }}
    >
      <div>
        <b>{label}</b>
        <small>Set fixed amounts, then approve to enable registration.</small>
      </div>
      <label>
        Participant amount
        <input type="number" min="0" value={participant} onChange={(event) => setParticipant(Number(event.target.value))} />
      </label>
      <label>
        Visitor amount
        <input type="number" min="0" value={visitor} onChange={(event) => setVisitor(Number(event.target.value))} />
      </label>
      <div className="association-actions">
        <StatusBadge tone={association.status === "APPROVED" ? "success" : "warning"}>{association.status}</StatusBadge>
        <Button disabled={save.isPending}>{save.isPending ? "Saving…" : "Save & approve"}</Button>
      </div>
      {save.error && (
        <p className="field-error" role="alert">
          {(save.error as { message?: string }).message ?? "Unable to configure this organization."}
        </p>
      )}
    </form>
  );
}

export function OrganizationApprovalSettings({ events }: { events: Event[] }) {
  const [eventId, setEventId] = useState("");
  const associations = useEventOrganizations(eventId);
  const organizations = useOrganizations();
  return (
    <Panel title="Organization approval & commissions" eyebrow="Owner financial control" className="organization-approval">
      <p className="muted">
        New gym associations begin pending. Set fixed amounts for participant and visitor commissions, then approve the association to enable registrations.
      </p>
      <label>
        Event
        <select value={eventId} onChange={(event) => setEventId(event.target.value)}>
          <option value="">Select event</option>
          {events.map((event) => (
            <option key={idOf(event)} value={idOf(event)}>
              {event.name}
            </option>
          ))}
        </select>
      </label>
      <div className="association-list">
        {associations.isLoading && <p className="muted">Loading organizations…</p>}
        {associations.data?.map((association) => (
          <AssociationRow
            key={idOf(association)}
            eventId={eventId}
            association={association}
            organizations={organizations.data}
            isOrganizationsLoading={organizations.isLoading}
          />
        ))}
        {eventId && !associations.isLoading && !associations.data?.length && (
          <p className="muted">No organizations are linked to this event.</p>
        )}
      </div>
    </Panel>
  );
}
