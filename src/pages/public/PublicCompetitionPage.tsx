import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Building2,
  ChevronRight,
  Dumbbell,
  ExternalLink,
  Heart,
  Lock,
  MessageSquare,
  QrCode,
  Star,
  Trophy,
  Share2,
} from "../../components/LeagueIcons";
import sahakshLogo from "../../assets/sahaksh-league-logo.png";

import { Link, useNavigate, useParams } from "react-router-dom";
import { PublicLayout } from "../../components/PublicLayout";
import { PublicSocialLinks } from "../../components/PublicSocialLinks";
import { Avatar, Button, ErrorState, LoadingState, Modal, StatusBadge } from "../../components/ui";
import { useAuth } from "../../features/auth/AuthProvider";
import { isEventAdmin, isOrgAdmin, isOwner } from "../../features/auth/permissions";
import {
  useLiveVote,
  useMyEvents,
  useMyTickets,
  useMyVotes,
  usePostComment,
  usePublicCompetition,
  usePublicEvent,
  usePublicLeaderboard,
  useSupportVote,
} from "../../features/events/hooks";
import type { PublicCompetitionParticipant } from "../../types/api";
import { asRecord, errorMessage, formatDateTime, formatScore, formatWeightRange, idOf, weighInStatusLabel } from "../../utils/format";
import { COMMENT_CHAR_LIMIT, charCount, limitChars } from "../../utils/textLimits";

