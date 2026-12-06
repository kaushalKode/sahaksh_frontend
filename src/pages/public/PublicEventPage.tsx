import { useQueries } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarDays,
  ChevronRight,
  Dumbbell,
  ExternalLink,
  Heart,
  Info,
  Lock,
  MapPin,
  MessageSquare,
  QrCode,
  Search,
  Ticket,
  Trophy,
  Users,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { PublicLayout } from "../../components/PublicLayout";
import { Avatar, Button, ErrorState, LoadingState, Modal, StatusBadge } from "../../components/ui";
import { useAuth } from "../../features/auth/AuthProvider";
import {
  useMyEvents,
  useMyTickets,
  useMyVotes,
  usePostComment,
  usePublicEvent,
  useSupportVote,
} from "../../features/events/hooks";
import { eventsApi } from "../../services/api/events";
import type { CommentItem, Competition, PublicCompetitionParticipant, PublicCompetitionViewResponse } from "../../types/api";
import { asRecord, errorMessage, formatCurrency, formatDateTime, idOf } from "../../utils/format";

function venueString(event?: {
  venue?: string | { name?: string | null; address?: string | null; city?: string | null } | null;
  venueName?: string | null;
  venueAddress?: string | null;
  venueCity?: string | null;
}) {
  if (!event) return "Venue TBA";
  if (typeof event.venue === "string") return event.venue || "Venue TBA";
  if (event.venue && typeof event.venue === "object") {
    const parts = [event.venue.name, event.venue.address, event.venue.city].filter(Boolean);
    if (parts.length) return parts.join(", ");
  }
  const parts = [event.venueName, event.venueAddress, event.venueCity].filter(Boolean);
  return parts.length ? parts.join(", ") : "Venue TBA";
}

function eventStatusTone(status: string): "live" | "success" | "info" | "warning" {
  if (status === "LIVE") return "live";
  if (status === "PUBLISHED") return "success";
  if (status === "COMPLETED") return "info";
  return "warning";
}

interface ParticipantCardItem {
  key: string;
  competition: Competition;
  competitionId: string;
  participant: PublicCompetitionParticipant;
}

