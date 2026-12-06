import { useMemo, useState } from "react";
import {
  ArrowLeft,
  Building2,
  ChevronRight,
  Dumbbell,
  ExternalLink,
  Heart,
  Lock,
  MessageSquare,
  Star,
  Trophy,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { PublicLayout } from "../../components/PublicLayout";
import { Avatar, Button, ErrorState, LoadingState, Modal, Panel, StatusBadge } from "../../components/ui";
import { useAuth } from "../../features/auth/AuthProvider";
import { hasAssignedRole, isOwner } from "../../features/auth/permissions";
import {
  useLiveVote,
  useMyEvents,
  useMyTickets,
  useMyVotes,
  usePostComment,
  usePublicCompetition,
  useSupportVote,
} from "../../features/events/hooks";
import type { PublicCompetitionParticipant } from "../../types/api";
import { asRecord, errorMessage, formatDateTime, idOf } from "../../utils/format";

export default function PublicCompetitionPage() {
  const { slug, competitionId } = useParams();
  const { session } = useAuth();
  const compQuery = usePublicCompetition(slug, competitionId);
  const myVotesQuery = useMyVotes(Boolean(session));
  const myEventsQuery = useMyEvents(Boolean(session));
  const myTicketsQuery = useMyTickets(Boolean(session));

  const supportVote = useSupportVote();
  const liveVote = useLiveVote();
  const postComment = usePostComment();

  const [liveScore, setLiveScore] = useState(5);
  const [activeParticipant, setActiveParticipant] = useState<PublicCompetitionParticipant | null>(null);
  const [commentBody, setCommentBody] = useState("");
  const [localVotedIds, setLocalVotedIds] = useState<Record<string, boolean>>({});
  const [votingParticipantId, setVotingParticipantId] = useState<string | null>(null);
  const [voteNotice, setVoteNotice] = useState<string | null>(null);

  const eventId = idOf(compQuery.data?.event);
  const compId = idOf(compQuery.data?.competition);

  const votedParticipantIds = useMemo(() => {
    const set = new Set<string>();
    (myVotesQuery.data ?? []).forEach((v) => {
      if (v.voteType === "PRE_EVENT_SUPPORT" && v.competitionId === compId && v.participantId) {
        set.add(v.participantId);
      }
    });
    Object.entries(localVotedIds).forEach(([id, val]) => {
      if (val) set.add(id);
    });
    return set;
  }, [myVotesQuery.data, compId, localVotedIds]);

  const isRegisteredForEvent = useMemo(() => {
    if (!session || !eventId) return false;
    const visiting = myEventsQuery.data?.visiting ?? [];
    const participating = myEventsQuery.data?.participating ?? [];
    const tickets = myTicketsQuery.data ?? [];
    return (
      visiting.some((v) => idOf(v.event) === eventId && v.ticketStatus !== "CANCELLED" && v.ticketStatus !== "REFUNDED") ||
      participating.some((r) => (idOf(r.event) || idOf(r.eventId)) === eventId && r.status !== "CANCELLED") ||
      tickets.some((t) => (idOf(t.event) || idOf(t.eventId)) === eventId && t.status !== "CANCELLED" && t.status !== "REFUNDED")
    );
  }, [session, eventId, myEventsQuery.data, myTicketsQuery.data]);

  if (compQuery.isLoading) {
    return (
      <PublicLayout>
        <LoadingState />
      </PublicLayout>
    );
  }
  if (compQuery.error || !compQuery.data) {
    return (
      <PublicLayout>
        <ErrorState message={errorMessage(compQuery.error, "Competition not found.")} />
      </PublicLayout>
    );
  }

  const { event, competition, participants, liveAudienceScores, comments } = compQuery.data;
  const canLiveVote = Boolean(session && (hasAssignedRole(session, "VISITOR") || isOwner(session)));

  const handleVote = (participantId: string) => {
    setVoteNotice(null);
    if (!session) {
      setVoteNotice("Sign in or register as a Visitor to vote for athletes.");
      return;
    }
    if (votedParticipantIds.has(participantId)) return;
    setVotingParticipantId(participantId);
    supportVote.mutate(
      {
        eventId,
        competitionId: compId,
        participantId,
        slug: event.slug,
      },
      {
        onSuccess: () => setLocalVotedIds((prev) => ({ ...prev, [participantId]: true })),
        onError: (err) => setVoteNotice(errorMessage(err, "Unable to submit support vote.")),
        onSettled: () => setVotingParticipantId((cur) => (cur === participantId ? null : cur)),
      },
    );
  };

  const activeComments = activeParticipant
    ? comments.filter((c) => c.participantId === activeParticipant.participantId)
    : [];

  return (
    <PublicLayout>
      <div className="page" style={{ maxWidth: "100%" }}>
        <nav className="breadcrumb-nav" aria-label="Breadcrumb">
          <Link to="/">Events</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <Link to={`/events/${event.slug}`}>
            <ArrowLeft size={14} aria-hidden="true" /> {event.name}
          </Link>
          <ChevronRight size={14} aria-hidden="true" />
          <span>{competition.name}</span>
        </nav>

        <header className="event-hero-banner">
          <div className="event-hero-info">
            <div className="row-actions" style={{ justifyContent: "flex-start" }}>
              <StatusBadge tone={competition.status === "LIVE" ? "live" : "success"}>
                {competition.status === "LIVE" && <span className="live-dot" aria-hidden="true" />}
                {competition.status}
              </StatusBadge>
              <StatusBadge tone="info">{competition.type}</StatusBadge>
            </div>
            <h1>{competition.name}</h1>
            <p className="event-hero-desc">{competition.rules || "Standard competition rules apply."}</p>
            <p className="muted">
              Pre-event voting: {formatDateTime(competition.preVoteOpenAt)} –{" "}
              {formatDateTime(competition.preVoteCloseAt)} · Live voting: {formatDateTime(competition.liveVoteOpenAt)} –{" "}
              {formatDateTime(competition.liveVoteCloseAt)}
            </p>
          </div>
          <div className="event-hero-cta">
            <span className="event-hero-cta-label">
              {participants.length} Athletes · {liveAudienceScores.count} Live Votes
            </span>
            <strong style={{ font: "800 30px/1 'Barlow Condensed'", color: "var(--amber)" }}>
              {liveAudienceScores.average !== null
                ? `Avg ${liveAudienceScores.average.toFixed(2)} / ${competition.liveVoteMax ?? 5}`
                : "No live scores yet"}
            </strong>
            <Link className="button secondary" to={`/events/${event.slug}`}>
              <ArrowLeft size={14} aria-hidden="true" /> All Event Athletes
            </Link>
          </div>
        </header>

        {voteNotice && (
          <p className="field-error" role="alert">
            {voteNotice}
          </p>
        )}

        <section style={{ display: "grid", gap: 16 }}>
          <h2 style={{ margin: 0, font: "800 28px/1 'Barlow Condensed'", textTransform: "uppercase" }}>
            Participating Athletes ({participants.length})
          </h2>

          {participants.length ? (
            <div className="participant-card-grid">
              {participants.map((p) => {
                const isVoted = votedParticipantIds.has(p.participantId);
                const pComments = comments.filter((c) => c.participantId === p.participantId);
                return (
                  <article className="participant-card" key={p.entryId}>
                    <Dumbbell className="card-bg-icon" aria-hidden="true" />
                    <div className="participant-card-avatar-wrap">
                      <Avatar src={p.avatarUrl} name={p.displayName} size="lg" />
                      <div>
                        <h3 className="participant-card-name">
                          <button
                            type="button"
                            onClick={() => setActiveParticipant(p)}
                            style={{
                              background: "none",
                              border: 0,
                              padding: 0,
                              color: "inherit",
                              font: "inherit",
                              textTransform: "inherit",
                            }}
                          >
                            {p.displayName}
                          </button>
                        </h3>
                        {p.username && <div className="participant-card-username">@{p.username}</div>}
                      </div>
                    </div>

                    <div className="participant-card-badges">
                      <StatusBadge tone="warning">
                        <Building2 size={11} aria-hidden="true" />
                        {p.organization?.name ?? "Independent"}
                      </StatusBadge>
                      {p.category && (
                        <StatusBadge tone="info">
                          <Trophy size={11} aria-hidden="true" />
                          {p.category.name}
                        </StatusBadge>
                      )}
                      {p.result?.rank ? <StatusBadge tone="success">Rank #{p.result.rank}</StatusBadge> : null}
                    </div>

                    <div className="participant-card-stats">
                      <span>{p.age ? `${p.age} yrs` : "Age —"}</span>
                      <span aria-hidden="true">·</span>
                      <span>{p.weight !== null && p.weight !== undefined ? `${p.weight} kg` : "Weight —"}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        <b>{p.supportCount}</b> Votes
                      </span>
                    </div>

                    <p className="participant-card-bio">
                      {p.bio?.trim() || `Competing in ${competition.name}.`}
                    </p>

                    <div className="participant-card-actions">
                      <Button
                        type="button"
                        className={`vote-btn ${isVoted ? "voted" : ""}`}
                        aria-pressed={isVoted}
                        disabled={votingParticipantId === p.participantId}
                        onClick={() => handleVote(p.participantId)}
                      >
                        <Heart size={15} fill={isVoted ? "currentColor" : "none"} aria-hidden="true" />
                        {isVoted ? `Liked (${p.supportCount})` : `Vote (${p.supportCount})`}
                      </Button>
                      <Button
                        type="button"
                        className="comment-btn"
                        onClick={() => {
                          setCommentBody("");
                          postComment.reset();
                          setActiveParticipant(p);
                        }}
                      >
                        <MessageSquare size={15} aria-hidden="true" />
                        Comment ({pComments.length})
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <p className="muted">No participants registered in this competition yet.</p>
          )}
        </section>

        <Panel title="Live audience score" eyebrow="During-event visitor rating">
          {canLiveVote ? (
            <form
              className="form-grid"
              onSubmit={(e) => {
                e.preventDefault();
                liveVote.mutate({
                  eventId,
                  competitionId: compId,
                  voteValue: liveScore,
                  slug: event.slug,
                });
              }}
            >
              <label>
                Score ({competition.liveVoteMin ?? 0} to {competition.liveVoteMax ?? 5})
                <input
                  type="number"
                  min={competition.liveVoteMin ?? 0}
                  max={competition.liveVoteMax ?? 5}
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
              <Button disabled={liveVote.isPending}>
                <Star size={14} aria-hidden="true" /> {liveVote.isPending ? "Submitting…" : "Submit live score"}
              </Button>
            </form>
          ) : (
            <p className="muted">Sign in with a Visitor account to cast a live audience score.</p>
          )}
        </Panel>
      </div>

      <Modal
        open={Boolean(activeParticipant)}
        onClose={() => setActiveParticipant(null)}
        title={activeParticipant?.displayName ?? "Athlete"}
        eyebrow={`${competition.name} · Athlete Details & Comments`}
        size="lg"
      >
        {activeParticipant && (
          <>
            <div className="modal-section-card">
              <div className="modal-profile-hero">
                <Avatar src={activeParticipant.avatarUrl} name={activeParticipant.displayName} size="xl" />
                <div className="modal-profile-meta">
                  <div className="row-actions" style={{ justifyContent: "flex-start" }}>
                    <StatusBadge tone="warning">
                      <Building2 size={11} aria-hidden="true" />
                      {activeParticipant.organization?.name ?? "Independent"}
                    </StatusBadge>
                    {activeParticipant.category && (
                      <StatusBadge tone="info">{activeParticipant.category.name}</StatusBadge>
                    )}
                  </div>
                  <h3>{activeParticipant.displayName}</h3>
                  {activeParticipant.username && (
                    <span className="participant-card-username">@{activeParticipant.username}</span>
                  )}
                  <p className="muted">{activeParticipant.bio?.trim() || "No athlete bio provided yet."}</p>
                </div>
                <Link className="button secondary" to={`/athletes/${activeParticipant.participantId}`}>
                  <ExternalLink size={14} aria-hidden="true" /> Full Profile
                </Link>
              </div>
            </div>

            <div className="modal-section-card">
              <h4 style={{ margin: 0, font: "800 22px/1 'Barlow Condensed'", textTransform: "uppercase" }}>
                Comments ({activeComments.length})
              </h4>

              {session && isRegisteredForEvent ? (
                <form
                  className="form-grid"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!commentBody.trim()) return;
                    postComment.mutate(
                      {
                        eventId,
                        competitionId: compId,
                        participantId: activeParticipant.participantId,
                        body: commentBody.trim(),
                        slug: event.slug,
                      },
                      { onSuccess: () => setCommentBody("") },
                    );
                  }}
                >
                  <label>
                    Comment
                    <textarea
                      rows={2}
                      maxLength={1000}
                      value={commentBody}
                      onChange={(e) => setCommentBody(e.target.value)}
                      placeholder="Write encouragement or feedback…"
                      required
                    />
                  </label>
                  {postComment.error && (
                    <p className="field-error" role="alert">
                      {errorMessage(postComment.error)}
                    </p>
                  )}
                  <Button type="submit" disabled={postComment.isPending}>
                    <MessageSquare size={14} aria-hidden="true" />
                    {postComment.isPending ? "Posting…" : "Post Comment"}
                  </Button>
                </form>
              ) : (
                <div className="org-join-row">
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <Lock size={16} color="#fbbd45" aria-hidden="true" />
                    <p style={{ margin: 0, color: "#fde6b0", fontSize: 13 }}>
                      Only registered visitors or participants of <b>{event.name}</b> can submit comments.
                    </p>
                  </div>
                  {!session && (
                    <Link className="button secondary" to="/login">
                      Sign In
                    </Link>
                  )}
                </div>
              )}

              {activeComments.length ? (
                <div className="comment-list">
                  {activeComments.map((c) => {
                    const rec = asRecord(c);
                    const authorRec = asRecord(c.author);
                    const directOrg = asRecord(rec.organization ?? rec.authorOrganization ?? authorRec.organization);
                    const orgName =
                      typeof directOrg.name === "string" && directOrg.name ? directOrg.name : "Event Member";
                    return (
                      <article className="comment-card" key={c.id}>
                        <div className="comment-card-head">
                          <div className="comment-author-meta">
                            <strong>{c.author?.name ?? "Member"}</strong>
                            {c.author?.username && <code>@{c.author.username}</code>}
                            <StatusBadge tone="warning">
                              <Building2 size={10} aria-hidden="true" /> {orgName}
                            </StatusBadge>
                          </div>
                          <time className="comment-time" dateTime={c.createdAt}>
                            {formatDateTime(c.createdAt)}
                          </time>
                        </div>
                        <p>{c.body}</p>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <p className="muted">No comments yet.</p>
              )}
            </div>
          </>
        )}
      </Modal>
    </PublicLayout>
  );
}
