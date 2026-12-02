import { useEffect, useMemo, useState } from "react";
import { PlusCircle, ShieldAlert, Trash2, UserCheck, UserPlus } from "lucide-react";
import { Button, ErrorState, LoadingState, Panel, StatusBadge } from "../../components/ui";
import { useUiStore } from "../../app/store/uiStore";
import { useAuth } from "../../features/auth/AuthProvider";
import { canPerformLateRegistration, isOwner } from "../../features/auth/permissions";
import {
  useAddRegistrationCompetition,
  useAdminOverrideRegistration,
  useCategories,
  useCompetitions,
  useCreateParticipant,
  useEventOrganizations,
  useEvents,
  useParticipantCompetitions,
  useParticipantEvents,
  useParticipantProfile,
  useParticipantResults,
  useRegistrationCompetitions,
  useRegistrations,
  useRemoveRegistrationCompetition,
  useUpdateParticipant,
  useUpdateRegistration,
} from "../../features/events/hooks";
import { useOrganizations } from "../../features/organizations/hooks";
import type { ParticipantInput } from "../../types/api";
import {
  displayName,
  errorMessage,
  formatCurrency,
  idOf,
  organizationName,
  participantLabel,
} from "../../utils/format";

export default function ParticipantsPage() {
  const { session } = useAuth();
  const owner = isOwner(session ?? undefined);
  const { activeEventId, setActiveEventId } = useUiStore();
  const events = useEvents();

  const eventId = useMemo(
    () =>
      events.data?.find((e) => idOf(e) === activeEventId)
        ? (activeEventId ?? "")
        : idOf(events.data?.[0]),
    [activeEventId, events.data],
  );

  useEffect(() => {
    if (eventId && activeEventId !== eventId) setActiveEventId(eventId);
  }, [activeEventId, eventId, setActiveEventId]);

  const canOverride = canPerformLateRegistration(session ?? undefined, eventId);
  const registrations = useRegistrations(eventId);
  const competitions = useCompetitions(eventId);
  const categories = useCategories(eventId);
  const eventOrgs = useEventOrganizations(eventId);
  const organizations = useOrganizations();

  const [query, setQuery] = useState("");
  const [selectedRegId, setSelectedRegId] = useState("");
  const [regStatus, setRegStatus] = useState("");
  const [regOrgId, setRegOrgId] = useState("");
  const [addCompId, setAddCompId] = useState("");
  const [addCatId, setAddCatId] = useState("");

  const [overrideForm, setOverrideForm] = useState({
    participantId: "",
    eventOrganizationId: "",
    overrideReason: "",
  });

  const [lookupParticipantId, setLookupParticipantId] = useState("");
  const [createPartForm, setCreatePartForm] = useState<ParticipantInput>({
    userId: "",
    displayName: "",
    dateOfBirth: "",
    gender: "UNDISCLOSED",
    emergencyContact: "",
  });
  const [editPartForm, setEditPartForm] = useState<ParticipantInput>({
    displayName: "",
    dateOfBirth: "",
    gender: "UNDISCLOSED",
    emergencyContact: "",
  });

  const regComps = useRegistrationCompetitions(eventId, selectedRegId);
  const updateRegistration = useUpdateRegistration();
  const adminOverride = useAdminOverrideRegistration();
  const addRegComp = useAddRegistrationCompetition();
  const removeRegComp = useRemoveRegistrationCompetition();
  const createParticipant = useCreateParticipant();
  const updateParticipant = useUpdateParticipant();

  const partProfile = useParticipantProfile(owner ? lookupParticipantId : undefined);
  const partEvents = useParticipantEvents(owner ? lookupParticipantId : undefined);
  const partComps = useParticipantCompetitions(owner ? lookupParticipantId : undefined);
  const partResults = useParticipantResults(owner ? lookupParticipantId : undefined);

  useEffect(() => {
    if (partProfile.data) {
      setEditPartForm({
        displayName: partProfile.data.displayName ?? "",
        dateOfBirth: partProfile.data.dateOfBirth ? partProfile.data.dateOfBirth.slice(0, 10) : "",
        gender: partProfile.data.gender ?? "UNDISCLOSED",
        emergencyContact:
          typeof partProfile.data.emergencyContact === "string"
            ? partProfile.data.emergencyContact
            : "",
      });
    }
  }, [partProfile.data]);

  const resolveRegOrgName = useMemo(() => {
    const orgs = organizations.data;
    const eos = eventOrgs.data;
    return (eventOrganization: unknown, fallback: string) => {
      const eo =
        typeof eventOrganization === "string"
          ? eos?.find((item) => idOf(item) === eventOrganization)
          : eventOrganization;
      return organizationName(eo, orgs, fallback);
    };
  }, [eventOrgs.data, organizations.data]);

  const filteredRegistrations = useMemo(() => {
    const list = registrations.data ?? [];
    const term = query.trim().toLowerCase();
    if (!term) return list;
    return list.filter((reg) => {
      const name = participantLabel(reg).toLowerCase();
      const org = resolveRegOrgName(reg.eventOrganizationId, "").toLowerCase();
      return name.includes(term) || org.includes(term) || idOf(reg).toLowerCase().includes(term);
    });
  }, [query, registrations.data, resolveRegOrgName]);

  const selectedRegistration = useMemo(
    () => (registrations.data ?? []).find((r) => idOf(r) === selectedRegId),
    [registrations.data, selectedRegId],
  );

  const filteredCategories = useMemo(
    () => (categories.data ?? []).filter((cat) => !addCompId || idOf(cat.competitionId) === addCompId),
    [addCompId, categories.data],
  );

  if (events.isLoading) return <LoadingState />;
  if (events.error) return <ErrorState message={errorMessage(events.error)} />;

  return (
    <div className="page owner-workspace">
      <header className="workspace-header">
        <p className="eyebrow">Athletes &amp; enrollment</p>
        <h1>Participants &amp; rosters</h1>
        <p>
          Inspect event registrations, add or remove competition entries, execute admin registration overrides, and manage participant profiles.
        </p>
      </header>

      <Panel title="Active event scope" eyebrow="Context" className="full-span">
        <div className="form-grid">
          <label>
            Event
            <select
              value={eventId}
              onChange={(e) => {
                setActiveEventId(e.target.value || undefined);
                setSelectedRegId("");
              }}
            >
              {!events.data?.length && <option value="">No events available</option>}
              {events.data?.map((ev) => (
                <option key={idOf(ev)} value={idOf(ev)}>
                  {ev.name} ({ev.status})
                </option>
              ))}
            </select>
          </label>
          <label>
            Filter registrations by athlete, gym, or ID
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search roster…"
            />
          </label>
        </div>
      </Panel>

      <Panel title="Event registrations" eyebrow="Roster">
        <div className="event-list">
          {registrations.isLoading && <p className="muted">Loading registrations…</p>}
          {filteredRegistrations.length ? (
            filteredRegistrations.map((reg) => {
              const rId = idOf(reg);
              const orgName = resolveRegOrgName(reg.eventOrganizationId, "Organization");
              const pId = idOf(reg.participantId ?? reg.participant);
              const active = selectedRegId === rId;
              return (
                <article className="event-row" key={rId}>
                  <div>
                    <h3>{participantLabel(reg)}</h3>
                    <p>
                      {orgName} · Reg #{rId.slice(-6)}
                      {pId ? ` · Participant ${pId.slice(-6)}` : ""}
                    </p>
                  </div>
                  <div className="row-actions">
                    <StatusBadge tone={reg.status === "CONFIRMED" ? "success" : "neutral"}>
                      {reg.status ?? "PENDING"}
                    </StatusBadge>
                    <Button
                      type="button"
                      className={active ? "" : "secondary"}
                      onClick={() => {
                        setSelectedRegId(rId);
                        setRegStatus(reg.status ?? "PENDING");
                        setRegOrgId(idOf(reg.eventOrganizationId));
                        if (pId) setLookupParticipantId(pId);
                      }}
                    >
                      {active ? "Selected" : "Manage"}
                    </Button>
                  </div>
                </article>
              );
            })
          ) : (
            <p className="muted">No registrations match this event/filter.</p>
          )}
        </div>
      </Panel>

      <Panel title="Registration & competition entries" eyebrow="Selected registration">
        {!selectedRegistration ? (
          <p className="muted">Select a registration from the roster to edit its status or manage competition entries.</p>
        ) : (
          <>
            <form
              className="form-grid"
              onSubmit={(e) => {
                e.preventDefault();
                updateRegistration.mutate({
                  eventId,
                  registrationId: selectedRegId,
                  payload: {
                    status: regStatus || undefined,
                    eventOrganizationId: regOrgId || undefined,
                  },
                });
              }}
            >
              <label>
                Status
                <select value={regStatus} onChange={(e) => setRegStatus(e.target.value)}>
                  <option value="PENDING">PENDING</option>
                  <option value="CONFIRMED">CONFIRMED</option>
                  <option value="CANCELLED">CANCELLED</option>
                </select>
              </label>
              <label>
                Event organization
                <select value={regOrgId} onChange={(e) => setRegOrgId(e.target.value)}>
                  <option value="">Keep current</option>
                  {eventOrgs.data?.map((eo) => (
                    <option key={idOf(eo)} value={idOf(eo)}>
                      {organizationName(eo, organizations.data)} ({eo.status})
                    </option>
                  ))}
                </select>
              </label>
              {updateRegistration.error && (
                <p className="field-error" role="alert">
                  {errorMessage(updateRegistration.error)}
                </p>
              )}
              {updateRegistration.isSuccess && (
                <p className="success-message" role="status">
                  Registration updated.
                </p>
              )}
              <Button disabled={updateRegistration.isPending}>
                {updateRegistration.isPending ? "Saving…" : "Update registration"}
              </Button>
            </form>

            <p className="eyebrow form-section-title">Competition entries</p>
            <form
              className="form-grid"
              onSubmit={(e) => {
                e.preventDefault();
                if (!addCompId) return;
                addRegComp.mutate({
                  eventId,
                  registrationId: selectedRegId,
                  payload: {
                    competitionId: addCompId,
                    categoryId: addCatId || undefined,
                  },
                });
              }}
            >
              <label>
                Add competition
                <select
                  value={addCompId}
                  onChange={(e) => {
                    setAddCompId(e.target.value);
                    setAddCatId("");
                  }}
                  required
                >
                  <option value="">Select competition</option>
                  {competitions.data?.map((comp) => (
                    <option key={idOf(comp)} value={idOf(comp)}>
                      {comp.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Category (optional)
                <select
                  value={addCatId}
                  onChange={(e) => setAddCatId(e.target.value)}
                  disabled={!filteredCategories.length}
                >
                  <option value="">None / Default</option>
                  {filteredCategories.map((cat) => (
                    <option key={idOf(cat)} value={idOf(cat)}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </label>
              {addRegComp.error && (
                <p className="field-error" role="alert">
                  {errorMessage(addRegComp.error)}
                </p>
              )}
              <Button type="submit" className="secondary" disabled={!addCompId || addRegComp.isPending}>
                <PlusCircle size={15} aria-hidden="true" /> Add competition entry
              </Button>
            </form>

            <div className="event-list">
              {regComps.isLoading && <p className="muted">Loading entries…</p>}
              {regComps.data?.length ? (
                regComps.data.map((entry) => {
                  const rcId = idOf(entry);
                  return (
                    <article className="event-row" key={rcId}>
                      <div>
                        <h3>{displayName(entry.competitionId, "Competition")}</h3>
                        <p>
                          Entry ID: {rcId} ·{" "}
                          {entry.entryFee !== undefined
                            ? formatCurrency(entry.entryFee, entry.currency ?? "INR")
                            : "Server priced"}
                        </p>
                      </div>
                      <div className="row-actions">
                        <StatusBadge tone={entry.status === "CONFIRMED" ? "success" : "neutral"}>
                          {entry.status ?? "PENDING"}
                        </StatusBadge>
                        {entry.status !== "CONFIRMED" && (
                          <Button
                            type="button"
                            className="secondary"
                            disabled={removeRegComp.isPending}
                            onClick={() =>
                              removeRegComp.mutate({
                                eventId,
                                registrationId: selectedRegId,
                                registrationCompetitionId: rcId,
                              })
                            }
                          >
                            <Trash2 size={14} aria-hidden="true" /> Remove
                          </Button>
                        )}
                      </div>
                    </article>
                  );
                })
              ) : (
                <p className="muted">No competition entries linked to this registration.</p>
              )}
            </div>
          </>
        )}
      </Panel>

      <Panel title="Late registration admin override" eyebrow="Explicit Event Admin endpoint">
        {!canOverride && (
          <p className="muted">
            <ShieldAlert size={15} style={{ verticalAlign: "text-bottom", marginRight: 6 }} aria-hidden="true" />
            Per API contract, <code>/registrations/admin-override</code> requires an explicit event-scoped <code>EVENT_ADMIN</code> assignment.
          </p>
        )}
        <form
          className="form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            if (!eventId) return;
            adminOverride.mutate(
              { eventId, payload: overrideForm },
              {
                onSuccess: () =>
                  setOverrideForm({ participantId: "", eventOrganizationId: "", overrideReason: "" }),
              },
            );
          }}
        >
          <label>
            Participant ID
            <input
              value={overrideForm.participantId}
              onChange={(e) => setOverrideForm((c) => ({ ...c, participantId: e.target.value }))}
              placeholder="Paste participantId"
              required
            />
          </label>
          <label>
            Approved event organization
            <select
              value={overrideForm.eventOrganizationId}
              onChange={(e) =>
                setOverrideForm((c) => ({ ...c, eventOrganizationId: e.target.value }))
              }
              required
            >
              <option value="">Select event organization</option>
              {eventOrgs.data?.map((eo) => (
                <option key={idOf(eo)} value={idOf(eo)}>
                  {organizationName(eo, organizations.data)} ({eo.status})
                </option>
              ))}
            </select>
          </label>
          <label>
            Override reason (audit logged)
            <input
              value={overrideForm.overrideReason}
              onChange={(e) => setOverrideForm((c) => ({ ...c, overrideReason: e.target.value }))}
              placeholder="Approved late athlete check-in"
              required
            />
          </label>
          {adminOverride.error && (
            <p className="field-error" role="alert">
              {errorMessage(adminOverride.error)}
            </p>
          )}
          {adminOverride.isSuccess && (
            <p className="success-message" role="status">
              Override registration created.
            </p>
          )}
          <Button disabled={!eventId || !canOverride || adminOverride.isPending}>
            <UserCheck size={15} aria-hidden="true" />{" "}
            {adminOverride.isPending ? "Registering…" : "Run admin override"}
          </Button>
        </form>
      </Panel>

      {owner && (
        <Panel title="Participant profiles" eyebrow="Owner directory & history">
          <label>
            Lookup participant ID
            <input
              value={lookupParticipantId}
              onChange={(e) => setLookupParticipantId(e.target.value)}
              placeholder="Paste participantId (or click Manage in roster)"
            />
          </label>

          {partProfile.data && (
            <form
              className="form-grid"
              onSubmit={(e) => {
                e.preventDefault();
                updateParticipant.mutate({
                  participantId: lookupParticipantId,
                  payload: {
                    displayName: editPartForm.displayName || undefined,
                    dateOfBirth: editPartForm.dateOfBirth || undefined,
                    gender: editPartForm.gender,
                    emergencyContact: editPartForm.emergencyContact || undefined,
                  },
                });
              }}
            >
              <label>
                Display name
                <input
                  value={editPartForm.displayName ?? ""}
                  onChange={(e) => setEditPartForm((c) => ({ ...c, displayName: e.target.value }))}
                />
              </label>
              <label>
                Gender
                <select
                  value={editPartForm.gender ?? "UNDISCLOSED"}
                  onChange={(e) =>
                    setEditPartForm((c) => ({
                      ...c,
                      gender: e.target.value as ParticipantInput["gender"],
                    }))
                  }
                >
                  <option value="UNDISCLOSED">Undisclosed</option>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </select>
              </label>
              <label>
                Date of birth
                <input
                  type="date"
                  value={editPartForm.dateOfBirth ?? ""}
                  onChange={(e) => setEditPartForm((c) => ({ ...c, dateOfBirth: e.target.value }))}
                />
              </label>
              <label>
                Emergency contact
                <input
                  value={editPartForm.emergencyContact ?? ""}
                  onChange={(e) =>
                    setEditPartForm((c) => ({ ...c, emergencyContact: e.target.value }))
                  }
                />
              </label>
              {updateParticipant.isSuccess && (
                <p className="success-message" role="status">
                  Participant profile updated.
                </p>
              )}
              <Button type="submit" className="secondary" disabled={updateParticipant.isPending}>
                Save profile
              </Button>
            </form>
          )}

          {lookupParticipantId && (
            <div className="quick-stat">
              <span>
                EVENTS: {partEvents.data?.length ?? 0} · ENTRIES: {partComps.data?.length ?? 0} · RESULTS:{" "}
                {partResults.data?.length ?? 0}
              </span>
            </div>
          )}

          <p className="eyebrow form-section-title">Create participant profile (Owner)</p>
          <form
            className="form-grid"
            onSubmit={(e) => {
              e.preventDefault();
              createParticipant.mutate(
                {
                  userId: createPartForm.userId || undefined,
                  displayName: createPartForm.displayName || undefined,
                  dateOfBirth: createPartForm.dateOfBirth || undefined,
                  gender: createPartForm.gender,
                  emergencyContact: createPartForm.emergencyContact || undefined,
                },
                {
                  onSuccess: (created) => {
                    const createdId = idOf(created);
                    if (createdId) setLookupParticipantId(createdId);
                    setCreatePartForm({
                      userId: "",
                      displayName: "",
                      dateOfBirth: "",
                      gender: "UNDISCLOSED",
                      emergencyContact: "",
                    });
                  },
                },
              );
            }}
          >
            <label>
              User ID
              <input
                value={createPartForm.userId ?? ""}
                onChange={(e) => setCreatePartForm((c) => ({ ...c, userId: e.target.value }))}
                placeholder="Target active userId"
                required
              />
            </label>
            <label>
              Display name
              <input
                value={createPartForm.displayName ?? ""}
                onChange={(e) =>
                  setCreatePartForm((c) => ({ ...c, displayName: e.target.value }))
                }
              />
            </label>
            {createParticipant.error && (
              <p className="field-error" role="alert">
                {errorMessage(createParticipant.error)}
              </p>
            )}
            {createParticipant.isSuccess && (
              <p className="success-message" role="status">
                Participant profile created.
              </p>
            )}
            <Button disabled={createParticipant.isPending}>
              <UserPlus size={15} aria-hidden="true" /> Create profile
            </Button>
          </form>
        </Panel>
      )}
    </div>
  );
}