export default function PublicEventPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { session } = useAuth();

  const eventQuery = usePublicEvent(slug);
  const myVotesQuery = useMyVotes(Boolean(session));
  const myEventsQuery = useMyEvents(Boolean(session));
  const myTicketsQuery = useMyTickets(Boolean(session));

  const supportVote = useSupportVote();
  const postComment = usePostComment();

  const [selectedCompetitionId, setSelectedCompetitionId] = useState<string>("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [joinModalOpen, setJoinModalOpen] = useState(false);
  const [manualOrgCode, setManualOrgCode] = useState("");
  const [activeCardKey, setActiveCardKey] = useState<string | null>(null);
  const [commentBody, setCommentBody] = useState("");
  const [localVotedKeys, setLocalVotedKeys] = useState<Record<string, boolean>>({});
  const [votingKey, setVotingKey] = useState<string | null>(null);
  const [voteNotice, setVoteNotice] = useState<{ tone: "error" | "info"; text: string } | null>(null);

  const event = eventQuery.data;
  const eventId = idOf(event);
  const competitions = event?.competitions ?? [];

  const competitionQueries = useQueries({
    queries: competitions.map((comp) => {
      const compId = idOf(comp);
      return {
        queryKey: ["public", "events", slug, "competitions", compId] as const,
        queryFn: ({ signal }: { signal: AbortSignal }) => eventsApi.publicCompetition(slug!, compId, signal),
        enabled: Boolean(slug && compId),
      };
    }),
  });

  // Build map of participant cards & comments across all competitions in the event
  const { cardItems, commentsByParticipant, userOrgLookup } = useMemo(() => {
    const items: ParticipantCardItem[] = [];
    const commentsMap = new Map<string, CommentItem[]>();
    const seenCommentIds = new Set<string>();
    const userOrgMap = new Map<string, string>();

    competitionQueries.forEach((query, index) => {
      const data: PublicCompetitionViewResponse | undefined = query.data;
      const fallbackComp = competitions[index];
      const comp = data?.competition ?? fallbackComp;
      const compId = idOf(comp);
      if (!data) return;

      data.participants.forEach((p) => {
        const key = `${compId}:${p.participantId}`;
        items.push({
          key,
          competition: comp,
          competitionId: compId,
          participant: p,
        });
        const rec = asRecord(p);
        const uId = typeof rec.userId === "string" ? rec.userId : "";
        if (uId && p.organization?.name) {
          userOrgMap.set(uId, p.organization.name);
        }
      });

      data.comments.forEach((c) => {
        if (seenCommentIds.has(c.id)) return;
        seenCommentIds.add(c.id);
        const list = commentsMap.get(c.participantId) ?? [];
        list.push(c);
        commentsMap.set(c.participantId, list);
      });
    });

    commentsMap.forEach((list, pId) => {
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      commentsMap.set(pId, list);
    });

    return { cardItems: items, commentsByParticipant: commentsMap, userOrgLookup: userOrgMap };
  }, [competitionQueries, competitions]);

  const votedKeys = useMemo(() => {
    const set = new Set<string>();
    (myVotesQuery.data ?? []).forEach((v) => {
      if (v.voteType === "PRE_EVENT_SUPPORT" && v.participantId) {
        set.add(`${v.competitionId}:${v.participantId}`);
      }
    });
    Object.entries(localVotedKeys).forEach(([k, val]) => {
      if (val) set.add(k);
    });
    return set;
  }, [myVotesQuery.data, localVotedKeys]);

  // Check if current logged-in user is a registered visitor or participant of THIS event
  const isRegisteredForThisEvent = useMemo(() => {
    if (!session || !eventId) return false;
    const visiting = myEventsQuery.data?.visiting ?? [];
    const participating = myEventsQuery.data?.participating ?? [];
    const tickets = myTicketsQuery.data ?? [];

    const isVisitor = visiting.some(
      (v) => idOf(v.event) === eventId && v.ticketStatus !== "CANCELLED" && v.ticketStatus !== "REFUNDED",
    );
    const isParticipant = participating.some(
      (reg) => (idOf(reg.event) || idOf(reg.eventId)) === eventId && reg.status !== "CANCELLED",
    );
    const hasTicket = tickets.some(
      (t) =>
        (idOf(t.event) || idOf(t.eventId)) === eventId &&
        t.status !== "CANCELLED" &&
        t.status !== "REFUNDED",
    );
    return isVisitor || isParticipant || hasTicket;
  }, [session, eventId, myEventsQuery.data, myTicketsQuery.data]);

  const filteredCards = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return cardItems.filter((item) => {
      if (selectedCompetitionId !== "ALL" && item.competitionId !== selectedCompetitionId) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        item.participant.displayName,
        item.participant.username ?? "",
        item.participant.organization?.name ?? "",
        item.competition.name,
        item.participant.category?.name ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [cardItems, searchTerm, selectedCompetitionId]);

  const activeItem = useMemo(
    () => cardItems.find((item) => item.key === activeCardKey) ?? null,
    [activeCardKey, cardItems],
  );

  const activeOrgDetails = useMemo(() => {
    if (!activeItem?.participant.organization) return null;
    const orgId = activeItem.participant.organization.id;
    const matched = event?.organizations?.find((o) => o.id === orgId);
    return {
      id: orgId,
      name: matched?.name ?? activeItem.participant.organization.name,
      slug: matched?.slug ?? activeItem.participant.organization.slug,
      type: matched?.type ?? "ORGANIZATION",
      inviteCode: matched?.inviteCode ?? null,
    };
  }, [activeItem, event?.organizations]);

  const resolveCommentOrg = (comment: CommentItem) => {
    const rec = asRecord(comment);
    const authorRec = asRecord(comment.author);
    const directOrg = asRecord(rec.organization ?? rec.authorOrganization ?? authorRec.organization);
    if (typeof directOrg.name === "string" && directOrg.name) return directOrg.name;

    const fromParticipant = userOrgLookup.get(comment.authorUserId);
    if (fromParticipant) return fromParticipant;

    if (session && comment.authorUserId === session.user.id && event?.organizations?.length) {
      const userOrgIds = new Set(session.organizations.map((o) => o.organizationId ?? o.id).filter(Boolean));
      const matched = event.organizations.find((org) => userOrgIds.has(org.id));
      if (matched?.name) return matched.name;
    }

    return "Event Member";
  };

  const handleVoteClick = (item: ParticipantCardItem) => {
    setVoteNotice(null);
    if (!session) {
      setVoteNotice({
        tone: "info",
        text: "Please sign in or join this event as a Visitor to vote and support athletes.",
      });
      return;
    }
    if (votedKeys.has(item.key)) {
      return;
    }
    setVotingKey(item.key);
    supportVote.mutate(
      {
        eventId,
        competitionId: item.competitionId,
        participantId: item.participant.participantId,
        slug: event?.slug,
      },
      {
        onSuccess: () => {
          setLocalVotedKeys((prev) => ({ ...prev, [item.key]: true }));
        },
        onError: (err) => {
          setVoteNotice({
            tone: "error",
            text: errorMessage(err, "Unable to submit support vote right now."),
          });
        },
        onSettled: () => {
          setVotingKey((current) => (current === item.key ? null : current));
        },
      },
    );
  };

  if (eventQuery.isLoading) {
    return (
      <PublicLayout>
        <LoadingState />
      </PublicLayout>
    );
  }
  if (eventQuery.error || !event) {
    return (
      <PublicLayout>
        <ErrorState message={errorMessage(eventQuery.error, "Event not found.")} />
      </PublicLayout>
    );
  }

  const isLoadingParticipants = competitionQueries.some((q) => q.isLoading);
  const activeComments = activeItem ? (commentsByParticipant.get(activeItem.participant.participantId) ?? []) : [];
  const pricings = event.pricings ?? [];
  const organizations = event.organizations ?? [];

  return (
    <PublicLayout>
      <div className="page" style={{ maxWidth: "100%" }}>
        <nav className="breadcrumb-nav" aria-label="Breadcrumb">
          <Link to="/">
            <ArrowLeft size={14} aria-hidden="true" /> Events
          </Link>
          <ChevronRight size={14} aria-hidden="true" />
          <span>{event.name}</span>
        </nav>

        {/* Requirement 1 & 2: Event details in heading WITH Join button; price hidden until Join clicked */}
        <header className="event-hero-banner">
          <div className="event-hero-info">
            <div className="row-actions" style={{ justifyContent: "flex-start" }}>
              <StatusBadge tone={eventStatusTone(event.status)}>
                {event.status === "LIVE" && <span className="live-dot" aria-hidden="true" />}
                {event.status === "PUBLISHED" ? "OPEN / UPCOMING" : event.status}
              </StatusBadge>
              <StatusBadge tone="info">{event.type ?? "FITNESS"}</StatusBadge>
              <StatusBadge tone="warning">
                <Trophy size={12} aria-hidden="true" /> {competitions.length} Competition
                {competitions.length === 1 ? "" : "s"}
              </StatusBadge>
              <StatusBadge tone="neutral">
                <Users size={12} aria-hidden="true" /> {cardItems.length} Athlete Entry
                {cardItems.length === 1 ? "" : "ies"}
              </StatusBadge>
            </div>

            <h1>{event.name}</h1>

            {event.description && <p className="event-hero-desc">{event.description}</p>}

            <div className="event-meta-chips">
              <span className="meta-chip">
                <CalendarDays size={15} aria-hidden="true" />
                {formatDateTime(event.startAt)} — {formatDateTime(event.endAt)}
              </span>
              <span className="meta-chip tone-coral">
                <MapPin size={15} aria-hidden="true" />
                {venueString(event)}
              </span>
              <span className="meta-chip tone-blue">
                <Building2 size={15} aria-hidden="true" />
                {organizations.length} Partner Gym{organizations.length === 1 ? "" : "s"}
              </span>
            </div>
          </div>

          <div className="event-hero-cta">
            <span className="event-hero-cta-label">Compete or watch live</span>
            <Button type="button" className="button-join-cta" onClick={() => setJoinModalOpen(true)}>
              <Ticket size={16} aria-hidden="true" /> Join Event
            </Button>
            <span className="muted" style={{ fontSize: 11.5, textAlign: "right" }}>
              View entry fees &amp; partner gyms
            </span>
          </div>
        </header>

        {/* Requirement 3: Directly show Participant Cards instead of competition cards */}
        <section aria-labelledby="athletes-section-heading" style={{ display: "grid", gap: 16 }}>
          <div className="panel-heading" style={{ flexWrap: "wrap", alignItems: "flex-end" }}>
            <div>
              <p className="eyebrow">Event Roster &amp; Fan Support</p>
              <h2 id="athletes-section-heading" style={{ margin: "4px 0 0", font: "800 32px/1 'Barlow Condensed'", textTransform: "uppercase" }}>
                Participating Athletes ({filteredCards.length})
              </h2>
            </div>
            {!session && (
              <div className="row-actions">
                <Link className="button secondary" to="/login">
                  Sign in to Vote &amp; Comment
                </Link>
              </div>
            )}
          </div>

          {competitions.length > 0 && (
            <div className="event-toolbar">
              <div className="filter-pills" role="tablist" aria-label="Filter athletes by competition">
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedCompetitionId === "ALL"}
                  className={`filter-pill ${selectedCompetitionId === "ALL" ? "active" : ""}`}
                  onClick={() => setSelectedCompetitionId("ALL")}
                >
                  All Competitions ({cardItems.length})
                </button>
                {competitions.map((comp) => {
                  const cId = idOf(comp);
                  const count = cardItems.filter((item) => item.competitionId === cId).length;
                  return (
                    <button
                      type="button"
                      role="tab"
                      key={cId}
                      aria-selected={selectedCompetitionId === cId}
                      className={`filter-pill ${selectedCompetitionId === cId ? "active" : ""}`}
                      onClick={() => setSelectedCompetitionId(cId)}
                    >
                      {comp.name} ({count})
                    </button>
                  );
                })}
              </div>

              <label className="toolbar-search">
                <Search size={15} aria-hidden="true" />
                <input
                  type="search"
                  aria-label="Search athletes or organizations"
                  placeholder="Search athlete, @username, gym…"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </label>
            </div>
          )}

          {voteNotice && (
            <div
              className={`panel ${voteNotice.tone === "error" ? "" : ""}`}
              role={voteNotice.tone === "error" ? "alert" : "status"}
              style={{
                padding: "12px 16px",
                borderColor: voteNotice.tone === "error" ? "#ff554e88" : "#60a5fa66",
                background: voteNotice.tone === "error" ? "#281517" : "#132236",
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
              }}
            >
              <span style={{ fontSize: 13.5, display: "inline-flex", alignItems: "center", gap: 8 }}>
                <Info size={16} aria-hidden="true" />
                {voteNotice.text}
              </span>
              {!session && (
                <div className="row-actions">
                  <Link className="button secondary" to="/login">
                    Sign in
                  </Link>
                  <Button type="button" onClick={() => setJoinModalOpen(true)}>
                    Join Event
                  </Button>
                </div>
              )}
            </div>
          )}

          {isLoadingParticipants && cardItems.length === 0 ? (
            <LoadingState message="Loading participating athletes…" />
          ) : filteredCards.length > 0 ? (
            <div className="participant-card-grid">
              {filteredCards.map((item) => {
                const { participant: p, competition } = item;
                const isVoted = votedKeys.has(item.key);
                const pComments = commentsByParticipant.get(p.participantId) ?? [];
                const displayVotes = p.supportCount;

                return (
                  <article className="participant-card" key={item.key}>
                    <Dumbbell className="card-bg-icon" aria-hidden="true" />
                    <div className="participant-card-avatar-wrap">
                      <Avatar src={p.avatarUrl} name={p.displayName} size="lg" />
                      <div>
                        <h3 className="participant-card-name">
                          <button
                            type="button"
                            onClick={() => setActiveCardKey(item.key)}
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
                      <StatusBadge tone="info">
                        <Trophy size={11} aria-hidden="true" />
                        {competition.name}
                        {p.category ? ` · ${p.category.name}` : ""}
                      </StatusBadge>
                      {p.result?.rank ? (
                        <StatusBadge tone="success">Rank #{p.result.rank}</StatusBadge>
                      ) : null}
                    </div>

                    <div className="participant-card-stats">
                      <span>{p.age ? `${p.age} yrs` : "Age —"}</span>
                      <span aria-hidden="true">·</span>
                      <span>{p.weight !== null && p.weight !== undefined ? `${p.weight} kg` : "Weight —"}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        <b>{displayVotes}</b> Votes
                      </span>
                      {p.result?.score !== undefined && p.result?.score !== null && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            Score <b>{p.result.score}</b>
                          </span>
                        </>
                      )}
                    </div>

                    <p className="participant-card-bio">
                      {p.bio?.trim() || `Registered athlete representing ${p.organization?.name ?? "the league"} in ${competition.name}.`}
                    </p>

                    <div className="participant-card-actions">
                      <Button
                        type="button"
                        className={`vote-btn ${isVoted ? "voted" : ""}`}
                        aria-pressed={isVoted}
                        disabled={votingKey === item.key}
                        onClick={() => handleVoteClick(item)}
                      >
                        <Heart
                          size={15}
                          fill={isVoted ? "currentColor" : "none"}
                          aria-hidden="true"
                        />
                        {isVoted ? `Liked (${displayVotes})` : `Vote (${displayVotes})`}
                      </Button>

                      <Button
                        type="button"
                        className="comment-btn"
                        onClick={() => {
                          setCommentBody("");
                          postComment.reset();
                          setActiveCardKey(item.key);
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
            <div className="feedback" role="status">
              <span>
                {competitions.length === 0
                  ? "No competitions or athletes have been published for this event yet."
                  : "No athletes matched your filter."}
              </span>
            </div>
          )}
        </section>
      </div>

      {/* Requirement 2: Join & Pricing Modal (Pricing shown ONLY when Join button is clicked) */}
      <Modal
        open={joinModalOpen}
        onClose={() => setJoinModalOpen(false)}
        title={`Join ${event.name}`}
        eyebrow="Event Pricing & Partner Gyms"
        size="lg"
      >
        <div className="modal-section-card">
          <div className="panel-heading" style={{ alignItems: "center" }}>
            <div>
              <p className="eyebrow">Active Fees</p>
              <h3 style={{ margin: "4px 0 0", font: "800 22px/1 'Barlow Condensed'", textTransform: "uppercase" }}>
                Event Pricing
              </h3>
            </div>
            <StatusBadge tone="warning">Transparent Server Rates</StatusBadge>
          </div>

          {pricings.length ? (
            <div className="pricing-cards-grid">
              {pricings.map((p) => (
                <div className="pricing-tile" key={idOf(p)}>
                  <span>{p.chargeType.replace(/_/g, " ")}</span>
                  <strong>{formatCurrency(p.amount, p.currency)}</strong>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted">Pricing has not been published for this event yet.</p>
          )}
        </div>

        <div className="modal-section-card">
          <div>
            <p className="eyebrow">Step 1 · Choose Your Gym or Club</p>
            <h3 style={{ margin: "4px 0 0", font: "800 22px/1 'Barlow Condensed'", textTransform: "uppercase" }}>
              Partner Organizations
            </h3>
            <p className="muted" style={{ marginTop: 4 }}>
              Register as a <b>Participant</b> (athlete) or <b>Visitor</b> (spectator pass &amp; voting) through any
              approved partner organization below.
            </p>
          </div>

          {organizations.length ? (
            <div style={{ display: "grid", gap: 10 }}>
              {organizations.map((org) => (
                <div className="org-join-row" key={org.id}>
                  <div>
                    <div className="row-actions" style={{ justifyContent: "flex-start", gap: 8 }}>
                      <h4>{org.name}</h4>
                      <StatusBadge tone="warning">{org.type}</StatusBadge>
                    </div>
                    <p>{org.inviteCode ? `Invite Code: ${org.inviteCode}` : `Slug: ${org.slug}`}</p>
                  </div>
                  <Link
                    className="button"
                    to={`/join/${encodeURIComponent(org.inviteCode ?? org.slug)}?eventId=${encodeURIComponent(eventId)}`}
                  >
                    <QrCode size={14} aria-hidden="true" /> Join Now
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted">No approved partner organizations listed yet.</p>
          )}

          <form
            className="form-grid"
            style={{ marginTop: 6, paddingTop: 12, borderTop: "1px solid #2b323d" }}
            onSubmit={(e) => {
              e.preventDefault();
              const clean = manualOrgCode.trim();
              if (clean) {
                navigate(`/join/${encodeURIComponent(clean)}?eventId=${encodeURIComponent(eventId)}`);
              }
            }}
          >
            <label>
              Have another gym invite code?
              <input
                value={manualOrgCode}
                onChange={(e) => setManualOrgCode(e.target.value)}
                placeholder="Enter organization code or slug"
                required
              />
            </label>
            <Button type="submit" className="secondary" style={{ alignSelf: "end" }}>
              Continue <ArrowRight size={14} aria-hidden="true" />
            </Button>
          </form>
        </div>
      </Modal>

      {/* Requirement 5, 6, 7: Participant Extended Details, Org Details & Comments Modal */}
      <Modal
        open={Boolean(activeItem)}
        onClose={() => setActiveCardKey(null)}
        title={activeItem?.participant.displayName ?? "Athlete"}
        eyebrow={activeItem ? `${activeItem.competition.name} · Athlete Details & Comments` : undefined}
        size="lg"
      >
        {activeItem && (
          <>
            {/* Extended Participant Details */}
            <div className="modal-section-card">
              <div className="modal-profile-hero">
                <Avatar src={activeItem.participant.avatarUrl} name={activeItem.participant.displayName} size="xl" />
                <div className="modal-profile-meta">
                  <div className="row-actions" style={{ justifyContent: "flex-start" }}>
                    <StatusBadge tone="info">{activeItem.competition.name}</StatusBadge>
                    {activeItem.participant.category && (
                      <StatusBadge tone="neutral">{activeItem.participant.category.name}</StatusBadge>
                    )}
                    {activeItem.participant.result?.rank && (
                      <StatusBadge tone="success">Rank #{activeItem.participant.result.rank}</StatusBadge>
                    )}
                  </div>
                  <h3>{activeItem.participant.displayName}</h3>
                  {activeItem.participant.username && (
                    <span className="participant-card-username">@{activeItem.participant.username}</span>
                  )}
                  <p className="muted">
                    {activeItem.participant.bio?.trim() || "No athlete bio provided yet."}
                  </p>
                </div>
                <div style={{ display: "grid", gap: 8 }}>
                  <Button
                    type="button"
                    className={`vote-btn ${votedKeys.has(activeItem.key) ? "voted" : ""}`}
                    aria-pressed={votedKeys.has(activeItem.key)}
                    disabled={votingKey === activeItem.key}
                    onClick={() => handleVoteClick(activeItem)}
                  >
                    <Heart
                      size={15}
                      fill={votedKeys.has(activeItem.key) ? "currentColor" : "none"}
                      aria-hidden="true"
                    />
                    {votedKeys.has(activeItem.key)
                      ? `Liked (${activeItem.participant.supportCount})`
                      : `Vote (${activeItem.participant.supportCount})`}
                  </Button>
                  <Link className="button secondary" to={`/athletes/${activeItem.participant.participantId}`}>
                    <ExternalLink size={14} aria-hidden="true" /> Full Profile
                  </Link>
                </div>
              </div>

              <div className="detail-kv-grid">
                <div className="detail-kv">
                  <span>Age</span>
                  <strong>{activeItem.participant.age ? `${activeItem.participant.age} yrs` : "—"}</strong>
                </div>
                <div className="detail-kv">
                  <span>Weight</span>
                  <strong>
                    {activeItem.participant.weight !== null && activeItem.participant.weight !== undefined
                      ? `${activeItem.participant.weight} kg`
                      : "—"}
                  </strong>
                </div>
                <div className="detail-kv">
                  <span>Support Votes</span>
                  <strong>{activeItem.participant.supportCount}</strong>
                </div>
                <div className="detail-kv">
                  <span>Score / Result</span>
                  <strong>
                    {activeItem.participant.result?.score !== undefined && activeItem.participant.result?.score !== null
                      ? `${activeItem.participant.result.score}${activeItem.participant.result.performance ? ` (${activeItem.participant.result.performance})` : ""}`
                      : "Pending"}
                  </strong>
                </div>
              </div>
            </div>

            {/* Extended Organization Details */}
            <div className="modal-section-card">
              <div className="panel-heading" style={{ alignItems: "center" }}>
                <div>
                  <p className="eyebrow">Representing Organization</p>
                  <h4 style={{ margin: "4px 0 0", font: "800 22px/1 'Barlow Condensed'", textTransform: "uppercase" }}>
                    {activeOrgDetails ? activeOrgDetails.name : "Independent Athlete"}
                  </h4>
                </div>
                {activeOrgDetails && <StatusBadge tone="warning">{activeOrgDetails.type}</StatusBadge>}
              </div>
              {activeOrgDetails ? (
                <div className="org-join-row">
                  <div>
                    <p style={{ margin: 0, fontSize: 13, color: "#e4d8d6" }}>
                      Slug: <code>{activeOrgDetails.slug}</code>
                      {activeOrgDetails.inviteCode ? (
                        <>
                          {" "}
                          · Invite Code: <code>{activeOrgDetails.inviteCode}</code>
                        </>
                      ) : null}
                    </p>
                  </div>
                  <Link
                    className="button secondary"
                    to={`/join/${encodeURIComponent(activeOrgDetails.inviteCode ?? activeOrgDetails.slug)}?eventId=${encodeURIComponent(eventId)}`}
                  >
                    <QrCode size={14} aria-hidden="true" /> Join via {activeOrgDetails.name}
                  </Link>
                </div>
              ) : (
                <p className="muted">This athlete is competing independently without a linked organization.</p>
              )}
            </div>

            {/* Comments Section (Requirement 6 & 7) */}
            <div className="modal-section-card">
              <div className="panel-heading" style={{ alignItems: "center" }}>
                <div>
                  <p className="eyebrow">Community Cheer Wall</p>
                  <h4 style={{ margin: "4px 0 0", font: "800 22px/1 'Barlow Condensed'", textTransform: "uppercase" }}>
                    Comments ({activeComments.length})
                  </h4>
                </div>
              </div>

              {/* Requirement 7: Only registered visitor or participant of THIS event can submit */}
              {session ? (
                myEventsQuery.isLoading || myTicketsQuery.isLoading ? (
                  <p className="muted">Verifying your registration for {event.name}…</p>
                ) : isRegisteredForThisEvent ? (
                  <form
                    className="form-grid"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const trimmed = commentBody.trim();
                      if (!trimmed) return;
                      postComment.mutate(
                        {
                          eventId,
                          competitionId: activeItem.competitionId,
                          participantId: activeItem.participant.participantId,
                          body: trimmed,
                          slug: event.slug,
                        },
                        { onSuccess: () => setCommentBody("") },
                      );
                    }}
                  >
                    <label>
                      Write encouragement for {activeItem.participant.displayName}
                      <textarea
                        rows={2}
                        maxLength={1000}
                        value={commentBody}
                        onChange={(e) => setCommentBody(e.target.value)}
                        placeholder="Share a cheer, shoutout, or feedback…"
                        required
                      />
                    </label>
                    {postComment.error && (
                      <p className="field-error" role="alert">
                        {errorMessage(postComment.error)}
                      </p>
                    )}
                    <div className="form-actions">
                      <Button type="submit" disabled={postComment.isPending || !commentBody.trim()}>
                        <MessageSquare size={14} aria-hidden="true" />
                        {postComment.isPending ? "Posting…" : "Post Comment"}
                      </Button>
                    </div>
                  </form>
                ) : (
                  <div
                    className="org-join-row"
                    style={{ borderColor: "#fbbd4555", background: "#231d12", flexWrap: "wrap" }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <Lock size={16} color="#fbbd45" aria-hidden="true" />
                      <p style={{ margin: 0, color: "#fde6b0", fontSize: 13 }}>
                        Only registered visitors or participants of <b>{event.name}</b> can submit comments.
                      </p>
                    </div>
                    <Button
                      type="button"
                      onClick={() => {
                        setActiveCardKey(null);
                        setJoinModalOpen(true);
                      }}
                    >
                      Join This Event
                    </Button>
                  </div>
                )
              ) : (
                <div
                  className="org-join-row"
                  style={{ borderColor: "#60a5fa55", background: "#121f31", flexWrap: "wrap" }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <Lock size={16} color="#60a5fa" aria-hidden="true" />
                    <p style={{ margin: 0, color: "#dbeafe", fontSize: 13 }}>
                      Sign in as a registered visitor or participant of <b>{event.name}</b> to post a comment.
                    </p>
                  </div>
                  <div className="row-actions">
                    <Link className="button secondary" to="/login">
                      Sign In
                    </Link>
                    <Button
                      type="button"
                      onClick={() => {
                        setActiveCardKey(null);
                        setJoinModalOpen(true);
                      }}
                    >
                      Join Event
                    </Button>
                  </div>
                </div>
              )}

              {/* All Comments with Username, Organization & Time */}
              {activeComments.length > 0 ? (
                <div className="comment-list">
                  {activeComments.map((c) => {
                    const authorName = c.author?.name ?? "Member";
                    const authorUsername = c.author?.username;
                    const orgLabel = resolveCommentOrg(c);
                    return (
                      <article className="comment-card" key={c.id}>
                        <div className="comment-card-head">
                          <div className="comment-author-meta">
                            <strong>{authorName}</strong>
                            {authorUsername && <code>@{authorUsername}</code>}
                            <StatusBadge tone="warning">
                              <Building2 size={10} aria-hidden="true" /> {orgLabel}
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
                <p className="muted">No comments for {activeItem.participant.displayName} yet. Be the first to cheer!</p>
              )}
            </div>
          </>
        )}
      </Modal>
    </PublicLayout>
  );
}
