import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Edit3, ShieldAlert, Trophy } from "../../components/LeagueIcons";
import { Button, ErrorState, LoadingState, Panel, StatusBadge } from "../../components/ui";
import { useUiStore } from "../../app/store/uiStore";
import { useAuth } from "../../features/auth/AuthProvider";
import { canEditVerifiedResult } from "../../features/auth/permissions";
import {
  useCompetitionLeaderboard,
  useCompetitionResults,
  useCompetitions,
  useCompetitionVotes,
  useEvents,
  usePublicLeaderboard,
  useVerifiedEditResult,
  useVerifyResult,
} from "../../features/events/hooks";
import type { Result } from "../../types/api";
import { asRecord, displayName, errorMessage, formatDateTime, idOf, participantLabel } from "../../utils/format";

export default function ResultsPage() {
  const { session } = useAuth();
  const { activeEventId, setActiveEventId } = useUiStore();
  const events = useEvents();

  const activeEvent = useMemo(
    () =>
      events.data?.find((e) => idOf(e) === activeEventId) ?? events.data?.[0],
    [activeEventId, events.data],
  );
  const eventId = idOf(activeEvent);

  useEffect(() => {
    if (eventId && activeEventId !== eventId) setActiveEventId(eventId);
  }, [activeEventId, eventId, setActiveEventId]);

  const canVerifyOrEdit = canEditVerifiedResult(session ?? undefined, eventId);
  const competitions = useCompetitions(eventId);
  const [selectedCompId, setSelectedCompId] = useState("");

  const competitionId = useMemo(
    () =>
      competitions.data?.find((c) => idOf(c) === selectedCompId)
        ? selectedCompId
        : idOf(competitions.data?.[0]),
    [competitions.data, selectedCompId],
  );

  const leaderboard = useCompetitionLeaderboard(competitionId);
  const results = useCompetitionResults(competitionId);
  const votes = useCompetitionVotes(competitionId);
  const publicBoard = usePublicLeaderboard(activeEvent?.slug);

  const verifyResult = useVerifyResult();
  const verifiedEdit = useVerifiedEditResult();

  const [editingResult, setEditingResult] = useState<Result | null>(null);
  const [editForm, setEditForm] = useState({
    reason: "",
    score: "",
    rank: "",
    points: "",
    performance: "",
  });

  const startVerifiedEdit = (res: Result) => {
    setEditingResult(res);
    setEditForm({
      reason: "",
      score: res.score !== undefined ? String(res.score) : "",
      rank: res.rank !== undefined ? String(res.rank) : "",
      points: res.points !== undefined ? String(res.points) : "",
      performance: res.performance ?? "",
    });
  };

  if (events.isLoading) return <LoadingState />;
  if (events.error) return <ErrorState message={errorMessage(events.error)} />;

  return (
    <div className="page owner-workspace">
      <header className="workspace-header">
        <p className="eyebrow">Official standings &amp; verification</p>
        <h1>Leaderboard &amp; results</h1>
        <p>
          Review official competition standings, verify live scores, perform audited amendments on verified results, and inspect separated audience voting metrics.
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
                setSelectedCompId("");
                setEditingResult(null);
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
            Competition
            <select
              value={competitionId}
              onChange={(e) => {
                setSelectedCompId(e.target.value);
                setEditingResult(null);
              }}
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

      {!canVerifyOrEdit && eventId && (
        <Panel className="full-span" eyebrow="Authority rule" title="Event Admin assignment required for verification">
          <p className="muted">
            <ShieldAlert size={15} style={{ verticalAlign: "text-bottom", marginRight: 6 }} aria-hidden="true" />
            Per the API contract, <code>/results/:resultId/verify</code> and <code>/results/:resultId/verified-edit</code> require an explicit event-scoped <code>EVENT_ADMIN</code> assignment on this event. An Owner without an explicit Event Admin assignment is rejected by the server.
          </p>
        </Panel>
      )}

      <Panel title="Official leaderboard" eyebrow="Ranked standings (excludes VOID)">
        <div className="event-list">
          {leaderboard.isLoading && <p className="muted">Loading leaderboard…</p>}
          {leaderboard.error && <p className="field-error">{errorMessage(leaderboard.error)}</p>}
          {leaderboard.data?.length ? (
            leaderboard.data.map((row, idx) => {
              const rc = asRecord(row.registrationCompetitionId);
              const cat = asRecord(rc.category ?? rc.categoryId);
              return (
              <div className="standing" key={idOf(row) || idx}>
                <span>{String(row.rank ?? idx + 1).padStart(2, "0")}</span>
                <div>
                  <b>{participantLabel(row.registrationCompetitionId)}</b>
                  <small>
                    {typeof cat.name === "string" ? `${cat.name} · ` : ""}
                    Score: {row.score ?? "—"} · Points: {row.points ?? "—"}
                    {row.performance ? ` · ${row.performance}` : ""}
                  </small>
                </div>
                <StatusBadge tone={row.status === "VERIFIED" ? "success" : "live"}>
                  {row.status}
                </StatusBadge>
              </div>
              );
            })
          ) : (
            <p className="muted">No ranked results published for this competition yet.</p>
          )}
        </div>
      </Panel>

      <Panel title="Audience & public feed" eyebrow="Separated engagement metrics">
        <div className="quick-stat">
          <span>LIVE AUDIENCE AVERAGE</span>
          <strong>
            {votes.data?.competitionLiveAudienceScore?.average ?? "—"}
          </strong>
        </div>
        <div className="event-list">
          {votes.data?.liveAudienceScores?.map(row => <article className="event-row" key={row._id}><div><h3>{row._id}</h3><p>Participant audience score · {row.votes} votes · total {row.total}</p></div><strong>{row.average ?? "—"}</strong></article>)}
          {votes.data?.supports?.length ? (
            votes.data.supports.map((sup, idx) => (
              <article className="event-row" key={sup.participantId ?? idx}>
                <div>
                  <h3>{displayName(sup.participant ?? sup, sup._id)}</h3>
                  <p>Pre-event fan supports</p>
                </div>
                <strong>{sup.supports}</strong>
              </article>
            ))
          ) : (
            <p className="muted">No audience support counts yet.</p>
          )}
        </div>
        {activeEvent?.slug && (
          <div className="form-section-title">
            <p className="eyebrow">Public endpoint preview (/public/events/{activeEvent.slug}/leaderboard)</p>
            {publicBoard.isLoading && <p className="muted">Loading public leaderboard…</p>}
            {publicBoard.data && (
              <p className="muted">
                <Trophy size={14} style={{ verticalAlign: "text-bottom", marginRight: 6 }} aria-hidden="true" />
                {publicBoard.data.results?.length ?? 0} public results ·{" "}
                {publicBoard.data.entries?.length ?? 0} entries
              </p>
            )}
          </div>
        )}
      </Panel>

      <Panel title="All entry results & verification" eyebrow="Official judging ledger" className="full-span">
        {(verifyResult.error || verifiedEdit.error) && (
          <p className="field-error" role="alert">
            {errorMessage(verifyResult.error ?? verifiedEdit.error)}
          </p>
        )}
        {(verifyResult.isSuccess || verifiedEdit.isSuccess) && (
          <p className="success-message" role="status">
            Result verification state updated.
          </p>
        )}

        <div className="event-list">
          {results.isLoading && <p className="muted">Loading results…</p>}
          {results.data?.length ? (
            results.data.map((res) => {
              const rId = idOf(res);
              return (
                <article className="event-row" key={rId}>
                  <div>
                    <h3>{participantLabel(res.registrationCompetitionId)}</h3>
                    <p>
                      Rank: {res.rank ?? "—"} · Score: {res.score ?? "—"} · Points: {res.points ?? "—"}
                      {res.performance ? ` · ${res.performance}` : ""}
                      {res.verifiedAt ? ` · Verified ${formatDateTime(res.verifiedAt)}` : ""}
                    </p>
                  </div>
                  <div className="row-actions">
                    <StatusBadge
                      tone={
                        res.status === "VERIFIED"
                          ? "success"
                          : res.status === "VOID"
                            ? "warning"
                            : "live"
                      }
                    >
                      {res.status}
                    </StatusBadge>
                    {res.status !== "VERIFIED" && res.status !== "VOID" && (
                      <Button
                        type="button"
                        disabled={!canVerifyOrEdit || verifyResult.isPending}
                        onClick={() => verifyResult.mutate({ competitionId, resultId: rId })}
                      >
                        <CheckCircle2 size={14} aria-hidden="true" /> Verify
                      </Button>
                    )}
                    {res.status === "VERIFIED" && (
                      <Button
                        type="button"
                        className="secondary"
                        disabled={!canVerifyOrEdit}
                        onClick={() => startVerifiedEdit(res)}
                      >
                        <Edit3 size={14} aria-hidden="true" /> Audited edit
                      </Button>
                    )}
                  </div>
                </article>
              );
            })
          ) : (
            <p className="muted">No results recorded for this competition yet.</p>
          )}
        </div>
      </Panel>

      {editingResult && (
        <Panel title="Audited edit of verified result" eyebrow="Mandatory audit reason" className="full-span">
          <p className="muted">
            Editing result for <strong>{participantLabel(editingResult.registrationCompetitionId)}</strong>. All changes are recorded with before/after state in the audit log.
          </p>
          <form
            className="form-grid"
            onSubmit={(e) => {
              e.preventDefault();
              verifiedEdit.mutate(
                {
                  competitionId,
                  resultId: idOf(editingResult),
                  payload: {
                    reason: editForm.reason,
                    score: editForm.score === "" ? undefined : Number(editForm.score),
                    rank: editForm.rank === "" ? undefined : Number(editForm.rank),
                    points: editForm.points === "" ? undefined : Number(editForm.points),
                    performance: editForm.performance || undefined,
                  },
                },
                { onSuccess: () => setEditingResult(null) },
              );
            }}
          >
            <label>
              Audit reason (required)
              <input
                value={editForm.reason}
                onChange={(e) => setEditForm((c) => ({ ...c, reason: e.target.value }))}
                placeholder="Judge recount correction"
                required
              />
            </label>
            <label>
              Score
              <input
                type="number"
                step="any"
                value={editForm.score}
                onChange={(e) => setEditForm((c) => ({ ...c, score: e.target.value }))}
              />
            </label>
            <label>
              Rank
              <input
                type="number"
                min="1"
                value={editForm.rank}
                onChange={(e) => setEditForm((c) => ({ ...c, rank: e.target.value }))}
              />
            </label>
            <label>
              Points
              <input
                type="number"
                min="0"
                step="any"
                value={editForm.points}
                onChange={(e) => setEditForm((c) => ({ ...c, points: e.target.value }))}
              />
            </label>
            <label>
              Performance
              <input
                value={editForm.performance}
                onChange={(e) => setEditForm((c) => ({ ...c, performance: e.target.value }))}
              />
            </label>
            <div className="form-actions">
              <Button disabled={verifiedEdit.isPending}>
                {verifiedEdit.isPending ? "Saving…" : "Save audited change"}
              </Button>
              <Button type="button" className="secondary" onClick={() => setEditingResult(null)}>
                Cancel
              </Button>
            </div>
          </form>
        </Panel>
      )}
    </div>
  );
}
