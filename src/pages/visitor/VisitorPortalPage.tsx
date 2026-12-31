import { useEffect, useMemo, useState } from "react";
import { ArrowRight, CalendarDays, Heart, MessageSquare, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { QrTicketPass } from "../../components/QrCodeCard";
import { ReferralPanel } from "../../components/ReferralPanel";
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
import type { PublicCompetitionParticipant } from "../../types/api";
import { errorMessage, formatDateTime, formatWeightRange, idOf, weighInStatusLabel } from "../../utils/format";
import { COMMENT_CHAR_LIMIT, charCount, limitChars } from "../../utils/textLimits";

export default function VisitorPortalPage() {
  const { session, isRestoring } = useAuth();
  const ticketsQuery = useMyTickets();
  const eventsQuery = usePublicEvents();
  const myEventsQuery = useMyEvents(Boolean(session));
  const myVotesQuery = useMyVotes(Boolean(session));
  const myCommentsQuery = useMyComments(Boolean(session));

  const [selectedSlug, setSelectedSlug] = useState("");
  const [selectedCompetitionId, setSelectedCompetitionId] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [groupByCategory, setGroupByCategory] = useState(true);
  const [liveScores, setLiveScores] = useState<Record<string, number>>({});
  const [supportedParticipantIds, setSupportedParticipantIds] = useState<Record<string, boolean>>({});
  const [liveVotingParticipantId, setLiveVotingParticipantId] = useState<string | null>(null);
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
  const compData = compView.data;

  const hasSupported = (participantId: string) =>
    Boolean(supportedParticipantIds[participantId] || myVotesQuery.data?.some((vote) => vote.voteType === "PRE_EVENT_SUPPORT" && vote.participantId === participantId));
  const getLiveScore = (participantId: string) => liveScores[participantId] ?? myVotesQuery.data?.find((vote) => vote.voteType === "LIVE_SCORE" && vote.participantId === participantId)?.voteValue ?? 0;

  const handleSupport = (participantId: string) => {
    if (!compData) return;
    supportVote.mutate(
      { eventId: idOf(compData.event), competitionId: idOf(compData.competition), participantId, slug: compData.event.slug },
      { onSuccess: () => setSupportedParticipantIds((current) => ({ ...current, [participantId]: true })) },
    );
  };

  const handleLiveScore = (participantId: string, score: number) => {
    if (!compData) return;
    setLiveVotingParticipantId(participantId);
    liveVote.mutate(
      { eventId: idOf(compData.event), competitionId: idOf(compData.competition), participantId, voteValue: score, slug: compData.event.slug },
      { onSuccess: () => setLiveScores((current) => ({ ...current, [participantId]: score })), onSettled: () => setLiveVotingParticipantId(null) },
    );
  };

  const liveStars = (participantId: string) => (
    <div className="live-score-stars" aria-label="Live audience score">
      <span className="muted">Live score</span>
      {Array.from({ length: 5 }, (_, index) => {
        const score = index + 1;
        const selected = getLiveScore(participantId) >= score;
        return <button type="button" className={`live-score-star ${selected ? "selected" : ""}`} key={score} aria-label={`Give ${score} out of 5 stars`} aria-pressed={selected} disabled={liveVotingParticipantId === participantId} onClick={() => handleLiveScore(participantId, score)}><Star size={18} fill={selected ? "currentColor" : "none"} aria-hidden="true" /></button>;
      })}
      {getLiveScore(participantId) ? <strong>{getLiveScore(participantId)}/5</strong> : null}
    </div>
  );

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
  const categoryOptions = useMemo(() => {
    const map = new Map<string, string>();
    (compData?.categoryGroups ?? []).forEach((g) => {
      if (g.category?.name) map.set(g.category.name, formatWeightRange(g.category));
    });
    (compData?.participants ?? []).forEach((p) => {
      if (p.category?.name) map.set(p.category.name, formatWeightRange(p.category));
    });
    return Array.from(map.entries()).map(([name, range]) => ({ name, range }));
  }, [compData]);

  const filteredCompParticipants = useMemo(() => {
    const list = compData?.participants ?? [];
    if (categoryFilter === "ALL") return list;
    if (categoryFilter === "__UNCATEGORIZED__") return list.filter((p) => !p.category?.name);
    return list.filter((p) => p.category?.name === categoryFilter);
  }, [compData?.participants, categoryFilter]);

  const groupedCompParticipants = useMemo(() => {
    const groups = new Map<string, { label: string; range: string; items: PublicCompetitionParticipant[] }>();
    filteredCompParticipants.forEach((p) => {
      const key = p.category?.name ?? "__UNCATEGORIZED__";
      const existing = groups.get(key) ?? {
        label: p.category?.name ?? "Uncategorized / Open",
        range: p.category ? formatWeightRange(p.category) : "No weight bracket",
        items: [],
      };
      existing.items.push(p);
      groups.set(key, existing);
    });
    return Array.from(groups.entries());
  }, [filteredCompParticipants]);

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
            Make a day of local fitness with friends. Download your entry pass, discover participants,
            cheer them on with votes and comments, and revisit your event activity.
          </p>
        </header>

        <ReferralPanel userId={session.user.id} referralCode={session.user.referralCode} />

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
                  onChange={(e) => {
                    setSelectedCompetitionId(e.target.value);
                    setCategoryFilter("ALL");
                  }}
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

                {categoryOptions.length > 0 && (
                  <div className="roster-toolbar">
                    <div className="filter-pills" role="tablist" aria-label="Filter athletes by weight category">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={categoryFilter === "ALL"}
                        className={`filter-pill ${categoryFilter === "ALL" ? "active" : ""}`}
                        onClick={() => setCategoryFilter("ALL")}
                      >
                        All Categories ({compData.participants.length})
                      </button>
                      {categoryOptions.map((cat) => (
                        <button
                          type="button"
                          role="tab"
                          key={cat.name}
                          aria-selected={categoryFilter === cat.name}
                          className={`filter-pill ${categoryFilter === cat.name ? "active" : ""}`}
                          onClick={() => setCategoryFilter(cat.name)}
                        >
                          {cat.name} ({cat.range})
                        </button>
                      ))}
                    </div>
                    <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13 }}>
                      <input
                        type="checkbox"
                        checked={groupByCategory}
                        onChange={(e) => setGroupByCategory(e.target.checked)}
                      />
                      Group by category
                    </label>
                  </div>
                )}

                <div className="event-list">
                  {filteredCompParticipants.length ? (
                    groupByCategory && categoryOptions.length > 0 ? (
                      groupedCompParticipants.map(([groupKey, group]) => (
                        <div className="category-group-block" key={groupKey}>
                          <div className="category-group-head">
                            <strong>{group.label}</strong>
                            <span className="muted">
                              {group.range} · {group.items.length} athlete(s)
                            </span>
                          </div>
                          {group.items.map((p) => {
                            const validated = p.weighInStatus === "FINALIZED";
                            const shownWeight = p.weighInWeight ?? p.registeredWeight ?? p.weight;
                            return (
                              <article className="event-row" key={p.entryId}>
                                <div>
                                  <div className="row-actions" style={{ justifyContent: "flex-start", gap: 6, marginBottom: 4 }}>
                                    <h3 style={{ margin: 0 }}>
                                      <Link to={`/athletes/${p.participantId}`}>{p.displayName}</Link>
                                      {p.username ? ` (@${p.username})` : ""}
                                    </h3>
                                    {p.category && (
                                      <StatusBadge tone="info">
                                        {p.category.name} ({formatWeightRange(p.category)})
                                      </StatusBadge>
                                    )}
                                    <StatusBadge tone={validated ? "success" : "warning"}>
                                      {weighInStatusLabel(p.weighInStatus)}
                                    </StatusBadge>
                                  </div>
                                  <p>
                                    {p.organization?.name ?? "Gym"} · Support votes: <b>{p.supportCount}</b>
                                    {shownWeight !== null && shownWeight !== undefined ? ` · ${shownWeight} kg` : ""}
                                  </p>
                                </div>
                                <div className="row-actions">
                                  {liveStars(p.participantId)}
                                  <Button
                                    type="button"
                                    className="secondary"
                                    disabled={supportVote.isPending}
                                    onClick={() => handleSupport(p.participantId)}
                                  >
                                    <Heart size={14} fill={hasSupported(p.participantId) ? "currentColor" : "none"} /> {hasSupported(p.participantId) ? "Supported" : "Support (+1)"}
                                  </Button>
                                  <Button
                                    type="button"
                                    className="secondary"
                                    onClick={() => setCommentParticipantId(p.participantId)}
                                  >
                                    <MessageSquare size={14} /> {commentParticipantId === p.participantId ? "Commenting below" : "Comment below"}
                                  </Button>
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      ))
                    ) : (
                      filteredCompParticipants.map((p) => {
                        const validated = p.weighInStatus === "FINALIZED";
                        const shownWeight = p.weighInWeight ?? p.registeredWeight ?? p.weight;
                        return (
                          <article className="event-row" key={p.entryId}>
                            <div>
                              <div className="row-actions" style={{ justifyContent: "flex-start", gap: 6, marginBottom: 4 }}>
                                <h3 style={{ margin: 0 }}>
                                  <Link to={`/athletes/${p.participantId}`}>{p.displayName}</Link>
                                  {p.username ? ` (@${p.username})` : ""}
                                </h3>
                                {p.category && (
                                  <StatusBadge tone="info">
                                    {p.category.name} ({formatWeightRange(p.category)})
                                  </StatusBadge>
                                )}
                                <StatusBadge tone={validated ? "success" : "warning"}>
                                  {weighInStatusLabel(p.weighInStatus)}
                                </StatusBadge>
                              </div>
                              <p>
                                {p.organization?.name ?? "Gym"} · Support votes: <b>{p.supportCount}</b>
                                {shownWeight !== null && shownWeight !== undefined ? ` · ${shownWeight} kg` : ""}
                              </p>
                            </div>
                            <div className="row-actions">
                              {liveStars(p.participantId)}
                              <Button
                                type="button"
                                className="secondary"
                                disabled={supportVote.isPending}
                                  onClick={() => handleSupport(p.participantId)}
                                >
                                  <Heart size={14} fill={hasSupported(p.participantId) ? "currentColor" : "none"} /> {hasSupported(p.participantId) ? "Supported" : "Support (+1)"}
                              </Button>
                              <Button
                                type="button"
                                className="secondary"
                                onClick={() => setCommentParticipantId(p.participantId)}
                              >
                                  <MessageSquare size={14} /> {commentParticipantId === p.participantId ? "Commenting below" : "Comment below"}
                              </Button>
                            </div>
                          </article>
                        );
                      })
                    )
                  ) : (
                    <p className="muted">No participants in this category or competition yet.</p>
                  )}
                </div>

                {compData.participants.length > 0 && (
                  <form
                    className="form-grid"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const targetPart = commentParticipantId || compData.participants[0]?.participantId;
                      if (!targetPart || !commentBody.trim() || charCount(commentBody) > COMMENT_CHAR_LIMIT) return;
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
                      Commenting for
                      <div className="comment-target-chip">
                        {compData.participants.find((p) => p.participantId === (commentParticipantId || compData.participants[0]?.participantId))?.displayName ?? "Select an athlete above"}
                      </div>
                    </label>
                    <label>
                      Message
                      <textarea
                        rows={2}
                        maxLength={COMMENT_CHAR_LIMIT}
                        value={commentBody}
                        onChange={(e) => setCommentBody(limitChars(e.target.value, COMMENT_CHAR_LIMIT))}
                        placeholder="Encourage this athlete…"
                        required
                      />
                      <small className="muted">{charCount(commentBody)}/{COMMENT_CHAR_LIMIT} characters</small>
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
