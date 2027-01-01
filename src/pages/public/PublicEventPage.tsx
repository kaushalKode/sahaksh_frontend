import { useQueries, useQuery } from "@tanstack/react-query";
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
  Images,
  Lock,
  MapPin,
  MessageSquare,
  QrCode,
  Search,
  Share2,
  Star,
  Ticket,
  Trophy,
  Users,
} from "../../components/LeagueIcons";
import { Link, useNavigate, useParams } from "react-router-dom";
import { PublicLayout } from "../../components/PublicLayout";

import sahakshLogo from "../../assets/sahaksh-league-logo.png";
import { EventMediaGallery } from "../../components/EventMediaGallery";
import { PublicSocialLinks } from "../../components/PublicSocialLinks";
import { Avatar, Button, ErrorState, LoadingState, Modal, StatusBadge } from "../../components/ui";
import { useAuth } from "../../features/auth/AuthProvider";
import { isEventAdmin, isOrgAdmin, isOwner } from "../../features/auth/permissions";
import {
  useMyEvents,
  useMyTickets,
  useMyVotes,
  usePostComment,
  usePublicEvent,
  usePublicLeaderboard,
  usePublicOrganization,
  useSupportVote,
  useLiveVote,
} from "../../features/events/hooks";
import { eventsApi } from "../../services/api/events";
import { organizationsApi } from "../../services/api/organizations";
import type { CommentItem, Competition, PublicCompetitionParticipant, PublicCompetitionViewResponse } from "../../types/api";
import {
  asRecord,
  errorMessage,
  formatCurrency,
  formatDateTime,
  formatScore,
  formatWeightRange,
  idOf,
  weighInStatusLabel,
} from "../../utils/format";
import { COMMENT_CHAR_LIMIT, charCount, limitChars } from "../../utils/textLimits";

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
  const publicLeaderboard = usePublicLeaderboard(slug);
  const myVotesQuery = useMyVotes(Boolean(session));
  const myEventsQuery = useMyEvents(Boolean(session));
  const myTicketsQuery = useMyTickets(Boolean(session));

  const supportVote = useSupportVote();
  const liveVote = useLiveVote();
  const postComment = usePostComment();

  const [selectedCompetitionId, setSelectedCompetitionId] = useState<string>("ALL");
  const [liveCompetitionId, setLiveCompetitionId] = useState("");
  const [selectedCategoryName, setSelectedCategoryName] = useState<string>("ALL");
  const [selectedGymName, setSelectedGymName] = useState<string>("ALL");
  const [groupByCategory, setGroupByCategory] = useState<boolean>(true);
  const [collapsedCategoryGroups, setCollapsedCategoryGroups] = useState<Record<string, boolean>>({});
  const [searchTerm, setSearchTerm] = useState("");
  const [joinModalOpen, setJoinModalOpen] = useState(false);
  const [manualOrgCode, setManualOrgCode] = useState("");
  const [activeCardKey, setActiveCardKey] = useState<string | null>(null);
  const [commentBody, setCommentBody] = useState("");
  const [localVotedKeys, setLocalVotedKeys] = useState<Record<string, boolean>>({});
  const [votingKey, setVotingKey] = useState<string | null>(null);
  const [liveScores, setLiveScores] = useState<Record<string, number>>({});
  const [liveVotingKey, setLiveVotingKey] = useState<string | null>(null);
  const [voteNotice, setVoteNotice] = useState<{ tone: "error" | "info"; text: string } | null>(null);
  const [voteNoticeKey, setVoteNoticeKey] = useState<string | null>(null);
  const [photosOpen, setPhotosOpen] = useState(false);
  const [gymScorecardOpen, setGymScorecardOpen] = useState(false);
  const [activeGymName, setActiveGymName] = useState<string | null>(null);
  const [participantScorecardOpen, setParticipantScorecardOpen] = useState(false);
  const fullScorecardOpen = participantScorecardOpen;
  const setFullScorecardOpen = setParticipantScorecardOpen;
  const [filtersOpen, setFiltersOpen] = useState(false);

  const event = eventQuery.data;
  const eventId = idOf(event);
  const competitions = event?.competitions ?? [];
  const hasEventStaffAccess = Boolean(
    session &&
      (isOwner(session) ||
        isEventAdmin(session, eventId) ||
        (event?.organizations ?? []).some((organization) => isOrgAdmin(session, organization.id))),
  );
  const canModerateEventMedia = Boolean(session && (isOwner(session) || isEventAdmin(session, eventId)));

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

  // The public event response may only contain a gym's name/slug. Resolve the
  // public organization record as a fallback so its uploaded logo is also
  // available to the gym leaderboard.
  const organizationSlugs = useMemo(
    () => {
      const slugs = new Set<string>();
      (event?.organizations ?? []).forEach((organization) => {
        if (organization.slug) slugs.add(organization.slug);
        if (organization.inviteCode) slugs.add(organization.inviteCode);
        if (organization.id) slugs.add(organization.id);
      });
      competitionQueries.forEach((query) => {
        query.data?.participants.forEach((participant) => {
          if (participant.organization?.slug) slugs.add(participant.organization.slug);
          if (participant.organization?.id) slugs.add(participant.organization.id);
        });
      });
      return Array.from(slugs);
    },
    [event?.organizations, competitionQueries],
  );
  const organizationQueries = useQueries({
    queries: organizationSlugs.map((organizationSlug) => ({
      queryKey: ["public", "organizations", organizationSlug] as const,
      queryFn: ({ signal }: { signal: AbortSignal }) => eventsApi.publicOrganization(organizationSlug, signal),
      enabled: Boolean(organizationSlug),
    })),
  });
  const authenticatedOrganizationsQuery = useQuery({
    queryKey: ["organizations"],
    queryFn: ({ signal }) => organizationsApi.list(signal),
    enabled: Boolean(session),
  });
  const publicOrganizationLogoBySlug = useMemo(() => {
    const logos = new Map<string, string>();
    organizationQueries.forEach((query, index) => {
      const organization = query.data?.organization;
      const logoUrl = organization?.logoUrl;
      if (organization && typeof logoUrl === "string" && logoUrl.trim()) {
        logos.set(organizationSlugs[index], logoUrl);
        if (organization.slug) logos.set(organization.slug, logoUrl);
        if (organization.id) logos.set(organization.id, logoUrl);
        if (organization.inviteCode) logos.set(organization.inviteCode, logoUrl);
      }
    });
    (authenticatedOrganizationsQuery.data ?? []).forEach((organization) => {
      if (typeof organization.logoUrl === "string" && organization.logoUrl.trim()) {
        logos.set(organization.slug, organization.logoUrl);
      }
    });
    return logos;
  }, [organizationQueries, organizationSlugs, authenticatedOrganizationsQuery.data]);

  const publicOrganizationByKey = useMemo(() => {
    const organizations = new Map<string, NonNullable<(typeof organizationQueries)[number]["data"]>["organization"]>();
    organizationQueries.forEach((query) => {
      const organization = query.data?.organization;
      if (!organization) return;
      organizations.set(organization.id, organization);
      organizations.set(organization.slug, organization);
      if (organization.inviteCode) organizations.set(organization.inviteCode, organization);
    });
    return organizations;
  }, [organizationQueries]);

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

  // Keep the scorecard useful before official results are published. The public
  // leaderboard may expose aggregate live scores, while myVotes contains the
  // current user's latest score; both should be reflected in the athlete rows.
  const liveScoreByParticipant = useMemo(() => {
    const scores = new Map<string, number>();
    (myVotesQuery.data ?? []).forEach((vote) => {
      if (vote.voteType !== "LIVE_SCORE" || !vote.participantId || !Number.isFinite(vote.voteValue)) return;
      scores.set(`${vote.competitionId}:${vote.participantId}`, vote.voteValue);
    });
    (publicLeaderboard.data?.liveAudienceScores ?? []).forEach((entry) => {
      const record = asRecord(entry);
      const participantRecord = asRecord(record.participant);
      const participantId =
        (typeof record.participantId === "string" && record.participantId) ||
        (typeof participantRecord.id === "string" && participantRecord.id) ||
        (typeof participantRecord.participantId === "string" && participantRecord.participantId) ||
        "";
      const competitionRecord = asRecord(record.competition);
      const competitionId =
        (typeof record.competitionId === "string" && record.competitionId) ||
        (typeof competitionRecord.id === "string" && competitionRecord.id) ||
        "";
      const value = Number(record.average ?? record.avg ?? record.score ?? record.voteValue);
      if (participantId && Number.isFinite(value)) {
        scores.set(competitionId ? `${competitionId}:${participantId}` : participantId, value);
      }
    });
    return scores;
  }, [myVotesQuery.data, publicLeaderboard.data?.liveAudienceScores]);

  const liveScoreFor = (item: ParticipantCardItem) =>
    liveScores[item.key] ?? liveScoreByParticipant.get(item.key) ?? liveScoreByParticipant.get(item.participant.participantId) ?? null;

  const liveStatsByParticipant = useMemo(() => {
    const stats = new Map<string, { totalVotes: number; totalScore: number }>();
    (publicLeaderboard.data?.liveAudienceScores ?? []).forEach((entry) => {
      const record = asRecord(entry);
      const participantId = typeof record.participantId === "string" ? record.participantId : "";
      const count = Number(record.count);
      const average = Number(record.average ?? record.avg ?? record.score);
      if (!participantId || !Number.isFinite(count) || !Number.isFinite(average)) return;
      const current = stats.get(participantId) ?? { totalVotes: 0, totalScore: 0 };
      current.totalVotes += count;
      current.totalScore += average * count;
      stats.set(participantId, current);
    });
    return stats;
  }, [publicLeaderboard.data?.liveAudienceScores]);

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

  const categoryOptions = useMemo(() => {
    const map = new Map<string, string>();
    cardItems.forEach((item) => {
      if (selectedCompetitionId !== "ALL" && item.competitionId !== selectedCompetitionId) return;
      const cat = item.participant.category;
      if (cat?.name) {
        map.set(cat.name, formatWeightRange(cat));
      }
    });
    return Array.from(map.entries()).map(([name, range]) => ({ name, range }));
  }, [cardItems, selectedCompetitionId]);

  const gymOptions = useMemo(
    () => Array.from(new Set(cardItems.map((item) => item.participant.organization?.name ?? "Independent"))).sort(),
    [cardItems],
  );

  const filteredCards = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return cardItems.filter((item) => {
      if (selectedCompetitionId !== "ALL" && item.competitionId !== selectedCompetitionId) {
        return false;
      }
      if (selectedGymName !== "ALL" && (item.participant.organization?.name ?? "Independent") !== selectedGymName) {
        return false;
      }
      if (selectedCategoryName !== "ALL") {
        if (selectedCategoryName === "__UNCATEGORIZED__") {
          if (item.participant.category?.name) return false;
        } else if (item.participant.category?.name !== selectedCategoryName) {
          return false;
        }
      }
      if (!q) return true;
      const haystack = [
        item.participant.displayName,
        item.participant.username ?? "",
        item.participant.organization?.name ?? "",
        item.competition.name,
        item.participant.category?.name ?? "",
        weighInStatusLabel(item.participant.weighInStatus),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [cardItems, searchTerm, selectedCategoryName, selectedCompetitionId, selectedGymName]);

  const groupedCards = useMemo(() => {
    const groups = new Map<string, {
      competitionName: string;
      categories: Map<string, { label: string; range: string; items: ParticipantCardItem[] }>;
    }>();
    filteredCards.forEach((item) => {
      const cat = item.participant.category;
      const competition = groups.get(item.competitionId) ?? {
        competitionName: item.competition.name,
        categories: new Map(),
      };
      const categoryKey = cat ? idOf(cat) || cat.name : "__UNCATEGORIZED__";
      const existing = competition.categories.get(categoryKey) ?? {
        label: cat?.name ?? "Uncategorized / Open",
        range: cat ? formatWeightRange(cat) : "No weight bracket",
        items: [],
      };
      existing.items.push(item);
      competition.categories.set(categoryKey, existing);
      groups.set(item.competitionId, competition);
    });
    return Array.from(groups.entries()).map(([competitionId, group]) => ({
      competitionId,
      competitionName: group.competitionName,
      categories: Array.from(group.categories.entries()).map(([key, category]) => ({ key, ...category })),
    }));
  }, [filteredCards]);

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

  const activeParticipantItems = useMemo(
    () => (activeItem ? cardItems.filter((item) => item.participant.participantId === activeItem.participant.participantId) : []),
    [activeItem, cardItems],
  );

  const scorecardRows = useMemo(() => {
    const rows = [...cardItems].sort((a, b) => (a.participant.result?.rank ?? 999) - (b.participant.result?.rank ?? 999) || b.participant.supportCount - a.participant.supportCount);
    return rows;
  }, [cardItems]);

  const gymScorecard = useMemo(() => {
    const gyms = new Map<string, { name: string; groupType?: string; organizationId?: string; slug?: string; logoUrl?: string | null; participants: number; gold: number; silver: number; bronze: number; score: number }>();
    scorecardRows.forEach(({ participant }) => {
      if (!participant.organization?.name) return;
      const name = participant.organization.name;
      const organization = event?.organizations?.find((item) => item.name === name);
      // Depending on which public endpoint supplied the row, the logo can be
      // flattened or nested under the populated organization object.
      const eventOrganizationRecord = asRecord(organization);
      const participantOrganizationRecord = asRecord(participant.organization);
      const eventOrganizationDetails = asRecord(eventOrganizationRecord.organization);
      const participantOrganizationDetails = asRecord(participantOrganizationRecord.organization);
      const logoCandidates = [
        eventOrganizationRecord.logoUrl,
        eventOrganizationRecord.logo,
        eventOrganizationDetails.logoUrl,
        eventOrganizationDetails.logo,
        participantOrganizationRecord.logoUrl,
        participantOrganizationRecord.logo,
        participantOrganizationDetails.logoUrl,
        participantOrganizationDetails.logo,
        organization?.slug ? publicOrganizationLogoBySlug.get(organization.slug) : undefined,
        participant.organization?.slug ? publicOrganizationLogoBySlug.get(participant.organization.slug) : undefined,
      ];

      const logoUrl = logoCandidates.find((value): value is string => typeof value === "string" && value.trim().length > 0) ?? null;
      const organizationKey = organization?.id ?? participant.organization?.id ?? name;
      const current = gyms.get(organizationKey) ?? {
        name,
        organizationId: organization?.id ?? participant.organization?.id,
        slug: organization?.slug ?? participant.organization?.slug,
        logoUrl,
        participants: 0,
        gold: 0,
        silver: 0,
        bronze: 0,
        score: 0,
      };
      if (!current.logoUrl) current.logoUrl = logoUrl;
      current.participants += 1;
      const rank = participant.result?.rank;
      if (rank === 1) current.gold += 1;
      if (rank === 2) current.silver += 1;
      if (rank === 3) current.bronze += 1;
      current.score += participant.result?.score ?? 0;
      gyms.set(organizationKey, current);
    });
    (publicLeaderboard.data?.gymLeaderboard ?? []).filter((row) => row.groupType === "USER_REFERRAL").forEach((row) => {
      const key = `referral:${row.referrerUserId ?? row.name}`;
      gyms.set(key, {
        name: row.name,
        groupType: "USER_REFERRAL",
        participants: Number(row.participants ?? 0),
        gold: Number(row.gold ?? 0),
        silver: Number(row.silver ?? 0),
        bronze: Number(row.bronze ?? 0),
        score: Number(row.score ?? row.points ?? 0),
      });
    });
    return [...gyms.values()].sort((a, b) => b.gold - a.gold || b.silver - a.silver || b.bronze - a.bronze || b.score - a.score);
  }, [scorecardRows, event?.organizations, publicOrganizationLogoBySlug, publicLeaderboard.data?.gymLeaderboard]);

  const activeGym = useMemo(
    () => gymScorecard.find((gym) => gym.name === activeGymName) ?? null,
    [activeGymName, gymScorecard],
  );

  const activeGymRows = useMemo(
    () => (activeGym ? scorecardRows.filter((item) => (item.participant.organization?.name ?? "Independent") === activeGym.name) : []),
    [activeGym, scorecardRows],
  );

  const activeGymCategoryRankings = useMemo(() => {
    const groups = new Map<string, { name: string; participants: number; bestRank: number | null; medals: number }>();
    activeGymRows.forEach((item) => {
      const name = item.participant.category?.name ?? "Uncategorized / Open";
      const current = groups.get(name) ?? { name, participants: 0, bestRank: null, medals: 0 };
      current.participants += 1;
      const rank = item.participant.result?.rank;
      if (typeof rank === "number") current.bestRank = current.bestRank === null ? rank : Math.min(current.bestRank, rank);
      if (rank && rank <= 3) current.medals += 1;
      groups.set(name, current);
    });
    return [...groups.values()].sort((a, b) => (a.bestRank ?? 999) - (b.bestRank ?? 999) || a.name.localeCompare(b.name));
  }, [activeGymRows]);

  const activeGymOrganization = useMemo(() => {
    if (!activeGym) return null;
    return (
      (activeGym.organizationId ? publicOrganizationByKey.get(activeGym.organizationId) : undefined) ??
      (activeGym.slug ? publicOrganizationByKey.get(activeGym.slug) : undefined) ??
      null
    );
  }, [activeGym, publicOrganizationByKey]);

  const activeGymOverallRank = activeGym ? gymScorecard.findIndex((gym) => gym.name === activeGym.name) + 1 : null;
  const activeGymParticipantCount = new Set(activeGymRows.map((item) => item.participant.participantId)).size;
  const activeGymMapEmbedUrl = activeGymOrganization?.googleMapsUrl?.includes("/embed")
    ? activeGymOrganization.googleMapsUrl
    : activeGymOrganization?.address
      ? `https://www.google.com/maps?q=${encodeURIComponent(activeGymOrganization.address)}&output=embed`
      : null;

  const publicResultRows = useMemo(() => {
    const entriesById = new Map((publicLeaderboard.data?.entries ?? []).map((entry) => [idOf(entry), entry]));
    return (publicLeaderboard.data?.results ?? [])
      .map((result) => {
        const reference = result.registrationCompetitionId;
        const registrationEntry = typeof reference === "object" ? reference : entriesById.get(String(reference));
        return registrationEntry ? { result, registrationEntry } : null;
      })
      .filter((row): row is NonNullable<typeof row> => Boolean(row));
  }, [publicLeaderboard.data]);

  const participantMedal = (item: ParticipantCardItem) => {
    if (item.participant.result?.rank === 1) return "🥇 1";
    if (item.participant.result?.rank === 2) return "🥈 1";
    if (item.participant.result?.rank === 3) return "🥉 1";
    return "—";
  };

  const resolveCommentOrg = (comment: CommentItem) => {
    const rec = asRecord(comment);
    const authorRec = asRecord(comment.author);
    const authorMemberships = Array.isArray(authorRec.organizationMembers) ? authorRec.organizationMembers : [];
    const memberOrganization = asRecord(asRecord(authorMemberships[0]).organization);
    const directOrg = asRecord(rec.organization ?? rec.authorOrganization ?? authorRec.organization ?? memberOrganization);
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
    setVoteNoticeKey(item.key);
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

  const handleLiveScore = (item: ParticipantCardItem, score: number) => {
    setVoteNoticeKey(item.key);
    if (!session || (!isRegisteredForThisEvent && !hasEventStaffAccess)) {
      setVoteNotice({
        tone: "info",
        text: "Sign in and register for this event as a visitor or participant to cast a live audience score.",
      });
      return;
    }
    setVoteNotice(null);
    setLiveVotingKey(item.key);
    liveVote.mutate(
      {
        eventId,
        competitionId: item.competitionId,
        participantId: item.participant.participantId,
        voteValue: score,
        slug: event?.slug,
      },
      {
        onSuccess: () => setLiveScores((current) => ({ ...current, [item.key]: score })),
        onError: (error) => setVoteNotice({ tone: "error", text: errorMessage(error, "Unable to submit live score right now.") }),
        onSettled: () => setLiveVotingKey(null),
      },
    );
  };

  const liveStars = (item: ParticipantCardItem) => (
    <div className="live-score-stars" aria-label={`Live audience score for ${item.participant.displayName}`}>
      <span className="muted">Live score</span>
      {Array.from({ length: 5 }, (_, index) => {
        const score = index + 1;
        const selected = (liveScoreFor(item) ?? 0) >= score;
        return (
          <button
            type="button"
            className={`live-score-star ${selected ? "selected" : ""}`}
            key={score}
            aria-label={`Give ${score} out of 5 stars to ${item.participant.displayName}`}
            aria-pressed={selected}
            disabled={liveVotingKey === item.key}
            onClick={(event) => {
              event.stopPropagation();
              handleLiveScore(item, score);
            }}
          >
            <Star size={18} fill={selected ? "currentColor" : "none"} aria-hidden="true" />
          </button>
        );
      })}
      {liveScoreFor(item) !== null ? <strong>{formatScore(liveScoreFor(item))}/5</strong> : null}
    </div>
  );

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
  const liveCompetitions = competitions.filter((competition) => {
    const now = Date.now();
    const opensAt = competition.liveVoteOpenAt ? new Date(competition.liveVoteOpenAt).getTime() : Number.NEGATIVE_INFINITY;
    const closesAt = competition.liveVoteCloseAt ? new Date(competition.liveVoteCloseAt).getTime() : Number.POSITIVE_INFINITY;
    return competition.votingEnabled !== false && now >= opensAt && now <= closesAt;
  });
  const liveCompetition = liveCompetitions[0];
  const selectedLiveCompetition = liveCompetitions.find((competition) => idOf(competition) === liveCompetitionId) ?? liveCompetition;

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
            <p className="event-hero-desc">A local stage for everyday fitness passion. Come with friends, enjoy a positive challenge and cheer for your neighbours.</p>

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
            <div className="event-hero-cta-choose-comp">
              <span className="event-hero-cta-label">{liveCompetition ? "Audience scoring is open" : "Take part or come to cheer"}</span>
              {liveCompetition ? (
                <>
                  {liveCompetitions.length > 1 && (
                    <label className="live-competition-select">
                      <span>Choose competition</span>
                      <select
                        value={selectedLiveCompetition ? idOf(selectedLiveCompetition) : ""}
                        onChange={(e) => setLiveCompetitionId(e.target.value)}
                        aria-label="Choose live competition to vote in"
                      >
                        {liveCompetitions.map((competition) => (
                          <option key={idOf(competition)} value={idOf(competition)}>
                            {competition.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <Button
                    type="button"
                    className="button-join-cta"
                    onClick={() => navigate(`/events/${event.slug}/competitions/${idOf(selectedLiveCompetition)}`)}
                  >
                    <Star size={16} aria-hidden="true" /> Cheer them on · Vote live
                  </Button>
                </>
              ) : (
                <Button type="button" className="button-join-cta" onClick={() => setJoinModalOpen(true)}>
                  <Ticket size={16} aria-hidden="true" /> Join the local event
                </Button>
              )}
              <span className="muted" style={{ fontSize: 11.5, textAlign: "right" }}>
                {liveCompetition
                  ? liveCompetitions.length > 1
                    ? `${liveCompetitions.length} competitions are live — choose one to vote`
                    : `Vote in ${liveCompetition.name}`
                  : "View entry fees & partner gyms"}
              </span>
            </div>
            <div className="event-hero-cta-btn-group">
              <Button
                type="button"
                className="secondary"
                onClick={async () => {
                  const url = window.location.href;
                  if (navigator.share) await navigator.share({ title: event.name, text: event.description || `Join ${event.name}`, url });
                  else await navigator.clipboard?.writeText(url);
                }}
              >
                <Share2 size={14} aria-hidden="true" /> Invite your friends
              </Button>
              <Button type="button" className="secondary" onClick={() => setPhotosOpen(true)}>
                <Images size={14} aria-hidden="true" /> Event Photos
              </Button>
              <img src={sahakshLogo} className="event-hero-cta-logo" alt="sahaksh logo"/>
            </div>
          </div>
        </header>

        <div className="event-content-columns">
        <section id="leaderboard" className="panel compact-leaderboard event-leaderboard-column" aria-labelledby="public-leaderboard-heading">
          <div className="scorecard-stack">
            <div className="scorecard-brand"><img src={sahakshLogo} alt="Sahaksh League logo" /><strong>SAHAKSH LEAGUE</strong><span>Official event standings</span></div>
            <div className="scorecard-expand-actions">
              <Button type="button" className="secondary" onClick={() => setGymScorecardOpen(true)}>View full gym leaderboard</Button>
              <Button type="button" className="secondary" onClick={() => setParticipantScorecardOpen(true)}>View full participant leaderboard</Button>
            </div>
            <div className="scorecard-mini-panel"><div className="scorecard-mini-heading"><strong>Gyms · medals</strong><span className="muted">Top 10</span></div>{gymScorecard.slice(0, 10).map((gym, index) => <div className="scorecard-line" key={gym.name}><b>#{index + 1} {gym.name}</b><span>🥇 {gym.gold} · 🥈 {gym.silver} · 🥉 {gym.bronze}</span></div>)}{!gymScorecard.length && <p className="muted">Medal standings will appear after results are published.</p>}</div>
            <div className="scorecard-mini-panel"><div className="scorecard-mini-heading"><strong>Athletes · support &amp; scores</strong><span className="muted">Top 10</span></div>{scorecardRows.slice(0, 10).map((item, index) => <div className="scorecard-line" key={item.key}><b>#{item.participant.result?.rank ?? index + 1} {item.participant.displayName}</b><span>{item.participant.supportCount} support · {item.participant.result?.score ?? "—"} score</span></div>)}{!scorecardRows.length && <p className="muted">No participants yet.</p>}</div>
            <div className="scorecard-mini-panel gym-detail-panel">
              <div className="scorecard-mini-heading"><strong>Gym leaderboard</strong><span className="muted">Top 10</span></div>
              <div className="scorecard-column-heading gym-column-heading"><span>Gym</span><span>Participants</span><span>Gold</span><span>Silver</span><span>Bronze</span><span>Total medals</span></div>
              {gymScorecard.slice(0, 10).map((gym, index) => (
                <div className="scorecard-line gym-scorecard-row" key={`detail-${gym.groupType ?? "gym"}-${gym.name}`}>
                  {gym.groupType === "USER_REFERRAL" ? <span className="gym-scorecard-name"><Avatar name={gym.name} size="sm" /><span>#{index + 1} {gym.name}<small>Referral group</small></span></span> : <button type="button" className="gym-scorecard-name leaderboard-gym-trigger" onClick={() => setActiveGymName(gym.name)} aria-label={`View ${gym.name} details`}><Avatar src={gym.logoUrl} name={gym.name} size="sm" /><span>#{index + 1} {gym.name}</span></button>}
                  <span>{gym.participants}</span>
                  <span>{gym.gold}</span>
                  <span>{gym.silver}</span>
                  <span>{gym.bronze}</span>
                  <span>{gym.gold + gym.silver + gym.bronze}</span>
                </div>
              ))}
              {!gymScorecard.length && <p className="muted">No gym standings yet.</p>}
            </div>
            <div className="scorecard-mini-panel">
              <div className="scorecard-mini-heading"><strong>Live participant leaderboard</strong><span className="muted">Top 10</span></div>
              <div className="scorecard-column-heading"><span>Athlete / gym</span><span>Medals</span><span>Support</span><span>Live score</span></div>
              {scorecardRows.slice(0, 10).map((item, index) => (
                <div className="scorecard-line live-participant-row" key={`live-${item.key}`}>
                  <button type="button" className="leaderboard-participant-trigger" onClick={() => setActiveCardKey(item.key)} aria-label={`View ${item.participant.displayName} details`}><b className="live-participant-name"><Avatar src={item.participant.avatarUrl} name={item.participant.displayName} size="sm" /><span className="live-participant-identity"><strong>#{item.participant.result?.rank ?? index + 1} {item.participant.displayName}</strong><small>{item.participant.organization?.name ?? "Independent"}</small></span></b></button>
                  <span>{item.participant.organization?.name ?? "Independent"}</span>
                  <span>{participantMedal(item)}</span>
                  <span>{item.participant.supportCount}</span>
                  <span>{formatScore(liveScoreFor(item)) ?? "—"}/5</span>
                  <span>{item.participant.supportCount} support · live {formatScore(liveScoreFor(item)) ?? "—"}/5</span>
                </div>
              ))}
              {!scorecardRows.length && <p className="muted">No participants yet.</p>}
            </div>
          </div>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Public standings</p>
              <h2 id="public-leaderboard-heading">Leaderboard</h2>
            </div>
            <span className="muted">Scores, support votes &amp; live audience ratings</span>
          </div>
          {publicLeaderboard.isLoading && <p className="muted">Loading leaderboard…</p>}
          {publicResultRows.length ? (
            <div className="event-list">
              {publicResultRows.slice(0, 20).map(({ result, registrationEntry }, index) => {
                const registration = typeof registrationEntry.eventRegistration === "object" ? registrationEntry.eventRegistration : undefined;
                const participant = registration?.participant;
                const organization = registration?.eventOrganization && typeof registration.eventOrganization === "object" ? registration.eventOrganization.organization : undefined;
                return <article className="event-row" key={idOf(result) || `${index}`}>
                  <strong>#{result.rank ?? index + 1}</strong>
                  <div><b>{participant?.displayName || "Participant"}</b><p>{organization?.name || "Independent"}</p></div>
                  <StatusBadge tone="success">Score {formatScore(result.score) ?? "—"}</StatusBadge>
                </article>;
              })}
            </div>
          ) : !publicLeaderboard.isLoading ? <p className="muted">No public results have been published yet.</p> : null}
        </section>

        {/* Requirement 3: Directly show Participant Cards instead of competition cards */}
        <section className="event-participants-column" aria-labelledby="athletes-section-heading" style={{ display: "grid", gap: 16 }}>
          <div className="panel-heading" style={{ flexWrap: "wrap", alignItems: "flex-end" }}>
            <div>
              <p className="eyebrow">Local participants &amp; community cheers</p>
              <h2 id="athletes-section-heading" style={{ margin: "4px 0 0", font: "800 32px/1 'Barlow Condensed'", textTransform: "uppercase" }}>
                Meet the Participants ({filteredCards.length})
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

          <div className="event-filter-launcher">
            <Button type="button" className="secondary" onClick={() => setFiltersOpen(true)}>
              <Search size={15} aria-hidden="true" /> Filters
            </Button>
            <span className="active-filter-summary">
              {selectedGymName !== "ALL" ? `Gym: ${selectedGymName}` : "All gyms"} · {selectedCompetitionId === "ALL" ? "All competitions" : competitions.find((competition) => idOf(competition) === selectedCompetitionId)?.name} · {selectedCategoryName === "ALL" ? "All categories" : selectedCategoryName}
            </span>
          </div>

          {competitions.length > 0 && (
            <div className="event-toolbar">
              <div className="filter-pills" role="tablist" aria-label="Filter athletes by competition">
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedCompetitionId === "ALL"}
                  className={`filter-pill ${selectedCompetitionId === "ALL" ? "active" : ""}`}
                  onClick={() => {
                    setSelectedCompetitionId("ALL");
                    setSelectedCategoryName("ALL");
                  }}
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
                      onClick={() => {
                        setSelectedCompetitionId(cId);
                        setSelectedCategoryName("ALL");
                      }}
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
                  placeholder="Search athlete, @username, gym, category…"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </label>
            </div>
          )}

          {categoryOptions.length > 0 && (
            <div className="event-toolbar" style={{ alignItems: "center" }}>
              <div className="filter-pills" role="tablist" aria-label="Filter athletes by weight category">
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedCategoryName === "ALL"}
                  className={`filter-pill ${selectedCategoryName === "ALL" ? "active" : ""}`}
                  onClick={() => setSelectedCategoryName("ALL")}
                >
                  All Categories
                </button>
                {categoryOptions.map((cat) => (
                  <button
                    type="button"
                    role="tab"
                    key={cat.name}
                    aria-selected={selectedCategoryName === cat.name}
                    className={`filter-pill ${selectedCategoryName === cat.name ? "active" : ""}`}
                    onClick={() => setSelectedCategoryName(cat.name)}
                  >
                    {cat.name} ({cat.range})
                  </button>
                ))}
                {cardItems.some((i) => !i.participant.category?.name) && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={selectedCategoryName === "__UNCATEGORIZED__"}
                    className={`filter-pill ${selectedCategoryName === "__UNCATEGORIZED__" ? "active" : ""}`}
                    onClick={() => setSelectedCategoryName("__UNCATEGORIZED__")}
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
            groupByCategory && categoryOptions.length > 0 ? (
              <div className="competition-category-groups">
                {groupedCards.map((competitionGroup) => (
                  <section className="competition-group-block" key={competitionGroup.competitionId}>
                    <header className="competition-group-head">
                      <Trophy size={15} aria-hidden="true" />
                      <h3>{competitionGroup.competitionName}</h3>
                      <span>{competitionGroup.categories.length} weight {competitionGroup.categories.length === 1 ? "group" : "groups"}</span>
                    </header>
                    {competitionGroup.categories.map((group) => {
                      const categoryGroupId = `${competitionGroup.competitionId}:${group.key}`;
                      const expanded = !collapsedCategoryGroups[categoryGroupId];
                      return <section className="category-group-block" key={categoryGroupId}>
                      <button className="category-group-head category-group-toggle" type="button" aria-expanded={expanded} onClick={() => setCollapsedCategoryGroups((current) => ({ ...current, [categoryGroupId]: !current[categoryGroupId] }))}>
                        <span className="category-group-title"><ChevronRight className="category-group-chevron" size={14} aria-hidden="true" /><h4>{group.label}</h4></span>
                        <span className="category-group-meta">
                          <b>{group.range}</b><i aria-hidden="true">·</i>{group.items.length} athlete{group.items.length === 1 ? "" : "s"}
                        </span>
                      </button>
                      {expanded && <div className="participant-card-grid">
                      {group.items.map((item) => {
                        const { participant: p, competition } = item;
                        const isVoted = votedKeys.has(item.key);
                        const pComments = commentsByParticipant.get(p.participantId) ?? [];
                        const displayVotes = p.supportCount;
                        const validated = p.weighInStatus === "FINALIZED";
                        const shownWeight = p.weighInWeight ?? p.registeredWeight ?? p.weight;

                        return (
                          <article className="participant-card" key={item.key} onClick={() => setActiveCardKey(item.key)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setActiveCardKey(item.key); }}>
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
                                {p.category ? ` · ${p.category.name} (${formatWeightRange(p.category)})` : ""}
                              </StatusBadge>
                              <StatusBadge tone={validated ? "success" : "warning"}>
                                {weighInStatusLabel(p.weighInStatus)}
                              </StatusBadge>
                              {p.result?.rank ? (
                                <StatusBadge tone="success">Rank #{p.result.rank}</StatusBadge>
                              ) : null}
                            </div>

                            <div className="participant-card-stats">
                              <span>{p.age ? `${p.age} yrs` : "Age —"}</span>
                              <span aria-hidden="true">·</span>
                              <span>
                                {shownWeight !== null && shownWeight !== undefined ? `${shownWeight} kg` : "Weight —"}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>
                                {liveScoreFor(item) !== null ? <><b>{formatScore(liveScoreFor(item))}</b>/5 ★</> : <span>— ★</span>}
                              </span>
                              {p.result?.score !== undefined && p.result?.score !== null && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>
                                    Score <b>{formatScore(p.result.score)}</b>
                                  </span>
                                </>
                              )}
                            </div>

                            {liveStars(item)}

                            {voteNotice && voteNoticeKey === item.key && <div className={`participant-card-notice ${voteNotice.tone}`} role="alert"><Info size={14} /> {voteNotice.text}</div>}
                            <div className="participant-card-actions">
                              <Button
                                type="button"
                                className={`vote-btn ${isVoted ? "voted" : ""}`}
                                aria-pressed={isVoted}
                                disabled={votingKey === item.key}
                                onClick={(e) => { e.stopPropagation(); handleVoteClick(item); }}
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
                      </div>}
                    </section>;
                    })}
                  </section>
                ))}
              </div>
            ) : (
            <div className="participant-card-grid">
              {filteredCards.map((item) => {
                const { participant: p, competition } = item;
                const isVoted = votedKeys.has(item.key);
                const pComments = commentsByParticipant.get(p.participantId) ?? [];
                const displayVotes = p.supportCount;
                const validated = p.weighInStatus === "FINALIZED";
                const shownWeight = p.weighInWeight ?? p.registeredWeight ?? p.weight;

                return (
                  <article className="participant-card" key={item.key} onClick={() => setActiveCardKey(item.key)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setActiveCardKey(item.key); }}>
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
                        {p.category ? ` · ${p.category.name} (${formatWeightRange(p.category)})` : ""}
                      </StatusBadge>
                      <StatusBadge tone={validated ? "success" : "warning"}>
                        {weighInStatusLabel(p.weighInStatus)}
                      </StatusBadge>
                      {p.result?.rank ? (
                        <StatusBadge tone="success">Rank #{p.result.rank}</StatusBadge>
                      ) : null}
                    </div>

                    <div className="participant-card-stats">
                      <span>{p.age ? `${p.age} yrs` : "Age —"}</span>
                      <span aria-hidden="true">·</span>
                      <span>{shownWeight !== null && shownWeight !== undefined ? `${shownWeight} kg` : "Weight —"}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {liveScoreFor(item) !== null ? <><b>{formatScore(liveScoreFor(item))}</b>/5 ★</> : <span>— ★</span>}
                      </span>
                      {p.result?.score !== undefined && p.result?.score !== null && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            Score <b>{formatScore(p.result.score)}</b>
                          </span>
                        </>
                      )}
                    </div>

                    {liveStars(item)}

                    {voteNotice && voteNoticeKey === item.key && <div className={`participant-card-notice ${voteNotice.tone}`} role="alert"><Info size={14} /> {voteNotice.text}</div>}
                    <div className="participant-card-actions">
                      <Button
                        type="button"
                        className={`vote-btn ${isVoted ? "voted" : ""}`}
                        aria-pressed={isVoted}
                        disabled={votingKey === item.key}
                        onClick={(e) => { e.stopPropagation(); handleVoteClick(item); }}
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
            )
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
      </div>

      <Modal open={gymScorecardOpen} onClose={() => setGymScorecardOpen(false)} title={`${event.name} · Full Gym Leaderboard`} eyebrow="Sahaksh League · Gym standings" size="lg">
        <div className="scorecard-brand"><img src={sahakshLogo} alt="Sahaksh League logo" /><strong>SAHAKSH LEAGUE</strong><span>Gym medal distribution</span></div>
        <div className="scorecard-column-heading gym-column-heading"><span>Gym</span><span>Participants</span><span>Gold</span><span>Silver</span><span>Bronze</span><span>Total medals</span></div>
        <div className="full-scorecard-list gym-full-detailed">
           {gymScorecard.map((gym, index) => <div className={`scorecard-line gym-scorecard-row medal-row medal-${index + 1}`} key={`full-detail-${gym.groupType ?? "gym"}-${gym.name}`}>{gym.groupType === "USER_REFERRAL" ? <span className="gym-scorecard-name"><Avatar name={gym.name} size="sm" /><span>#{index + 1} {gym.name}<small>Referral group</small></span></span> : <button type="button" className="gym-scorecard-name leaderboard-gym-trigger" onClick={() => setActiveGymName(gym.name)} aria-label={`View ${gym.name} details`}><Avatar src={gym.logoUrl} name={gym.name} size="sm" /><span>#{index + 1} {gym.name}</span></button>}<span>{gym.participants}</span><span>{gym.gold}</span><span>{gym.silver}</span><span>{gym.bronze}</span><span>{gym.gold + gym.silver + gym.bronze}</span></div>)}
          {!gymScorecard.length && <p className="muted">Medal standings will appear after results are published.</p>}
        </div>
        <div className="full-scorecard-list gym-full-old">
          {gymScorecard.map((gym, index) => <div className={`scorecard-line medal-row medal-${index + 1}`} key={gym.name}><b>#{index + 1} {gym.name}</b><span>🥇 {gym.gold} · 🥈 {gym.silver} · 🥉 {gym.bronze}</span></div>)}
          {!gymScorecard.length && <p className="muted">Medal standings will appear after results are published.</p>}
        </div>
      </Modal>

      <Modal open={Boolean(activeGym)} onClose={() => setActiveGymName(null)} title="Gym Details" eyebrow="Sahaksh League · Organization profile" size="lg">
        {activeGym && (
          <>
            <div className="modal-section-card">
              <div className="modal-profile-hero">
                <Avatar src={activeGym.logoUrl ?? activeGymOrganization?.logoUrl} name={activeGym.name} size="xl" />
                <div className="modal-profile-meta">
                  <StatusBadge tone="info">GYM / ORGANIZATION</StatusBadge>
                  <h3>{activeGym.name}</h3>
                  <p className="gym-modal-admin">Admin: <strong>{activeGymOrganization?.admin?.name ?? "Not publicly listed"}</strong></p>
                  <p className="gym-modal-contact">{activeGymOrganization?.admin?.email ?? activeGymOrganization?.contactEmail ?? activeGymOrganization?.admin?.phone ?? activeGymOrganization?.contactPhone ?? "Contact details not publicly listed"}</p>
                  <PublicSocialLinks {...activeGymOrganization} />
                </div>
              </div>
            </div>
            <div className="detail-kv-grid gym-modal-stat-grid">
              <div className="detail-kv"><span>Overall ranking</span><strong>#{activeGymOverallRank || "—"}</strong></div>
              <div className="detail-kv"><span>Competitions</span><strong>{new Set(activeGymRows.map((item) => item.competitionId)).size}</strong></div>
              <div className="detail-kv"><span>Participants</span><strong>{activeGymParticipantCount}</strong></div>
              <div className="detail-kv"><span>Total medals</span><strong>{activeGym.gold + activeGym.silver + activeGym.bronze}</strong></div>
              <div className="detail-kv"><span>Gold</span><strong>{activeGym.gold}</strong></div>
              <div className="detail-kv"><span>Silver</span><strong>{activeGym.silver}</strong></div>
              <div className="detail-kv"><span>Bronze</span><strong>{activeGym.bronze}</strong></div>
            </div>
            <div className="modal-section-card">
              <div className="panel-heading"><div><p className="eyebrow">Category-wise performance</p><h4>Rankings</h4></div></div>
              {activeGymCategoryRankings.length ? <div className="gym-category-ranking-list">{activeGymCategoryRankings.map((category) => <div className="gym-category-ranking" key={category.name}><strong>{category.name}</strong><span>{category.bestRank ? `Best rank #${category.bestRank}` : "Rank pending"} · {category.participants} participant{category.participants === 1 ? "" : "s"}</span><small>{category.medals} medal{category.medals === 1 ? "" : "s"}</small></div>)}</div> : <p className="muted">Category rankings will appear after participants are published.</p>}
            </div>
            {activeGymOrganization?.googleMapsUrl && <div className="gym-modal-map">
              {activeGymMapEmbedUrl ? (
                <iframe src={activeGymMapEmbedUrl} title={`${activeGym.name} location`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
              ) : (
                <div className="gym-modal-map-fallback">
                  <MapPin size={24} aria-hidden="true" />
                  <p>Open this location in Google Maps to view the exact place.</p>
                  <a className="button secondary" href={activeGymOrganization.googleMapsUrl} target="_blank" rel="noreferrer">Open Google Maps</a>
                </div>
              )}
            </div>}
          </>
        )}
      </Modal>

      <Modal open={photosOpen} onClose={() => setPhotosOpen(false)} title={`${event.name} · Event Photos`} eyebrow="Community moments" size="lg">
        <EventMediaGallery eventId={eventId} canUpload={Boolean(session)} canModerate={canModerateEventMedia} />
      </Modal>

      <Modal open={fullScorecardOpen} onClose={() => setFullScorecardOpen(false)} title={`${event.name} · Full Scorecard`} eyebrow="All standings" size="lg">
        <div className="full-scorecard-list participant-full-scorecard-list">
          <div className="scorecard-column-heading">
            <span>Athlete / gym</span><span>Medals</span><span>Support</span><span>Live score</span>
          </div>
          {scorecardRows.map((item, index) => (
            <div className="scorecard-line live-participant-row" key={item.key}>
              <button type="button" className="leaderboard-participant-trigger" onClick={() => setActiveCardKey(item.key)} aria-label={`View ${item.participant.displayName} details`}>
                <b className="live-participant-name">
                  <Avatar src={item.participant.avatarUrl} name={item.participant.displayName} size="sm" />
                  <span className="live-participant-identity"><strong>#{item.participant.result?.rank ?? index + 1} {item.participant.displayName}</strong><small>{item.participant.organization?.name ?? "Independent"}</small></span>
                </b>
              </button>
              <span>{item.participant.organization?.name ?? "Independent"}</span>
              <span>{participantMedal(item)}</span>
              <span>{item.participant.supportCount}</span>
              <span>{formatScore(liveScoreFor(item)) ?? "—"}/5</span>
              <span>{item.participant.supportCount} support · live {formatScore(liveScoreFor(item)) ?? "—"}/5</span>
            </div>
          ))}
        </div>
      </Modal>

      <Modal open={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filter participating athletes" eyebrow="Narrow the event roster" size="md">
        <div className="filter-modal-form">
          <label>Gym
            <select value={selectedGymName} onChange={(e) => setSelectedGymName(e.target.value)}>
              <option value="ALL">All gyms</option>
              {gymOptions.map((gym) => <option key={gym} value={gym}>{gym}</option>)}
            </select>
          </label>
          <label>Competition
            <select value={selectedCompetitionId} onChange={(e) => { setSelectedCompetitionId(e.target.value); setSelectedCategoryName("ALL"); }}>
              <option value="ALL">All competitions</option>
              {competitions.map((competition) => <option key={idOf(competition)} value={idOf(competition)}>{competition.name}</option>)}
            </select>
          </label>
          <label>Category
            <select value={selectedCategoryName} onChange={(e) => setSelectedCategoryName(e.target.value)}>
              <option value="ALL">All categories</option>
              {categoryOptions.map((category) => <option key={category.name} value={category.name}>{category.name} ({category.range})</option>)}
              {cardItems.some((item) => !item.participant.category?.name) && <option value="__UNCATEGORIZED__">Uncategorized</option>}
            </select>
          </label>
          <label className="filter-checkbox"><input type="checkbox" checked={groupByCategory} onChange={(e) => setGroupByCategory(e.target.checked)} /> Group athletes by category</label>
          <label>Search athlete
            <input type="search" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Name, username, gym..." />
          </label>
          <div className="form-actions">
            <Button type="button" className="secondary" onClick={() => { setSelectedGymName("ALL"); setSelectedCompetitionId("ALL"); setSelectedCategoryName("ALL"); setSearchTerm(""); setFiltersOpen(false); }}>Clear filters</Button>
            <Button type="button" onClick={() => setFiltersOpen(false)}>Show {filteredCards.length} athletes</Button>
          </div>
        </div>
      </Modal>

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
                    <p>{org.inviteCode ? `Invite Code: ${org.inviteCode}` : `Name: ${org.slug}`}</p>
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
                placeholder="Enter organization code or name"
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
        title=""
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
                      <StatusBadge tone="neutral">
                        {activeItem.participant.category.name} ({formatWeightRange(activeItem.participant.category)})
                      </StatusBadge>
                    )}
                    <StatusBadge tone={activeItem.participant.weighInStatus === "FINALIZED" ? "success" : "warning"}>
                      {weighInStatusLabel(activeItem.participant.weighInStatus)}
                    </StatusBadge>
                    {activeItem.participant.result?.rank && (
                      <StatusBadge tone="success">Rank #{activeItem.participant.result.rank}</StatusBadge>
                    )}
                  </div>
                  <h3>{activeItem.participant.displayName}</h3>
                  {activeItem.participant.username && (
                    <span className="participant-card-username">@{activeItem.participant.username}</span>
                  )}
                  <div className="modal-profile-bio">
                    <strong>Bio</strong>
                   <p>{activeItem.participant.bio?.trim() || "No athlete bio provided yet."}</p>
                  </div>
                  <PublicSocialLinks facebookUrl={activeItem.participant.facebookUrl} instagramUrl={activeItem.participant.instagramUrl} whatsappNumber={activeItem.participant.whatsappNumber} />
                </div>
                 <div className="participant-modal-actions">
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
                <Button type="button" className="secondary" onClick={async () => {
                  const url = `${window.location.origin}/athletes/${activeItem.participant.participantId}`;
                  if (navigator.share) await navigator.share({ title: activeItem.participant.displayName, text: `Support ${activeItem.participant.displayName} at ${event.name}`, url });
                  else await navigator.clipboard?.writeText(url);
                }}><Share2 size={14} aria-hidden="true" /> Share</Button>
                 </div>
              </div>

              <div className="detail-kv-grid">
                <div className="detail-kv">
                  <span>Events</span>
                  <strong>1</strong>
                </div>
                <div className="detail-kv">
                  <span>Competitions</span>
                  <strong>{activeParticipantItems.length}</strong>
                </div>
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
                  <span>Comments</span>
                  <strong>{commentsByParticipant.get(activeItem.participant.participantId)?.length ?? 0}</strong>
                </div>
                <div className="detail-kv">
                  <span>Score / Result</span>
                  <strong>
                    {activeItem.participant.result?.score !== undefined && activeItem.participant.result?.score !== null
                      ? `${formatScore(activeItem.participant.result.score)}${activeItem.participant.result.performance ? ` (${activeItem.participant.result.performance})` : ""}`
                    : "Pending"}
                  </strong>
                </div>
                <div className="detail-kv">
                  <span>Total Live Votes</span>
                  <strong>{liveStatsByParticipant.get(activeItem.participant.participantId)?.totalVotes ?? 0}</strong>
                </div>
                <div className="detail-kv">
                  <span>Category Ranking</span>
                  <strong>{activeItem.participant.result?.rank ? `#${activeItem.participant.result.rank}` : "Pending"}</strong>
                </div>
                <div className="detail-kv">
                  <span>Average Live Votes</span>
                  <strong>
                    {(() => {
                      const stats = liveStatsByParticipant.get(activeItem.participant.participantId);
                      return stats?.totalVotes ? `${formatScore(stats.totalScore / stats.totalVotes)} / 5` : "—";
                    })()}
                  </strong>
                </div>
              </div>

              <div className="participant-competition-list">
                <div className="panel-heading" style={{ alignItems: "center" }}>
                  <div>
                    <p className="eyebrow">Event participation</p>
                    <h4 style={{ margin: "4px 0 0", font: "800 22px/1 'Barlow Condensed'", textTransform: "uppercase" }}>
                      Competitions Participating
                    </h4>
                  </div>
                  <StatusBadge tone="info">{activeParticipantItems.length}</StatusBadge>
                </div>
                <div className="participant-competition-list-items">
                  {activeParticipantItems.map((entry) => (
                    <div className="participant-competition-list-item" key={entry.key}>
                      <strong>{entry.competition.name}</strong>
                      <span>{entry.participant.category?.name ?? "Open category"}</span>
                      <small>{entry.participant.result?.rank ? `Rank #${entry.participant.result.rank}` : "Ranking pending"}</small>
                    </div>
                  ))}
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
                      Name: <code>{activeOrgDetails.slug}</code>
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
                ) : isRegisteredForThisEvent || hasEventStaffAccess ? (
                  <form
                    className="form-grid"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const trimmed = commentBody.trim();
                      if (!trimmed || charCount(trimmed) > COMMENT_CHAR_LIMIT) return;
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
                        maxLength={COMMENT_CHAR_LIMIT}
                        value={commentBody}
                        onChange={(e) => setCommentBody(limitChars(e.target.value, COMMENT_CHAR_LIMIT))}
                        placeholder="Share a cheer, shoutout, or feedback…"
                        required
                      />
                      <small className="muted">{charCount(commentBody)}/{COMMENT_CHAR_LIMIT} characters</small>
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
                            <strong>{authorName}{authorUsername ? ` (${authorUsername})` : ""}</strong>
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
