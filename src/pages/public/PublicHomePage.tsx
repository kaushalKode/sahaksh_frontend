import { ArrowRight, CalendarDays, Flame, Images, MapPin, Trophy, Users } from "../../components/LeagueIcons";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useMemo } from "react";
import heroAthletesImg from "../../assets/anime-competition-gymwear-edited.png";
import sahakshLogo from "../../assets/sahaksh-league-logo.png";
import { PublicLayout } from "../../components/PublicLayout";
import { SahakshBrandSections } from "../../components/SahakshBrandSections";
import { Avatar, Modal, StatusBadge } from "../../components/ui";
import { EventMediaGallery } from "../../components/EventMediaGallery";
import { useAuth } from "../../features/auth/AuthProvider";
import { isEventAdmin } from "../../features/auth/permissions";
import { aboutContent, sahakshBrand } from "../../content/sahakshContent";
import { usePublicEvents, usePublicLeaderboard } from "../../features/events/hooks";
import { operationsApi, type Sponsor } from "../../services/api/operations";
import { eventsApi } from "../../services/api/events";
import { GymDetailsModal } from "../../components/GymDetailsModal";
import { GymEventBanner } from "../../components/GymEventBanner";
import { formatDateTime, idOf } from "../../utils/format";

function formatVenue(event: { venue?: string | { name?: string | null; city?: string | null } | null; venueName?: string | null; venueCity?: string | null }) {
  if (typeof event.venue === "string" && event.venue) return event.venue;
  if (event.venue && typeof event.venue === "object") return [event.venue.name, event.venue.city].filter(Boolean).join(", ") || "Venue TBA";
  return [event.venueName, event.venueCity].filter(Boolean).join(", ") || "Venue TBA";
}
function eventStatusTone(status: string): "live" | "success" | "info" | "warning" {
  return status === "LIVE" ? "live" : status === "PUBLISHED" ? "success" : status === "COMPLETED" ? "info" : "warning";
}

const participantSteps = [
  "Open self registration or use a gym or user referral link.",
  "Enter your account details, choose an event, and select your competitions.",
  "Review the entry fee and complete payment to confirm your place.",
  "Download your Participant QR Ticket and check rules, schedule, and venue in your Participant Portal.",
];

const gymSteps = [
  "Choose your event and tell us about your gym and its contact person.",
  "Share your estimated number of participants and visitors.",
  "Send the prepared request email to the Sahaksh League team.",
  "The event team will contact you and guide you through registration.",
];

const visitorSteps = [
  "Open self registration or use a gym or user referral link.",
  "Enter your account details, choose an event, and select ticket quantity.",
  "Complete payment to automatically issue your Visitor QR Entry Ticket.",
  "Download your QR pass, cheer for friends and neighbours, and leave an encouraging comment.",
];

function sponsorDestination(sponsor: Sponsor): string | undefined {
  const directLink = [sponsor.url, sponsor.instagramUrl, sponsor.youtubeUrl, sponsor.facebookUrl]
    .find((value) => typeof value === "string" && value.trim());
  if (directLink) return directLink.trim();

  const phoneDigits = sponsor.contact?.replace(/\D/g, "") ?? "";
  return phoneDigits.length >= 8 ? `https://wa.me/${phoneDigits}` : undefined;
}

function HeroSponsorStrip({ sponsors }: { sponsors: Sponsor[] }) {
  if (!sponsors.length) return null;
  return (
    <div className="hero-sponsor-strip hero-sponsor-strip-bottom" aria-label="Event sponsors">
      {sponsors.map((sponsor) => {
        const destination = sponsorDestination(sponsor);
        const content = (
          <span className="hero-sponsor-card" data-sponsor-name={sponsor.name}>
            <img src={sponsor.logoUrl} alt={`${sponsor.name} logo`} />
          </span>
        );
        return destination ? (
          <a
            key={sponsor.id ?? sponsor._id ?? sponsor.name}
            href={destination}
            target="_blank"
            rel="noreferrer"
            aria-label={`Open ${sponsor.name}`}
          >
            {content}
          </a>
        ) : (
          <span key={sponsor.id ?? sponsor._id ?? sponsor.name} aria-label={`${sponsor.name} sponsor`}>
            {content}
          </span>
        );
      })}
    </div>
  );
}

