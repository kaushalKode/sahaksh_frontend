import { useEffect, useMemo, useState } from "react";
import { Award, Film, Layers, Trash2 } from "lucide-react";
import { Button, ErrorState, LoadingState, Panel, StatusBadge } from "../../components/ui";
import { useUiStore } from "../../app/store/uiStore";
import {
  useCategories,
  useCompetitionRegistrations,
  useCompetitions,
  useCompetitionVotes,
  useCreateCategory,
  useCreateCompetition,
  useCreateMedia,
  useCreateResult,
  useDeleteCategory,
  useDeleteCompetition,
  useDeleteMedia,
  useEventMedia,
  useEvents,
  useUpdateCategory,
  useUpdateCompetition,
  useUpdateMedia,
} from "../../features/events/hooks";
import type { Category, Competition, CompetitionInput, MediaInput, ResultInput } from "../../types/api";
import {
  asRecord,
  displayName,
  errorMessage,
  idOf,
  participantLabel,
  toLocalDateTimeInput,
} from "../../utils/format";

const blankComp: CompetitionInput = {
  name: "",
  slug: "",
  type: "FITNESS",
  status: "DRAFT",
  votingEnabled: false,
  liveVoteMin: 0,
  liveVoteMax: 5,
};

export default function CompetitionsPage() {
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

  const competitions = useCompetitions(eventId);
  const categories = useCategories(eventId);
  const media = useEventMedia(eventId);

  const createComp = useCreateCompetition();
  const updateComp = useUpdateCompetition();
  const deleteComp = useDeleteCompetition();

  const createCat = useCreateCategory();
  const updateCat = useUpdateCategory();
  const deleteCat = useDeleteCategory();

  const createResult = useCreateResult();
  const createMedia = useCreateMedia();
  const updateMedia = useUpdateMedia();
  const deleteMedia = useDeleteMedia();

  const [compForm, setCompForm] = useState<CompetitionInput>(blankComp);
  const [editingCompId, setEditingCompId] = useState("");
  const [selectedCompetitionId, setSelectedCompetitionId] = useState("");

  const activeCompetitionId = useMemo(
    () =>
      competitions.data?.find((c) => idOf(c) === selectedCompetitionId)
        ? selectedCompetitionId
        : idOf(competitions.data?.[0]),
    [competitions.data, selectedCompetitionId],
  );

  const compEntries = useCompetitionRegistrations(activeCompetitionId);
  const compVotes = useCompetitionVotes(activeCompetitionId);

  const [catForm, setCatForm] = useState({
    competitionId: "",
    name: "",
    code: "",
    rules: "",
    sortOrder: 1,
  });
  const [editingCatId, setEditingCatId] = useState("");

  const [scoreForm, setScoreForm] = useState<ResultInput>({
    registrationCompetitionId: "",
    score: undefined,
    rank: undefined,
    points: undefined,
    performance: "",
    status: "LIVE",
  });

  const [mediaForm, setMediaForm] = useState<MediaInput>({
    type: "HIGHLIGHT",
    url: "",
    title: "",
    visibility: "PUBLIC",
  });

  useEffect(() => {
    if (activeCompetitionId && !catForm.competitionId) {
      setCatForm((c) => ({ ...c, competitionId: activeCompetitionId }));
    }
  }, [activeCompetitionId, catForm.competitionId]);

  const editCompetition = (comp: Competition) => {
    const cId = idOf(comp);
    setEditingCompId(cId);
    setSelectedCompetitionId(cId);
    setCompForm({
      name: comp.name,
      slug: comp.slug ?? "",
      type: comp.type,
      rules: comp.rules,
      status: comp.status,
      votingEnabled: comp.votingEnabled ?? false,
      preVoteOpenAt: toLocalDateTimeInput(comp.preVoteOpenAt),
      preVoteCloseAt: toLocalDateTimeInput(comp.preVoteCloseAt),
      liveVoteOpenAt: toLocalDateTimeInput(comp.liveVoteOpenAt),
      liveVoteCloseAt: toLocalDateTimeInput(comp.liveVoteCloseAt),
      liveVoteMin: comp.liveVoteMin ?? 0,
      liveVoteMax: comp.liveVoteMax ?? 5,
    });
  };

  const editCategory = (cat: Category) => {
    setEditingCatId(idOf(cat));
    setCatForm({
      competitionId: idOf(cat.competitionId),
      name: cat.name,
      code: cat.code,
      rules: cat.rules ?? "",
      sortOrder: cat.sortOrder ?? 1,
    });
  };

  if (events.isLoading) return <LoadingState />;
  if (events.error) return <ErrorState message={errorMessage(events.error)} />;

  return (
    <div className="page owner-workspace">
      <header className="workspace-header">
        <p className="eyebrow">Arena floor &amp; disciplines</p>
        <h1>Competitions &amp; scoring</h1>
        <p>
          Configure competitions and categories, submit live judge floor scores for registered entries, inspect separated audience voting telemetry, and manage event media.
        </p>
      </header>

      <Panel title="Active event & competition" eyebrow="Scope" className="full-span">
        <div className="form-grid">
          <label>
            Event
            <select
              value={eventId}
              onChange={(e) => {
                setActiveEventId(e.target.value || undefined);
                setSelectedCompetitionId("");
                setEditingCompId("");
                setCompForm(blankComp);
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
            Active competition (scoring &amp; votes)
            <select
              value={activeCompetitionId}
              onChange={(e) => setSelectedCompetitionId(e.target.value)}
              disabled={!competitions.data?.length}
            >
              {!competitions.data?.length && <option value="">No competitions configured</option>}
              {competitions.data?.map((comp) => (
                <option key={idOf(comp)} value={idOf(comp)}>
                  {comp.name} ({comp.status})
                </option>
              ))}
            </select>
          </label>
        </div>
      </Panel>

      <Panel
        title="Competition configuration"
        eyebrow="Create, edit & delete"
        className="competition-settings"
      >
        <div className="competition-grid">
          <form
            className="form-grid"
            onSubmit={(e) => {
              e.preventDefault();
              if (!eventId) return;
              if (editingCompId) {
                updateComp.mutate({ eventId, competitionId: editingCompId, payload: compForm });
              } else {
                createComp.mutate(
                  { eventId, payload: compForm },
                  { onSuccess: () => setCompForm(blankComp) },
                );
              }
            }}
          >
            <label>
              Competition name
              <input
                value={compForm.name}
                onChange={(e) => setCompForm((c) => ({ ...c, name: e.target.value }))}
                required
              />
            </label>
            <label>
              Slug
              <input
                value={compForm.slug ?? ""}
                onChange={(e) =>
                  setCompForm((c) => ({
                    ...c,
                    slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"),
                  }))
                }
                required
              />
            </label>
            <label>
              Type
              <input
                value={compForm.type}
                onChange={(e) => setCompForm((c) => ({ ...c, type: e.target.value }))}
                required
              />
            </label>
            <label>
              Status
              <select
                value={compForm.status ?? "DRAFT"}
                onChange={(e) => setCompForm((c) => ({ ...c, status: e.target.value }))}
              >
                <option value="DRAFT">Draft</option>
                <option value="OPEN">Open</option>
                <option value="LIVE">Live</option>
                <option value="CLOSED">Closed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </label>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={compForm.votingEnabled ?? false}
                onChange={(e) => setCompForm((c) => ({ ...c, votingEnabled: e.target.checked }))}
              />
              Enable audience voting
            </label>
            {compForm.votingEnabled && (
              <>
                <label>
                  Pre-event support opens
                  <input
                    type="datetime-local"
                    value={compForm.preVoteOpenAt ?? ""}
                    onChange={(e) => setCompForm((c) => ({ ...c, preVoteOpenAt: e.target.value }))}
                  />
                </label>
                <label>
                  Pre-event support closes
                  <input
                    type="datetime-local"
                    value={compForm.preVoteCloseAt ?? ""}
                    onChange={(e) => setCompForm((c) => ({ ...c, preVoteCloseAt: e.target.value }))}
                  />
                </label>
                <label>
                  Live voting opens
                  <input
                    type="datetime-local"
                    value={compForm.liveVoteOpenAt ?? ""}
                    onChange={(e) => setCompForm((c) => ({ ...c, liveVoteOpenAt: e.target.value }))}
                  />
                </label>
                <label>
                  Live voting closes
                  <input
                    type="datetime-local"
                    value={compForm.liveVoteCloseAt ?? ""}
                    onChange={(e) => setCompForm((c) => ({ ...c, liveVoteCloseAt: e.target.value }))}
                  />
                </label>
                <label>
                  Live score min
                  <input
                    type="number"
                    min="0"
                    max="5"
                    value={compForm.liveVoteMin ?? 0}
                    onChange={(e) => setCompForm((c) => ({ ...c, liveVoteMin: Number(e.target.value) }))}
                  />
                </label>
                <label>
                  Live score max
                  <input
                    type="number"
                    min="0"
                    max="5"
                    value={compForm.liveVoteMax ?? 5}
                    onChange={(e) => setCompForm((c) => ({ ...c, liveVoteMax: Number(e.target.value) }))}
                  />
                </label>
              </>
            )}
            <label>
              Rules
              <textarea
                value={compForm.rules ?? ""}
                onChange={(e) => setCompForm((c) => ({ ...c, rules: e.target.value }))}
              />
            </label>
            {(createComp.error || updateComp.error || deleteComp.error) && (
              <p className="field-error" role="alert">
                {errorMessage(createComp.error ?? updateComp.error ?? deleteComp.error)}
              </p>
            )}
            <div className="form-actions">
              <Button disabled={!eventId || createComp.isPending || updateComp.isPending}>
                {createComp.isPending || updateComp.isPending
                  ? "Saving…"
                  : editingCompId
                    ? "Save competition"
                    : "Create competition"}
              </Button>
              {editingCompId && (
                <>
                  <Button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      setEditingCompId("");
                      setCompForm(blankComp);
                    }}
                  >
                    Cancel edit
                  </Button>
                  <Button
                    type="button"
                    className="secondary"
                    disabled={deleteComp.isPending}
                    onClick={() =>
                      deleteComp.mutate(
                        { eventId, competitionId: editingCompId },
                        {
                          onSuccess: () => {
                            setEditingCompId("");
                            setCompForm(blankComp);
                          },
                        },
                      )
                    }
                  >
                    <Trash2 size={14} aria-hidden="true" /> Delete
                  </Button>
                </>
              )}
            </div>
          </form>

          <div className="competition-list" aria-label="Competitions">
            {competitions.isLoading && <p className="muted">Loading competitions…</p>}
            {competitions.data?.map((comp) => {
              const cId = idOf(comp);
              const active = editingCompId === cId;
              return (
                <button
                  type="button"
                  key={cId}
                  className={`competition-row ${active ? "active" : ""}`.trim()}
                  aria-pressed={active}
                  onClick={() => editCompetition(comp)}
                >
                  <span>
                    <b>{comp.name}</b>
                    <small>
                      {comp.type} · {comp.votingEnabled ? "Voting enabled" : "Official scoring"}
                    </small>
                  </span>
                  <StatusBadge tone={comp.status === "LIVE" ? "live" : "neutral"}>
                    {comp.status}
                  </StatusBadge>
                </button>
              );
            })}
            {!competitions.isLoading && !competitions.data?.length && (
              <p className="muted competition-empty">No competitions configured for this event.</p>
            )}
          </div>
        </div>
      </Panel>

      <Panel title="Floor scoring pad" eyebrow="Submit live official scores">
        <p className="muted">
          Pick a registered competition entry below or enter its ID to post a <code>LIVE</code> result. Verification happens in Leaderboard &amp; Results.
        </p>
        <form
          className="form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            if (!activeCompetitionId || !scoreForm.registrationCompetitionId) return;
            createResult.mutate(
              { competitionId: activeCompetitionId, payload: scoreForm },
              {
                onSuccess: () =>
                  setScoreForm((c) => ({
                    ...c,
                    score: undefined,
                    rank: undefined,
                    points: undefined,
                    performance: "",
                  })),
              },
            );
          }}
        >
          <label>
            Competition entry
            <select
              value={scoreForm.registrationCompetitionId}
              onChange={(e) =>
                setScoreForm((c) => ({ ...c, registrationCompetitionId: e.target.value }))
              }
              required
            >
              <option value="">Select registered entry</option>
              {compEntries.data?.map((entry) => {
                const entryId = idOf(entry);
                const cat = asRecord(entry.categoryId);
                return (
                  <option key={entryId} value={entryId}>
                    {participantLabel(entry)}
                    {typeof cat.name === "string" ? ` · ${cat.name}` : ""} ({entry.status ?? "PENDING"})
                  </option>
                );
              })}
            </select>
          </label>
          <label>
            Score
            <input
              type="number"
              step="any"
              value={scoreForm.score ?? ""}
              onChange={(e) =>
                setScoreForm((c) => ({
                  ...c,
                  score: e.target.value === "" ? undefined : Number(e.target.value),
                }))
              }
            />
          </label>
          <label>
            Rank (min 1)
            <input
              type="number"
              min="1"
              value={scoreForm.rank ?? ""}
              onChange={(e) =>
                setScoreForm((c) => ({
                  ...c,
                  rank: e.target.value === "" ? undefined : Number(e.target.value),
                }))
              }
            />
          </label>
          <label>
            Points (min 0)
            <input
              type="number"
              min="0"
              step="any"
              value={scoreForm.points ?? ""}
              onChange={(e) =>
                setScoreForm((c) => ({
                  ...c,
                  points: e.target.value === "" ? undefined : Number(e.target.value),
                }))
              }
            />
          </label>
          <label>
            Performance note (e.g. 04:12 / 145 reps)
            <input
              value={scoreForm.performance ?? ""}
              onChange={(e) => setScoreForm((c) => ({ ...c, performance: e.target.value }))}
            />
          </label>
          <label>
            Result status
            <select
              value={scoreForm.status ?? "LIVE"}
              onChange={(e) =>
                setScoreForm((c) => ({ ...c, status: e.target.value as ResultInput["status"] }))
              }
            >
              <option value="LIVE">LIVE</option>
              <option value="VOID">VOID</option>
            </select>
          </label>
          {createResult.error && (
            <p className="field-error" role="alert">
              {errorMessage(createResult.error)}
            </p>
          )}
          {createResult.isSuccess && (
            <p className="success-message" role="status">
              Score recorded on the floor.
            </p>
          )}
          <Button disabled={!activeCompetitionId || !scoreForm.registrationCompetitionId || createResult.isPending}>
            <Award size={15} aria-hidden="true" />{" "}
            {createResult.isPending ? "Submitting…" : "Submit score"}
          </Button>
        </form>

        <p className="eyebrow form-section-title">Registered entries for selected competition</p>
        <div className="event-list">
          {compEntries.isLoading && <p className="muted">Loading entries…</p>}
          {compEntries.data?.length ? (
            compEntries.data.map((entry) => {
              const eId = idOf(entry);
              const cat = asRecord(entry.categoryId);
              return (
                <article className="event-row" key={eId}>
                  <div>
                    <h3>{participantLabel(entry)}</h3>
                    <p>
                      {typeof cat.name === "string" ? `Category: ${cat.name} · ` : ""}
                      Entry #{eId.slice(-6)}
                    </p>
                  </div>
                  <div className="row-actions">
                    <StatusBadge tone={entry.status === "CONFIRMED" ? "success" : "neutral"}>
                      {entry.status ?? "PENDING"}
                    </StatusBadge>
                    <Button
                      type="button"
                      className="secondary"
                      onClick={() => setScoreForm((c) => ({ ...c, registrationCompetitionId: eId }))}
                    >
                      Score
                    </Button>
                  </div>
                </article>
              );
            })
          ) : (
            <p className="muted">No entries registered in this competition yet.</p>
          )}
        </div>
      </Panel>

      <Panel title="Competition categories" eyebrow="Divisions & weight classes">
        <form
          className="form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            if (!eventId || !catForm.competitionId) return;
            if (editingCatId) {
              updateCat.mutate(
                {
                  eventId,
                  categoryId: editingCatId,
                  payload: {
                    name: catForm.name,
                    code: catForm.code,
                    rules: catForm.rules || undefined,
                    sortOrder: catForm.sortOrder,
                  },
                },
                {
                  onSuccess: () => {
                    setEditingCatId("");
                    setCatForm((c) => ({ ...c, name: "", code: "", rules: "" }));
                  },
                },
              );
            } else {
              createCat.mutate(
                {
                  eventId,
                  payload: {
                    ...catForm,
                    rules: catForm.rules || undefined,
                  },
                },
                {
                  onSuccess: () => setCatForm((c) => ({ ...c, name: "", code: "", rules: "" })),
                },
              );
            }
          }}
        >
          <label>
            Competition
            <select
              value={catForm.competitionId}
              onChange={(e) => setCatForm((c) => ({ ...c, competitionId: e.target.value }))}
              disabled={Boolean(editingCatId)}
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
            Category name
            <input
              value={catForm.name}
              onChange={(e) => setCatForm((c) => ({ ...c, name: e.target.value }))}
              placeholder="RX Men"
              required
            />
          </label>
          <label>
            Code
            <input
              value={catForm.code}
              onChange={(e) =>
                setCatForm((c) => ({ ...c, code: e.target.value.toUpperCase().replace(/\s+/g, "_") }))
              }
              placeholder="RX_MEN"
              required
            />
          </label>
          <label>
            Sort order
            <input
              type="number"
              min="0"
              value={catForm.sortOrder}
              onChange={(e) => setCatForm((c) => ({ ...c, sortOrder: Number(e.target.value) }))}
            />
          </label>
          <label>
            Category rules (optional)
            <input
              value={catForm.rules}
              onChange={(e) => setCatForm((c) => ({ ...c, rules: e.target.value }))}
            />
          </label>
          {(createCat.error || updateCat.error || deleteCat.error) && (
            <p className="field-error" role="alert">
              {errorMessage(createCat.error ?? updateCat.error ?? deleteCat.error)}
            </p>
          )}
          <div className="form-actions">
            <Button disabled={!eventId || createCat.isPending || updateCat.isPending}>
              <Layers size={15} aria-hidden="true" />{" "}
              {editingCatId ? "Save category" : "Add category"}
            </Button>
            {editingCatId && (
              <Button
                type="button"
                className="secondary"
                onClick={() => {
                  setEditingCatId("");
                  setCatForm((c) => ({ ...c, name: "", code: "", rules: "" }));
                }}
              >
                Cancel
              </Button>
            )}
          </div>
        </form>

        <div className="event-list">
          {categories.isLoading && <p className="muted">Loading categories…</p>}
          {categories.data?.length ? (
            categories.data.map((cat) => {
              const catId = idOf(cat);
              return (
                <article className="event-row" key={catId}>
                  <div>
                    <h3>
                      {cat.name} ({cat.code})
                    </h3>
                    <p>
                      {displayName(cat.competitionId, "Competition")} · Sort {cat.sortOrder ?? 0}
                    </p>
                  </div>
                  <div className="row-actions">
                    <Button type="button" className="secondary" onClick={() => editCategory(cat)}>
                      Edit
                    </Button>
                    <Button
                      type="button"
                      className="secondary"
                      disabled={deleteCat.isPending}
                      onClick={() => deleteCat.mutate({ eventId, categoryId: catId })}
                    >
                      Delete
                    </Button>
                  </div>
                </article>
              );
            })
          ) : (
            <p className="muted">No categories configured for this event.</p>
          )}
        </div>
      </Panel>

      <Panel title="Audience voting telemetry" eyebrow="Separated from official scoring">
        <p className="muted">
          Pre-event athlete support and live audience score averages are tracked separately from official floor scores and never alter rankings.
        </p>
        {compVotes.isLoading && <p className="muted">Loading audience votes…</p>}
        {compVotes.error && <p className="field-error">{errorMessage(compVotes.error)}</p>}
        {compVotes.data && (
          <>
            <div className="quick-stat">
              <span>LIVE AUDIENCE SCORE AVERAGE</span>
              <strong>
                {compVotes.data.liveAudienceScores?.average ?? compVotes.data.liveAudienceScores?.avg ?? "—"}
                <small style={{ marginLeft: 8, fontSize: 11, color: "var(--muted)" }}>
                  ({compVotes.data.liveAudienceScores?.count ?? compVotes.data.liveAudienceScores?.total ?? 0} votes)
                </small>
              </strong>
            </div>
            <div className="event-list">
              {compVotes.data.supports?.length ? (
                compVotes.data.supports.map((sup, idx) => (
                  <article className="event-row" key={sup.participantId ?? idx}>
                    <div>
                      <h3>{displayName(sup.participant ?? sup, sup.participantId ?? "Participant")}</h3>
                      <p>Pre-event fan support</p>
                    </div>
                    <strong>{sup.count ?? sup.supportCount ?? 0}</strong>
                  </article>
                ))
              ) : (
                <p className="muted">No pre-event supports recorded for this competition yet.</p>
              )}
            </div>
          </>
        )}
      </Panel>

      <Panel title="Event media feed" eyebrow="Highlights, photos & video">
        <form
          className="form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            if (!eventId || !mediaForm.url.trim()) return;
            createMedia.mutate(
              { eventId, payload: mediaForm },
              { onSuccess: () => setMediaForm({ type: "HIGHLIGHT", url: "", title: "", visibility: "PUBLIC" }) },
            );
          }}
        >
          <label>
            Media type
            <select
              value={mediaForm.type}
              onChange={(e) =>
                setMediaForm((c) => ({ ...c, type: e.target.value as MediaInput["type"] }))
              }
            >
              <option value="HIGHLIGHT">Highlight</option>
              <option value="IMAGE">Image</option>
              <option value="VIDEO">Video</option>
            </select>
          </label>
          <label>
            Visibility
            <select
              value={mediaForm.visibility ?? "PUBLIC"}
              onChange={(e) =>
                setMediaForm((c) => ({ ...c, visibility: e.target.value as MediaInput["visibility"] }))
              }
            >
              <option value="PUBLIC">Public</option>
              <option value="PRIVATE">Private</option>
            </select>
          </label>
          <label>
            Title
            <input
              value={mediaForm.title ?? ""}
              onChange={(e) => setMediaForm((c) => ({ ...c, title: e.target.value }))}
              placeholder="Heat 01 Finish"
            />
          </label>
          <label>
            URL
            <input
              type="url"
              value={mediaForm.url}
              onChange={(e) => setMediaForm((c) => ({ ...c, url: e.target.value }))}
              placeholder="https://..."
              required
            />
          </label>
          {(createMedia.error || updateMedia.error || deleteMedia.error) && (
            <p className="field-error" role="alert">
              {errorMessage(createMedia.error ?? updateMedia.error ?? deleteMedia.error)}
            </p>
          )}
          <Button disabled={!eventId || createMedia.isPending}>
            <Film size={15} aria-hidden="true" />{" "}
            {createMedia.isPending ? "Publishing…" : "Add media"}
          </Button>
        </form>

        <div className="event-list">
          {media.isLoading && <p className="muted">Loading public media feed…</p>}
          {media.data?.length ? (
            media.data.map((item) => {
              const mId = idOf(item);
              return (
                <article className="event-row" key={mId}>
                  <div>
                    <h3>{item.title || item.type}</h3>
                    <p>{item.url}</p>
                  </div>
                  <div className="row-actions">
                    <StatusBadge tone={item.visibility === "PRIVATE" ? "warning" : "success"}>
                      {item.visibility ?? "PUBLIC"}
                    </StatusBadge>
                    <Button
                      type="button"
                      className="secondary"
                      onClick={() =>
                        updateMedia.mutate({
                          eventId,
                          mediaId: mId,
                          payload: { visibility: item.visibility === "PRIVATE" ? "PUBLIC" : "PRIVATE" },
                        })
                      }
                    >
                      Toggle visibility
                    </Button>
                    <Button
                      type="button"
                      className="secondary"
                      onClick={() => deleteMedia.mutate({ eventId, mediaId: mId })}
                    >
                      Delete
                    </Button>
                  </div>
                </article>
              );
            })
          ) : (
            <p className="muted">No public media items published yet.</p>
          )}
        </div>
      </Panel>
    </div>
  );
}