export default function PublicCompetitionPage() {
  const { slug, competitionId } = useParams();
  const navigate = useNavigate();
  const { session } = useAuth();
  const compQuery = usePublicCompetition(slug, competitionId);
  const eventQuery = usePublicEvent(slug);
  const publicLeaderboard = usePublicLeaderboard(slug);
  const myVotesQuery = useMyVotes(Boolean(session));
  const myEventsQuery = useMyEvents(Boolean(session));
  const myTicketsQuery = useMyTickets(Boolean(session));

  const supportVote = useSupportVote();
  const liveVote = useLiveVote();
  const postComment = usePostComment();

  const [liveScores, setLiveScores] = useState<Record<string, number>>({});
  const [liveVotingParticipantId, setLiveVotingParticipantId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [groupByCategory, setGroupByCategory] = useState(true);
  const [collapsedCategoryGroups, setCollapsedCategoryGroups] = useState<Record<string, boolean>>({});
  const [activeParticipant, setActiveParticipant] = useState<PublicCompetitionParticipant | null>(null);
  const [commentBody, setCommentBody] = useState("");
  const [localVotedIds, setLocalVotedIds] = useState<Record<string, boolean>>({});
  const [votingParticipantId, setVotingParticipantId] = useState<string | null>(null);
  const [voteNotice, setVoteNotice] = useState<string | null>(null);

  const eventId = idOf(compQuery.data?.event);
  const compId = idOf(compQuery.data?.competition);

  const submittedLiveScores = useMemo(() => {
    const scores = new Map<string, number>();
    (myVotesQuery.data ?? []).forEach((vote) => {
      if (vote.voteType === "LIVE_SCORE" && vote.competitionId === compId && vote.participantId && Number.isFinite(vote.voteValue)) {
        scores.set(vote.participantId, vote.voteValue);
      }
    });
    return scores;
  }, [myVotesQuery.data, compId]);

  const submittedLiveScoreFor = (participantId: string) => liveScores[participantId] ?? submittedLiveScores.get(participantId) ?? null;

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

  const categoryGroups = compQuery.data?.categoryGroups ?? [];
  const uncategorized = compQuery.data?.uncategorizedParticipants ?? [];
  const categoryOptions = useMemo(() => {
    const map = new Map<string, string>();
    categoryGroups.forEach((g) => {
      if (g.category?.name) map.set(g.category.name, formatWeightRange(g.category));
    });
    (compQuery.data?.participants ?? []).forEach((p) => {
      if (p.category?.name) map.set(p.category.name, formatWeightRange(p.category));
    });
    return Array.from(map.entries()).map(([name, range]) => ({ name, range }));
  }, [categoryGroups, compQuery.data?.participants]);

  const filteredParticipants = useMemo(() => {
    const list = compQuery.data?.participants ?? [];
    if (selectedCategory === "ALL") return list;
    if (selectedCategory === "__UNCATEGORIZED__") return list.filter((p) => !p.category?.name);
    return list.filter((p) => p.category?.name === selectedCategory);
  }, [compQuery.data?.participants, selectedCategory]);

  const groupedSections = useMemo(() => {
    if (categoryGroups.length > 0 && selectedCategory === "ALL") {
      const sections: Array<{ key: string; label: string; range: string; items: PublicCompetitionParticipant[] }> =
        categoryGroups
          .filter((g) => g.participants.length > 0)
          .map((g, idx) => ({
            key: idOf(g.category) || g.category?.name || `uncat-${idx}`,
            label: g.category?.name ?? "Uncategorized / Open",
            range: g.category ? formatWeightRange(g.category) : "No weight bracket",
            items: g.participants,
          }));
      if (uncategorized.length > 0) {
        sections.push({
          key: "__UNCATEGORIZED__",
          label: "Uncategorized / Open",
          range: "No weight bracket",
          items: uncategorized,
        });
      }
      if (sections.length > 0) return sections;
    }
    const groups = new Map<string, { label: string; range: string; items: PublicCompetitionParticipant[] }>();
    filteredParticipants.forEach((p) => {
      const key = p.category?.name ?? "__UNCATEGORIZED__";
      const existing = groups.get(key) ?? {
        label: p.category?.name ?? "Uncategorized / Open",
        range: p.category ? formatWeightRange(p.category) : "No weight bracket",
        items: [],
      };
      existing.items.push(p);
      groups.set(key, existing);
    });
    return Array.from(groups.entries()).map(([key, val]) => ({ key, ...val }));
  }, [categoryGroups, filteredParticipants, selectedCategory, uncategorized]);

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
  const liveAverageByParticipant = new Map<string, number>();
  const liveScoreEntries = [
    ...(Array.isArray(liveAudienceScores) ? liveAudienceScores : []),
    ...(publicLeaderboard.data?.liveAudienceScores ?? []),
  ];
  if (liveScoreEntries.length) {
    liveScoreEntries.forEach((entry) => {
      const record = asRecord(entry);
      if (typeof record.competitionId === "string" && record.competitionId !== compId) return;
      const participantRecord = asRecord(record.participant);
      const participantId =
        (typeof record.participantId === "string" && record.participantId) ||
        (typeof participantRecord.id === "string" && participantRecord.id) ||
        (typeof participantRecord.participantId === "string" && participantRecord.participantId) ||
        "";
      const average = Number(record.average ?? record.avg ?? record.score);
      if (participantId && Number.isFinite(average)) liveAverageByParticipant.set(participantId, average);
    });
  }
  const liveAverageFor = (participantId: string) => liveAverageByParticipant.get(participantId) ?? null;
  const competitionOptions = [...(eventQuery.data?.competitions ?? event.competitions ?? [])].sort((a, b) => {
    if (a.status === "LIVE" && b.status !== "LIVE") return -1;
    if (a.status !== "LIVE" && b.status === "LIVE") return 1;
    return a.name.localeCompare(b.name);
  });
  const hasEventStaffAccess = Boolean(
    session &&
      (isOwner(session) ||
        isEventAdmin(session, eventId) ||
        (eventQuery.data?.organizations ?? event.organizations ?? []).some((organization) => isOrgAdmin(session, organization.id))),
  );
  // Eligibility is checked by the server across the entire portal; neither an
  // event role nor a local registration proves a qualifying paid entry.
  const canLiveVote = Boolean(session);

  const handleLiveScore = (participantId: string, score: number) => {
    if (!canLiveVote) {
      setVoteNotice("Sign in to vote. A paid participant entry or valid paid visitor ticket anywhere on the portal is required.");
      return;
    }
    setVoteNotice(null);
    setLiveVotingParticipantId(participantId);
    liveVote.mutate(
      { eventId, competitionId: compId, participantId, voteValue: score, slug: event?.slug },
      {
        onSuccess: () => setLiveScores((current) => ({ ...current, [participantId]: score })),
        onError: (error) => setVoteNotice(errorMessage(error, "Unable to submit live score right now.")),
        onSettled: () => setLiveVotingParticipantId(null),
      },
    );
  };

  const liveStars = (participantId: string) => (
    <div className="live-score-stars" aria-label="Live audience score">
      <span className="muted">Live score</span>
      {Array.from({ length: 5 }, (_, index) => {
        const score = index + 1;
        const selected = (submittedLiveScoreFor(participantId) ?? 0) >= score;
        const disabled = !canLiveVote || liveVotingParticipantId === participantId || submittedLiveScoreFor(participantId) !== null;
        return (
          <button
            type="button"
            className={`live-score-star ${selected ? "selected" : ""}`}
            key={score}
            aria-label={`Give ${score} out of 5 stars`}
            aria-pressed={selected}
            disabled={disabled}
            onClick={(event) => {
              event.stopPropagation();
              handleLiveScore(participantId, score);
            }}
          >
            <Star size={18} fill={selected ? "currentColor" : "none"} aria-hidden="true" />
          </button>
        );
      })}
      {submittedLiveScoreFor(participantId) !== null ? <strong>{formatScore(submittedLiveScoreFor(participantId))}/5</strong> : null}
    </div>
  );

  const handleVote = (participantId: string) => {
    setVoteNotice(null);
    if (!session) {
      setVoteNotice("Sign in to vote. A paid participant entry or valid paid visitor ticket anywhere on the portal is required.");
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
  const activeParticipantCompetitions = activeParticipant
    ? participants.filter((participant) => participant.participantId === activeParticipant.participantId)
    : [];
  const activeOrganization = activeParticipant
    ? (eventQuery.data?.organizations ?? event.organizations ?? []).find(
        (organization) => organization.id === activeParticipant.organization?.id || organization.name === activeParticipant.organization?.name,
      ) ?? activeParticipant.organization
    : null;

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
            <p className="event-hero-desc">Friendly local competition. Real effort. Cheer for every participant and celebrate their progress.</p>
            <p className="event-hero-desc">{competition.rules || "Standard competition rules apply."}</p>
            <p className="muted">
              Pre-event voting: {formatDateTime(competition.preVoteOpenAt)} –{" "}
              {formatDateTime(competition.preVoteCloseAt)} · Live voting: {formatDateTime(competition.liveVoteOpenAt)} –{" "}
              {formatDateTime(competition.liveVoteCloseAt)}
            </p>
          </div>
          <div className="event-hero-cta">
            <div className="event-hero-cta-choose-comp">
            {competitionOptions.length > 1 && (
              <label className="live-competition-select">
                <span>Choose competition</span>
                <select
                  value={compId}
                  onChange={(e) => navigate(`/events/${event.slug}/competitions/${e.target.value}`)}
                  aria-label="Choose competition"
                >
                  {competitionOptions.map((option) => (
                    <option key={idOf(option)} value={idOf(option)}>
                      {option.status === "LIVE" ? "LIVE · " : ""}{option.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <span className="event-hero-cta-label">
              {participants.length} Athletes · {liveAudienceScores.count} Live Votes
            </span>
            <strong style={{ font: "800 30px/1 'Barlow Condensed'", color: "var(--amber)" }}>
              {liveAudienceScores.average !== null
                ? `Avg ${formatScore(liveAudienceScores.average)} / ${competition.liveVoteMax ?? 5}`
                : "No live scores yet"}
            </strong>

            </div>
            <div className="event-hero-cta-btn-group">
            <Link className="button secondary" to={`/events/${event.slug}`}>
              <ArrowLeft size={14} aria-hidden="true" /> Meet All Participants
            </Link>

            <img src={sahakshLogo} className="event-hero-cta-logo" alt="sahaksh logo"/>
            

            </div>
          </div>
        </header>

        {voteNotice && (
          <p className="field-error" role="alert">
            {voteNotice}
          </p>
        )}

        <section style={{ display: "grid", gap: 16 }}>
          <h2 style={{ margin: 0, font: "800 28px/1 'Barlow Condensed'", textTransform: "uppercase" }}>
            Meet the Participants ({filteredParticipants.length})
          </h2>

          {categoryOptions.length > 0 && (
            <div className="event-toolbar" style={{ alignItems: "center" }}>
              <div className="filter-pills" role="tablist" aria-label="Filter athletes by weight category">
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === "ALL"}
                  className={`filter-pill ${selectedCategory === "ALL" ? "active" : ""}`}
                  onClick={() => setSelectedCategory("ALL")}
                >
                  All Categories ({participants.length})
                </button>
                {categoryOptions.map((cat) => (
                  <button
                    type="button"
                    role="tab"
                    key={cat.name}
                    aria-selected={selectedCategory === cat.name}
                    className={`filter-pill ${selectedCategory === cat.name ? "active" : ""}`}
                    onClick={() => setSelectedCategory(cat.name)}
                  >
                    {cat.name} ({cat.range})
                  </button>
                ))}
                {participants.some((p) => !p.category?.name) && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={selectedCategory === "__UNCATEGORIZED__"}
                    className={`filter-pill ${selectedCategory === "__UNCATEGORIZED__" ? "active" : ""}`}
                    onClick={() => setSelectedCategory("__UNCATEGORIZED__")}
                  >
                    Uncategorized
                  </button>
                )}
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

          {filteredParticipants.length ? (
            groupByCategory && categoryOptions.length > 0 ? (
              <div className="competition-category-groups">
                {groupedSections.map((group) => (
                  <div className="category-group-block" key={group.key}>
                    <button className="category-group-head category-group-toggle" type="button" aria-expanded={!collapsedCategoryGroups[group.key]} onClick={() => setCollapsedCategoryGroups((current) => ({ ...current, [group.key]: !current[group.key] }))}>
                      <span className="category-group-title"><ChevronRight className="category-group-chevron" size={14} aria-hidden="true" /><h4>{group.label}</h4></span>
                      <span className="category-group-meta">
                        <b>{group.range}</b><i aria-hidden="true">·</i>{group.items.length} athlete{group.items.length === 1 ? "" : "s"}
                      </span>
                    </button>
                    {!collapsedCategoryGroups[group.key] && <div className="participant-card-grid">
                      {group.items.map((p) => {
                        const isVoted = votedParticipantIds.has(p.participantId);
                        const pComments = comments.filter((c) => c.participantId === p.participantId);
                        const validated = p.weighInStatus === "FINALIZED";
                        const shownWeight = p.weighInWeight ?? p.registeredWeight ?? p.weight;
                        return (
                          <article className="participant-card" key={p.entryId} onClick={() => setActiveParticipant(p)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setActiveParticipant(p); }}>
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
                                  {p.category.name} ({formatWeightRange(p.category)})
                                </StatusBadge>
                              )}
                              <StatusBadge tone={validated ? "success" : "warning"}>
                                {weighInStatusLabel(p.weighInStatus)}
                              </StatusBadge>
                              {p.result?.rank ? <StatusBadge tone="success">Rank #{p.result.rank}</StatusBadge> : null}
                            </div>

                            <div className="participant-card-stats">
                              <span>{p.age ? `${p.age} yrs` : "Age —"}</span>
                              <span aria-hidden="true">·</span>
                              <span>
                                {shownWeight !== null && shownWeight !== undefined ? `${shownWeight} kg` : "Weight —"}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>
                                {liveAverageFor(p.participantId) !== null ? <><b>{formatScore(liveAverageFor(p.participantId))}</b>/5 ★</> : <span>— ★</span>}
                              </span>
                            </div>

                            {liveStars(p.participantId)}

                            <div className="participant-card-actions">
                              <Button
                                type="button"
                                className={`vote-btn ${isVoted ? "voted" : ""}`}
                                aria-pressed={isVoted}
                                disabled={votingParticipantId === p.participantId}
                                onClick={(e) => { e.stopPropagation(); handleVote(p.participantId); }}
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
                    </div>}
                  </div>
                ))}
              </div>
            ) : (
            <div className="participant-card-grid">
              {filteredParticipants.map((p) => {
                const isVoted = votedParticipantIds.has(p.participantId);
                const pComments = comments.filter((c) => c.participantId === p.participantId);
                const validated = p.weighInStatus === "FINALIZED";
                const shownWeight = p.weighInWeight ?? p.registeredWeight ?? p.weight;
                return (
                  <article className="participant-card" key={p.entryId} onClick={() => setActiveParticipant(p)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setActiveParticipant(p); }}>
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
                          {p.category.name} ({formatWeightRange(p.category)})
                        </StatusBadge>
                      )}
                      <StatusBadge tone={validated ? "success" : "warning"}>
                        {weighInStatusLabel(p.weighInStatus)}
                      </StatusBadge>
                      {p.result?.rank ? <StatusBadge tone="success">Rank #{p.result.rank}</StatusBadge> : null}
                    </div>

                    <div className="participant-card-stats">
                      <span>{p.age ? `${p.age} yrs` : "Age —"}</span>
                      <span aria-hidden="true">·</span>
                      <span>{shownWeight !== null && shownWeight !== undefined ? `${shownWeight} kg` : "Weight —"}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {liveAverageFor(p.participantId) !== null ? <><b>{formatScore(liveAverageFor(p.participantId))}</b>/5 ★</> : <span>— ★</span>}
                      </span>
                    </div>

                    {liveStars(p.participantId)}

                    <div className="participant-card-actions">
                      <Button
                        type="button"
                        className={`vote-btn ${isVoted ? "voted" : ""}`}
                        aria-pressed={isVoted}
                        disabled={votingParticipantId === p.participantId}
                        onClick={(e) => { e.stopPropagation(); handleVote(p.participantId); }}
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
            )
          ) : (
            <p className="muted">No participants registered in this competition yet.</p>
          )}
        </section>

      </div>

      <Modal
        open={Boolean(activeParticipant)}
        onClose={() => setActiveParticipant(null)}
        title=""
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
                    <StatusBadge tone="info">{competition.name}</StatusBadge>
                    {activeParticipant.category && (
                      <StatusBadge tone="neutral">
                        {activeParticipant.category.name} ({formatWeightRange(activeParticipant.category)})
                      </StatusBadge>
                    )}
                    <StatusBadge tone={activeParticipant.weighInStatus === "FINALIZED" ? "success" : "warning"}>
                      {weighInStatusLabel(activeParticipant.weighInStatus)}
                    </StatusBadge>
                    {activeParticipant.result?.rank && <StatusBadge tone="success">Rank #{activeParticipant.result.rank}</StatusBadge>}
                  </div>
                  <h3>{activeParticipant.displayName}</h3>
                  {activeParticipant.username && (
                    <span className="participant-card-username">@{activeParticipant.username}</span>
                  )}
                  <div className="modal-profile-bio">
                    <strong>Bio</strong>
                    <p>{activeParticipant.bio?.trim() || "No athlete bio provided yet."}</p>
                  </div>
                  <PublicSocialLinks facebookUrl={activeParticipant.facebookUrl} instagramUrl={activeParticipant.instagramUrl} whatsappNumber={activeParticipant.whatsappNumber} />
                </div>
                <div className="participant-modal-actions">
                  <Button
                    type="button"
                    className={`vote-btn ${votedParticipantIds.has(activeParticipant.participantId) ? "voted" : ""}`}
                    aria-pressed={votedParticipantIds.has(activeParticipant.participantId)}
                    onClick={() => handleVote(activeParticipant.participantId)}
                  >
                    <Heart
                      size={15}
                      fill={votedParticipantIds.has(activeParticipant.participantId) ? "currentColor" : "none"}
                      aria-hidden="true"
                    />
                    {votedParticipantIds.has(activeParticipant.participantId)
                      ? `Liked (${activeParticipant.supportCount})`
                      : `Vote (${activeParticipant.supportCount})`}
                  </Button>
                  <Link className="button secondary" to={`/athletes/${activeParticipant.participantId}`}>
                    <ExternalLink size={14} aria-hidden="true" /> Full Profile
                  </Link>
                  <Button type="button" className="secondary" onClick={async () => {
                    const url = `${window.location.origin}/athletes/${activeParticipant.participantId}`;
                    if (navigator.share) await navigator.share({ title: activeParticipant.displayName, text: `Support ${activeParticipant.displayName} at ${event.name}`, url });
                    else await navigator.clipboard?.writeText(url);
                  }}><Share2 size={14} aria-hidden="true" /> Share</Button>
                </div>
              </div>
            </div>

            <div className="modal-section-card">
              <div className="detail-kv-grid">
                <div className="detail-kv"><span>Events</span><strong>1</strong></div>
                <div className="detail-kv"><span>Competitions</span><strong>{activeParticipantCompetitions.length}</strong></div>
                <div className="detail-kv"><span>Age</span><strong>{activeParticipant.age ? `${activeParticipant.age} yrs` : "—"}</strong></div>
                <div className="detail-kv"><span>Weight</span><strong>{activeParticipant.weight !== null && activeParticipant.weight !== undefined ? `${activeParticipant.weight} kg` : "—"}</strong></div>
                <div className="detail-kv"><span>Support Votes</span><strong>{activeParticipant.supportCount}</strong></div>
                <div className="detail-kv"><span>Comments</span><strong>{activeComments.length}</strong></div>
                <div className="detail-kv"><span>Score / Result</span><strong>{activeParticipant.result?.score !== undefined && activeParticipant.result?.score !== null ? `${formatScore(activeParticipant.result.score)}${activeParticipant.result.performance ? ` (${activeParticipant.result.performance})` : ""}` : "Pending"}</strong></div>
                <div className="detail-kv"><span>Total Live Votes</span><strong>—</strong></div>
                <div className="detail-kv"><span>Category Ranking</span><strong>{activeParticipant.result?.rank ? `#${activeParticipant.result.rank}` : "Pending"}</strong></div>
                <div className="detail-kv"><span>Average Live Votes</span><strong>{formatScore(liveAverageFor(activeParticipant.participantId)) ? `${formatScore(liveAverageFor(activeParticipant.participantId))} / 5` : "—"}</strong></div>
              </div>

              <div className="participant-competition-list">
                <div className="panel-heading" style={{ alignItems: "center" }}>
                  <div><p className="eyebrow">Event participation</p><h4 style={{ margin: "4px 0 0", font: "800 22px/1 'Barlow Condensed'", textTransform: "uppercase" }}>Competitions Participating</h4></div>
                  <StatusBadge tone="info">{activeParticipantCompetitions.length}</StatusBadge>
                </div>
                <div className="participant-competition-list-items">
                  {activeParticipantCompetitions.map((participant) => <div className="participant-competition-list-item" key={participant.entryId}>
                    <strong>{competition.name}</strong>
                    <span>{participant.category?.name ?? "Open category"}</span>
                    <small>{participant.result?.rank ? `Rank #${participant.result.rank}` : "Ranking pending"}</small>
                  </div>)}
                </div>
              </div>
            </div>

            <div className="modal-section-card">
              <div className="panel-heading" style={{ alignItems: "center" }}>
                <div><p className="eyebrow">Representing Organization</p><h4 style={{ margin: "4px 0 0", font: "800 22px/1 'Barlow Condensed'", textTransform: "uppercase" }}>{activeOrganization?.name ?? "Independent Athlete"}</h4></div>
                {activeOrganization && <StatusBadge tone="warning"><Building2 size={11} aria-hidden="true" /> {activeOrganization.type ?? "GYM"}</StatusBadge>}
              </div>
              {activeOrganization ? <div className="org-join-row"><div><p style={{ margin: 0, fontSize: 13, color: "#e4d8d6" }}>Name: <code>{activeOrganization.slug}</code>{activeOrganization.inviteCode ? <> · Invite Code: <code>{activeOrganization.inviteCode}</code></> : null}</p></div><Link className="button secondary" to={`/join/${encodeURIComponent(activeOrganization.inviteCode ?? activeOrganization.slug)}?eventId=${encodeURIComponent(eventId)}`}><QrCode size={14} aria-hidden="true" /> Join via {activeOrganization.name}</Link></div> : <p className="muted">This athlete is competing independently without a linked organization.</p>}
            </div>

            <div className="modal-section-card">
              <div className="panel-heading" style={{ alignItems: "center" }}>
                <div>
                  <p className="eyebrow">Community Cheer Wall</p>
                  <h4 style={{ margin: "4px 0 0", font: "800 22px/1 'Barlow Condensed'", textTransform: "uppercase" }}>
                    Comments ({activeComments.length})
                  </h4>
                </div>
              </div>

              {session && (isRegisteredForEvent || hasEventStaffAccess) ? (
                <form
                  className="form-grid"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!commentBody.trim() || charCount(commentBody) > COMMENT_CHAR_LIMIT) return;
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
                      maxLength={COMMENT_CHAR_LIMIT}
                      value={commentBody}
                      onChange={(e) => setCommentBody(limitChars(e.target.value, COMMENT_CHAR_LIMIT))}
                      placeholder="Write encouragement or feedback…"
                      required
                    />
                    <small className="muted">{charCount(commentBody)}/{COMMENT_CHAR_LIMIT} characters</small>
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
                    const authorMemberships = Array.isArray(authorRec.organizationMembers) ? authorRec.organizationMembers : [];
                    const memberOrganization = asRecord(asRecord(authorMemberships[0]).organization);
                    const directOrg = asRecord(rec.organization ?? rec.authorOrganization ?? authorRec.organization ?? memberOrganization);
                    const orgName =
                      typeof directOrg.name === "string" && directOrg.name ? directOrg.name : "Event Member";
                    return (
                      <article className="comment-card" key={c.id}>
                        <div className="comment-card-head">
                          <div className="comment-author-meta">
                            <strong>{c.author?.name ?? "Member"}{c.author?.username ? ` (${c.author.username})` : ""}</strong>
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