export default function PublicHomePage() {
  const [photosOpen, setPhotosOpen] = useState(false);
  const [gymRequestOpen, setGymRequestOpen] = useState(false);
  const { session } = useAuth();
  const navigate = useNavigate();
  const events = usePublicEvents();
  const spotlightEvent = events.data?.find((event) => event.status === "LIVE") ?? events.data?.[0];
  const publicLeaderboard = usePublicLeaderboard(spotlightEvent?.slug);
  const spotlightDetails = useQuery({
    queryKey: ["public", "home-event", spotlightEvent?.slug],
    queryFn: ({ signal }) => eventsApi.publicEvent(spotlightEvent!.slug, signal),
    enabled: Boolean(spotlightEvent?.slug),
  });
  const liveCompetition = spotlightDetails.data?.competitions?.find((competition) => competition.status === "LIVE");
  const liveCompetitionPath = spotlightEvent
    ? liveCompetition
      ? `/events/${spotlightEvent.slug}/competitions/${idOf(liveCompetition)}`
      : `/events/${spotlightEvent.slug}`
    : "/events";
  const [selectedGymId, setSelectedGymId] = useState<string | null>(null);
  const gyms = spotlightDetails.data?.organizations ?? spotlightEvent?.organizations ?? [];
  const selectedGym = gyms.find((gym) => gym.id === selectedGymId);
  const selectedGymDetails = useQuery({ queryKey: ["public", "home-gym", selectedGym?.slug], queryFn: ({ signal }) => eventsApi.publicOrganization(selectedGym!.slug, signal), enabled: Boolean(selectedGym?.slug) });
  const sponsors = useQuery({ queryKey: ["public", "sponsors"], queryFn: ({ signal }) => operationsApi.publicSponsors(signal) });
  const logoSponsors = (sponsors.data ?? []).filter((sponsor) => typeof sponsor.logoUrl === "string" && sponsor.logoUrl.trim());
  const gymStats = useMemo(() => {
    const stats = new Map<string, { ranking: number; participants: number; competitions: number; medals: number; gold: number; silver: number; bronze: number; categoryRankings: Array<{ name: string; participants: number; bestRank: number | null; medals: number }> }>();
    const entries = publicLeaderboard.data?.entries ?? [];
    const results = new Map((publicLeaderboard.data?.results ?? []).map((result) => [String(typeof result.registrationCompetitionId === "string" ? result.registrationCompetitionId : result.registrationCompetitionId?.id ?? ""), result]));
    const groups = new Map<string, { name: string; participants: Set<string>; competitions: Set<string>; medals: number; gold: number; silver: number; bronze: number; categories: Map<string, { participants: number; bestRank: number | null; medals: number }> }>();
    entries.forEach((entry) => {
      const registration = entry.eventRegistration as any;
      const organization = registration?.eventOrganization?.organization;
      if (!organization?.id) return;
      const key = String(organization.id);
      const group = groups.get(key) ?? { name: organization.name, participants: new Set<string>(), competitions: new Set<string>(), medals: 0, gold: 0, silver: 0, bronze: 0, categories: new Map() };
      const participantId = String(registration?.participant?.id ?? "");
      const competitionId = String(entry.competitionId ?? (entry.competition as any)?.id ?? entry.id ?? "");
      const result = results.get(String(entry.id ?? entry._id ?? ""));
      group.participants.add(participantId); group.competitions.add(competitionId);
      const categoryName = (entry.category as any)?.name ?? "Uncategorized / Open";
      const category = group.categories.get(categoryName) ?? { participants: 0, bestRank: null, medals: 0 };
      category.participants += 1;
      if (typeof result?.rank === "number") category.bestRank = category.bestRank === null ? result.rank : Math.min(category.bestRank, result.rank);
      if (result?.rank && result.rank <= 3) { group.medals += 1; category.medals += 1; if (result.rank === 1) group.gold += 1; if (result.rank === 2) group.silver += 1; if (result.rank === 3) group.bronze += 1; }
      group.categories.set(categoryName, category); groups.set(key, group);
    });
    const ordered = [...groups.values()].sort((a, b) => b.medals - a.medals || b.participants.size - a.participants.size);
    ordered.forEach((group, index) => stats.set(group.name, { ranking: index + 1, participants: group.participants.size, competitions: group.competitions.size, medals: group.medals, gold: group.gold, silver: group.silver, bronze: group.bronze, categoryRankings: [...group.categories.entries()].map(([name, value]) => ({ name, ...value })) }));
    (publicLeaderboard.data?.gymLeaderboard ?? []).forEach((gym, index) => {
      const current = stats.get(gym.name);
      if (!current) {
        const value = {
          ranking: index + 1,
          participants: Number(gym.participants ?? 0),
          competitions: 0,
          medals: 0,
          gold: 0,
          silver: 0,
          bronze: 0,
          categoryRankings: [],
        };
        stats.set(gym.name, value);
        stats.set(String(gym.organizationId), value);
      } else if (!current.participants) {
        current.participants = Number(gym.participants ?? 0);
        stats.set(String(gym.organizationId), current);
      } else {
        stats.set(String(gym.organizationId), current);
      }
    });
    return stats;
  }, [publicLeaderboard.data]);
  const selectedGymStats = selectedGym ? gymStats.get(selectedGym.id) ?? gymStats.get(selectedGym.name) : undefined;

  return (
    <PublicLayout>
      <GymEventBanner events={events.data ?? []} isLoading={events.isLoading} isError={events.isError} open={gymRequestOpen} onOpenChange={setGymRequestOpen} />
      {/* Hero Section */}
      <section className="hero-showcase home-hero-showcase" aria-labelledby="home-hero-heading">
        <img src={heroAthletesImg} alt="" className="hero-showcase-bg" aria-hidden="true" />
        <div className="public-hero">
          <div className="public-hero-copy">
            <div className="presenter-lockup">
              <span>Presented by</span>
              <strong>{sahakshBrand.presentedBy}</strong>
            </div>
            <p className="eyebrow">{sahakshBrand.taglineSlash}</p>
            <h1 id="home-hero-heading">
              Your Everyday Passion.
              <br />
              <em>A Local Stage.</em> Your Community.
            </h1>
            <p>{aboutContent.hero.subheading}</p>
            <div className="hero-ambition-line">
              <span>{sahakshBrand.positioning}</span>
              <span aria-hidden="true">·</span>
              <strong>{sahakshBrand.ambitionLine}</strong>
            </div>
            <div className="hero-actions">
              <Link className="button" to={liveCompetitionPath}>
                <Flame size={16} aria-hidden="true" /> Find Your Local Fitness Event
              </Link>
            </div>
          </div>

          <div className="hero-showcase-side">
            <aside id="events" className="hero-board event-link-board" aria-label="Local event links">
              <p className="eyebrow">{spotlightEvent ? "Event quick links" : "Explore Sahaksh League"}</p>
              <div className="event-link-title">
                <strong>{spotlightEvent?.name ?? "Find your local fitness community"}</strong>
                <Link className="event-link-logo" to="/" aria-label="Sahaksh League home">
                  <img src={sahakshLogo} alt="Sahaksh League" />
                </Link>
              </div>
              <p className="muted">{spotlightEvent ? "Compete with friends, cheer for your neighbours, and share the day." : "Meet local enthusiasts, gyms and the people around fitness."}</p>
              <div className="lego-link-grid">
                {spotlightEvent && <Link className="lego-link live" to={`/events/${spotlightEvent.slug}`}><Flame size={15} /> Live event</Link>}
                <Link className="lego-link" to="/events/sahaksh-league-2026/event-day"><Trophy size={15} /> Event day display</Link>
                {spotlightEvent && <Link className="lego-link" to={`/events/${spotlightEvent.slug}#leaderboard`}><Trophy size={15} /> Leaderboards</Link>}
                {spotlightEvent && <button type="button" className="lego-link" onClick={() => setPhotosOpen(true)}><Images size={15} /> Event gallery</button>}
                <Link className="lego-link" to="/register"><CalendarDays size={15} /> Join the event</Link>
                <a className="lego-link" href="#about"><Users size={15} /> Our story</a>
              </div>
            </aside>
          </div>
        </div>
        {logoSponsors.length > 0 && <div className="hero-sponsors"><span className="hero-sponsors-label">Supporting local fitness</span><HeroSponsorStrip sponsors={logoSponsors} /></div>}
      </section>

      {gyms.length > 0 && <section className="public-paths" id="gyms" aria-labelledby="gyms-heading">
        <div className="panel-heading" style={{ marginBottom: 20, flexWrap: "wrap", alignItems: "flex-end" }}>
          <div className="section-heading"><p className="eyebrow">{spotlightEvent?.name ?? "Sahaksh League"}</p><h2 id="gyms-heading">Meet your local gyms</h2></div>
          <StatusBadge tone="info">{gyms.length} Gym{gyms.length === 1 ? "" : "s"}</StatusBadge>
        </div>
        <div className="public-card-grid gym-home-grid">{gyms.map((gym) => <button type="button" className="panel gym-home-card" key={gym.id} onClick={() => setSelectedGymId(gym.id)}><Avatar src={gym.logoUrl} name={gym.name} size="lg" /><strong>{gym.name}</strong><span className="muted">View gym profile</span></button>)}</div>
      </section>}
      <GymDetailsModal open={Boolean(selectedGym)} onClose={() => setSelectedGymId(null)} gym={selectedGym ?? null} organization={selectedGymDetails.data?.organization} ranking={selectedGymStats?.ranking} participants={selectedGymStats?.participants} competitions={selectedGymStats?.competitions} medals={selectedGymStats?.medals} gold={selectedGymStats?.gold} silver={selectedGymStats?.silver} bronze={selectedGymStats?.bronze} categoryRankings={selectedGymStats?.categoryRankings} />
      {false && <>
      {/* Featured Events & Athlete Rosters */}
      <section className="public-paths" id="event-list" aria-labelledby="events-heading">
        <div className="panel-heading" style={{ marginBottom: 20, flexWrap: "wrap", alignItems: "flex-end" }}>
          <div className="section-heading">
            <p className="eyebrow">Featured Events</p>
            <h2 id="events-heading">Local Events &amp; Participants</h2>
          </div>
          {events.data?.length ? (
            <StatusBadge tone="info">{events.data?.length ?? 0} Active Event(s)</StatusBadge>
          ) : null}
        </div>
        {events.isLoading && <p className="muted">Loading published events…</p>}
        {events.data?.length ? (
          <div className="public-card-grid">
            {(events.data ?? []).map((ev) => {
              const eId = idOf(ev);
              const isLive = ev.status === "LIVE";
              const isPublished = ev.status === "PUBLISHED";
              const compCount = ev.competitions?.length ?? ev._count?.competitions ?? 0;
              const regCount = ev._count?.registrations ?? 0;
              return (
                <article
                  key={eId}
                  role="link"
                  tabIndex={0}
                  aria-label={`Open ${ev.name} event page`}
                  className={`panel public-event-card ${isLive ? "is-live" : isPublished ? "is-published" : ""}`}
                  onClick={() => navigate(`/events/${ev.slug}`)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      navigate(`/events/${ev.slug}`);
                    }
                  }}
                >
                  <div className="panel-body">
                    <Trophy className="card-bg-icon" aria-hidden="true" />
                    <div className="row-actions" style={{ justifyContent: "space-between", width: "100%" }}>
                      <StatusBadge tone={eventStatusTone(ev.status)}>
                        {isLive && <span className="live-dot" aria-hidden="true" />}
                        {ev.status === "PUBLISHED" ? "OPEN / UPCOMING" : ev.status}
                      </StatusBadge>
                      <StatusBadge tone="info">{ev.type ?? "FITNESS"}</StatusBadge>
                    </div>

                    <div className="event-card-title-row">
                      <h3>{ev.name}</h3>
                      <img className="event-card-logo" src={sahakshLogo} alt="Sahaksh League" />
                    </div>

                    {ev.description ? (
                      <p className="event-card-desc">{ev.description}</p>
                    ) : (
                      <p className="event-card-desc">
                        Tap to view competing athletes, support votes, comments, and event schedule.
                      </p>
                    )}

                    <div className="event-meta-chips">
                      <span className="meta-chip">
                        <CalendarDays size={14} aria-hidden="true" />
                        {formatDateTime(ev.startAt)}
                      </span>
                      <span className="meta-chip tone-coral">
                        <MapPin size={14} aria-hidden="true" />
                        {formatVenue(ev)}
                      </span>
                      <span className="meta-chip tone-blue">
                        <Trophy size={14} aria-hidden="true" />
                        {compCount} Competition{compCount === 1 ? "" : "s"}
                      </span>
                      <span className="meta-chip tone-green">
                        <Users size={14} aria-hidden="true" />
                        {regCount} Registered
                      </span>
                    </div>

                    <div className="event-card-footer">
                      <span className="muted" style={{ fontSize: 12 }}>
                        Athletes · Support · Comments
                      </span>
                      <span className="event-card-cta">
                        Open Event <ArrowRight size={15} aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          !events.isLoading && <p className="muted">No published or live events are available right now.</p>
        )}
      </section></>}

      {/* Registration Paths */}
      <section className="public-paths" id="paths" aria-labelledby="paths-heading">
        <div className="section-heading" style={{ marginBottom: 18 }}>
          <p className="eyebrow">How to join</p>
          <h2 id="paths-heading">Bring Your Gym. Take Part. Come to Cheer.</h2>
        </div>
        <div className="split-page registration-path-grid">
          <aside className="hero-board registration-path-gym">
            <StatusBadge tone="warning">01 · Bring your gym</StatusBadge>
            <strong>Bring your gym community</strong>
            <ol>
              {gymSteps.map((step, i) => (
                <li key={step}><span aria-hidden="true">0{i + 1}</span>{step}</li>
              ))}
            </ol>
            <button type="button" className="button" onClick={() => setGymRequestOpen(true)}>Bring your gym to the event <ArrowRight size={15} aria-hidden="true" /></button>
          </aside>
          <aside className="hero-board">
            <StatusBadge tone="live">02 · Take part</StatusBadge>
            <strong>Take on a friendly challenge</strong>
            <ol>
              {participantSteps.map((step, i) => (
                <li key={step}>
                  <span aria-hidden="true">0{i + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
          </aside>
          <aside className="hero-board">
            <StatusBadge tone="info">03 · Cheer them on</StatusBadge>
            <strong>Come cheer with friends</strong>
            <ol>
              {visitorSteps.map((step, i) => (
                <li key={step}>
                  <span aria-hidden="true">0{i + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
          </aside>
        </div>
      </section>

      {/* Full About, Vision & Mission, Purpose, Values, Pillars, Journey, Community, Commitments & Manifesto */}
      <SahakshBrandSections includeEventsLink />
      {spotlightEvent && <Modal open={photosOpen} onClose={() => setPhotosOpen(false)} title={`${spotlightEvent.name} · Event Photos`} eyebrow="Community moments" size="lg">
        <EventMediaGallery eventId={idOf(spotlightEvent)} canUpload={Boolean(session)} canModerate={isEventAdmin(session ?? undefined, idOf(spotlightEvent))} />
      </Modal>}
    </PublicLayout>
  );
}
