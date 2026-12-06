import { useEffect, useMemo, useState } from "react";
import { ArrowRight, CalendarDays, Heart, MessageSquare, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { QrTicketPass } from "../../components/QrCodeCard";
import { Button, ErrorState, LoadingState, Panel, StatusBadge } from "../../components/ui";
import { useAuth } from "../../features/auth/AuthProvider";
import {
  useLiveVote,
  useMyComments,
  useMyEvents,
  useMyTickets,
  useMyVotes,
  usePostComment,
  usePublicCompetition,
  usePublicEvents,
  useSupportVote,
} from "../../features/events/hooks";
import { SessionShell } from "../../layouts/SessionShell";
import { errorMessage, formatDateTime, idOf } from "../../utils/format";

export default function VisitorPortalPage() {
  const { session, isRestoring } = useAuth();
  const ticketsQuery = useMyTickets();
  const eventsQuery = usePublicEvents();
  const myEventsQuery = useMyEvents(Boolean(session));
  const myVotesQuery = useMyVotes(Boolean(session));
  const myCommentsQuery = useMyComments(Boolean(session));

  const [selectedSlug, setSelectedSlug] = useState("");
  const [selectedCompetitionId, setSelectedCompetitionId] = useState("");
  const [liveScore, setLiveScore] = useState(5);
  const [commentParticipantId, setCommentParticipantId] = useState("");
  const [commentBody, setCommentBody] = useState("");

  useEffect(() => {
    if (!selectedSlug && eventsQuery.data?.[0]?.slug) {
      setSelectedSlug(eventsQuery.data[0].slug);
    }
  }, [eventsQuery.data, selectedSlug]);

  const selectedEvent = useMemo(
    () => (eventsQuery.data ?? []).find((ev) => ev.slug === selectedSlug),
    [eventsQuery.data, selectedSlug],
  );

  useEffect(() => {
    const firstComp = selectedEvent?.competitions?.[0];
    if (selectedEvent && (!selectedCompetitionId || !selectedEvent.competitions?.some((c) => idOf(c) === selectedCompetitionId))) {
      setSelectedCompetitionId(firstComp ? idOf(firstComp) : "");
    }
  }, [selectedCompetitionId, selectedEvent]);

  const compView = usePublicCompetition(selectedSlug || undefined, selectedCompetitionId || undefined);
  const supportVote = useSupportVote();
  const liveVote = useLiveVote();
  const postComment = usePostComment();

  if (isRestoring) {
    return (
      <SessionShell>
        <LoadingState />
      </SessionShell>
    );
  }
  if (!session) {
    return (
      <SessionShell>
        <ErrorState message="Your session has ended." />
      </SessionShell>
    );
  }

  const visiting = myEventsQuery.data?.visiting ?? [];
  const participating = myEventsQuery.data?.participating ?? [];
  const compData = compView.data;

  return (
    <SessionShell>
      <div className="portal-page">
        <header className="portal-header">
          <p className="eyebrow">Visitor portal</p>
          <h1>
            Welcome, {session.user.name}
            {session.user.username ? ` (@${session.user.username})` : ""}
          </h1>
          <p>
            Download your QR entry passes, explore events and competitions, vote &amp; comment on athletes, and review
            your visit and vote history.
          </p>
        </header>

        <div className="portal-grid">
          <Panel title="Votes & competition desk" eyebrow="Support athletes & live audience scoring">
            <div className="form-grid">
              <label>
                Event
                <select value={selectedSlug} onChange={(e) => setSelectedSlug(e.target.value)}>
                  <option value="">Select event</option>
                  {eventsQuery.data?.map((ev) => (
                    <option key={idOf(ev)} value={ev.slug}>
                      {ev.name} ({ev.status})
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Competition
                <select
                  value={selectedCompetitionId}
                  onChange={(e) => setSelectedCompetitionId(e.target.value)}
                  disabled={!selectedEvent?.competitions?.length}
                >
                  <option value="">Select competition</option>
                  {selectedEvent?.competitions?.map((c) => (
                    <option key={idOf(c)} value={idOf(c)}>
                      {c.name} ({c.status})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {selectedEvent && selectedCompetitionId && (
              <div className="form-actions" style={{ marginTop: 10 }}>
                <Link className="button secondary" to={`/events/${selectedEvent.slug}/competitions/${selectedCompetitionId}`}>
                  Open full competition view <ArrowRight size={14} />
                </Link>
              </div>
            )}

            {compView.isLoading && <p className="muted" style={{ marginTop: 12 }}>Loading competition roster…</p>}

            {compData && (
              <div style={{ marginTop: 14, display: "grid", gap: 14 }}>
                <div className="quick-stat">
                  <span>
                    {compData.competition.name} · LIVE SCORE VOTES: {compData.liveAudienceScores.count}
                  </span>
                  <strong>
                    {compData.liveAudienceScores.average !== null
                      ? `Avg ${compData.liveAudienceScores.average.toFixed(2)}`
                      : "No live scores"}
                  </strong>
                </div>

                {supportVote.error && (
                  <p className="field-error" role="alert">
                    {errorMessage(supportVote.error)}
                  </p>
                )}
                {supportVote.isSuccess && (
                  <p className="success-message" role="status">
                    Support vote recorded!
                  </p>
                )}

                <div className="event-list">
                  {compData.participants.length ? (
                    compData.participants.map((p) => (
                      <article className="event-row" key={p.entryId}>
                        <div>
                          <h3>
                            <Link to={`/athletes/${p.participantId}`}>{p.displayName}</Link>
                            {p.username ? ` (@${p.username})` : ""}
                          </h3>
                          <p>
                            {p.organization?.name ?? "Gym"} · Support votes: <b>{p.supportCount}</b>
                            {p.weight !== null && p.weight !== undefined ? ` · ${p.weight} kg` : ""}
                          </p>
                        </div>
                        <div className="row-actions">
                          <Button
                            type="button"
                            className="secondary"
                            disabled={supportVote.isPending}
                            onClick={() =>
                              supportVote.mutate({
                                eventId: idOf(compData.event),
                                competitionId: idOf(compData.competition),
                                participantId: p.participantId,
                                slug: compData.event.slug,
                              })
                            }
                          >
                            <Heart size={14} /> Support (+1)
                          </Button>
                          <Button
                            type="button"
                            className="secondary"
                            onClick={() => setCommentParticipantId(p.participantId)}
                          >
                            <MessageSquare size={14} /> Comment
                          </Button>
                        </div>
                      </article>
                    ))
                  ) : (
                    <p className="muted">No participants in this competition yet.</p>
                  )}
                </div>

                <form
                  className="form-grid"
                  onSubmit={(e) => {
                    e.preventDefault();
                    liveVote.mutate({
                      eventId: idOf(compData.event),
                      competitionId: idOf(compData.competition),
                      voteValue: liveScore,
                      slug: compData.event.slug,
                    });
                  }}
                >
                  <label>
                    Live audience score ({compData.competition.liveVoteMin ?? 0}–
                    {compData.competition.liveVoteMax ?? 5})
                    <input
                      type="number"
                      min={compData.competition.liveVoteMin ?? 0}
                      max={compData.competition.liveVoteMax ?? 5}
                      step="0.5"
                      value={liveScore}
                      onChange={(e) => setLiveScore(Number(e.target.value))}
                      required
                    />
                  </label>
                  {liveVote.error && (
                    <p className="field-error" role="alert">
                      {errorMessage(liveVote.error)}
                    </p>
                  )}
                  {liveVote.isSuccess && (
                    <p className="success-message" role="status">
                      Live score submitted!
                    </p>
                  )}
                  <Button type="submit" disabled={liveVote.isPending}>
                    <Star size={14} /> {liveVote.isPending ? "Submitting…" : "Submit live score"}
                  </Button>
                </form>

                {compData.participants.length > 0 && (
                  <form
                    className="form-grid"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const targetPart = commentParticipantId || compData.participants[0]?.participantId;
                      if (!targetPart || !commentBody.trim()) return;
                      postComment.mutate(
                        {
                          eventId: idOf(compData.event),
                          competitionId: idOf(compData.competition),
                          participantId: targetPart,
                          body: commentBody.trim(),
                          slug: compData.event.slug,
                        },
                        { onSuccess: () => setCommentBody("") },
                      );
                    }}
                  >
                    <label>
                      Comment for athlete
                      <select
                        value={commentParticipantId || compData.participants[0]?.participantId || ""}
                        onChange={(e) => setCommentParticipantId(e.target.value)}
                      >
                        {compData.participants.map((p) => (
                          <option key={p.participantId} value={p.participantId}>
                            {p.displayName}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Message
                      <textarea
                        rows={2}
                        maxLength={1000}
                        value={commentBody}
                        onChange={(e) => setCommentBody(e.target.value)}
                        placeholder="Encourage this athlete…"
                        required
                      />
                    </label>
                    {postComment.error && (
                      <p className="field-error" role="alert">
                        {errorMessage(postComment.error)}
                      </p>
                    )}
                    <Button type="submit" className="secondary" disabled={postComment.isPending}>
                      <MessageSquare size={14} /> {postComment.isPending ? "Posting…" : "Post comment"}
                    </Button>
                  </form>
                )}
              </div>
            )}
          </Panel>

          <Panel title="My QR tickets" eyebrow="Download visitor pass">
            <div className="ticket-pass-grid">
              {ticketsQuery.isLoading && <p className="muted">Loading tickets…</p>}
              {ticketsQuery.data?.length
                ? ticketsQuery.data.map((ticket) => <QrTicketPass key={idOf(ticket)} ticket={ticket} />)
                : !ticketsQuery.isLoading && (
                    <p className="muted">
                      No tickets issued yet. Ask an organization for an invite link or{" "}
                      <Link to="/join">buy a visitor pass via organization link</Link>.
                    </p>
                  )}
            </div>
          </Panel>

          <Panel title="My events history" eyebrow="Registered, visited & participated">
            <div className="event-list">
              {myEventsQuery.isLoading && <p className="muted">Loading event history…</p>}
              {visiting.map((v) => (
                <article className="event-row" key={v.ticketId}>
                  <div>
                    <h3>
                      <Link to={`/events/${v.event.slug}`}>{v.event.name}</Link>
                    </h3>
                    <p className="muted">
                      <CalendarDays size={13} style={{ verticalAlign: "text-bottom", marginRight: 4 }} />
                      {formatDateTime(v.event.startAt)} · Ticket {v.ticketNo}
                      {v.checkedInAt ? ` · Checked in ${formatDateTime(v.checkedInAt)}` : ""}
                    </p>
                  </div>
                  <StatusBadge tone={v.visitState === "VISITED" ? "success" : "warning"}>
                    {v.visitState === "VISITED" ? "VISITED" : "REGISTERED TO VISIT"}
                  </StatusBadge>
                </article>
              ))}
              {participating.map((reg) => {
                const ev = typeof reg.event === "object" && reg.event ? reg.event : undefined;
                return (
                  <article className="event-row" key={idOf(reg)}>
                    <div>
                      <h3>{ev ? <Link to={`/events/${ev.slug}`}>{ev.name}</Link> : "Event"}</h3>
                      <p className="muted">Participated · {reg.registrationNo}</p>
                    </div>
                    <StatusBadge tone="live">PARTICIPATED</StatusBadge>
                  </article>
                );
              })}
              {!myEventsQuery.isLoading && !visiting.length && !participating.length && (
                <p className="muted">No event visits or participations recorded yet.</p>
              )}
            </div>
          </Panel>

          <Panel title="My votes & comments" eyebrow="Activity log">
            <div className="event-list">
              {(myVotesQuery.isLoading || myCommentsQuery.isLoading) && <p className="muted">Loading activity…</p>}
              {myVotesQuery.data?.map((v) => (
                <article className="event-row" key={v.id}>
                  <div>
                    <h3>
                      {v.voteType === "PRE_EVENT_SUPPORT"
                        ? `Support Vote → ${v.participant?.displayName ?? v.participant?.user?.name ?? "Athlete"}`
                        : `Live Score (${v.voteValue})`}
                    </h3>
                    <p className="muted">
                      {v.event?.name ?? "Event"} · {v.competition?.name ?? "Competition"} ·{" "}
                      {formatDateTime(v.createdAt)}
                    </p>
                  </div>
                  <StatusBadge tone="success">{v.voteType === "PRE_EVENT_SUPPORT" ? "+1 VOTE" : `${v.voteValue} PTS`}</StatusBadge>
                </article>
              ))}
              {myCommentsQuery.data?.map((c) => (
                <article className="event-row" key={c.id}>
                  <div>
                    <h3>
                      Comment → {c.participant?.displayName ?? c.participant?.user?.name ?? "Athlete"}
                    </h3>
                    <p>{c.body}</p>
                    <small className="muted">
                      {c.event?.name ?? "Event"} · {c.competition?.name ?? "Competition"} ·{" "}
                      {formatDateTime(c.createdAt)}
                    </small>
                  </div>
                  <StatusBadge tone="neutral">COMMENT</StatusBadge>
                </article>
              ))}
              {!myVotesQuery.isLoading &&
                !myCommentsQuery.isLoading &&
                !myVotesQuery.data?.length &&
                !myCommentsQuery.data?.length && (
                  <p className="muted">You haven't cast any votes or posted comments yet.</p>
                )}
            </div>
          </Panel>
        </div>
      </div>
    </SessionShell>
  );
}
