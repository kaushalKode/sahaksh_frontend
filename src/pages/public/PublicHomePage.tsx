import { useState } from "react";
import { ArrowRight, CalendarDays, Flame, MapPin, QrCode, Trophy, Users } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import heroAthletesImg from "../../assets/hero-athletes.jpg";
import { PublicLayout } from "../../components/PublicLayout";
import { SahakshBrandSections } from "../../components/SahakshBrandSections";
import { Button, StatusBadge } from "../../components/ui";
import { aboutContent, sahakshBrand } from "../../content/sahakshContent";
import { usePublicEvents } from "../../features/events/hooks";
import { formatDateTime, idOf } from "../../utils/format";

const participantSteps = [
  "Get the invite link, QR code, or gym code from your organization admin.",
  "Enter your name, unique username, age, weight, contact, and choose your event & competitions.",
  "Complete payment (or mock simulation in test mode) to confirm your registration.",
  "Download your Participant QR Ticket and check rules, schedule, and venue in your Participant Portal.",
];

const visitorSteps = [
  "Open your gym or organization's invite link / QR code (or register directly).",
  "Enter your name, unique username, age, weight, and select the event ticket quantity.",
  "Complete payment to automatically issue your Visitor QR Entry Ticket.",
  "Download your QR pass, explore athletes, cheer with support votes, and leave comments.",
];

function formatVenue(event: {
  venue?: string | { name?: string | null; city?: string | null } | null;
  venueName?: string | null;
  venueCity?: string | null;
}) {
  if (typeof event.venue === "string" && event.venue) return event.venue;
  if (event.venue && typeof event.venue === "object") {
    const parts = [event.venue.name, event.venue.city].filter(Boolean);
    if (parts.length) return parts.join(", ");
  }
  const parts = [event.venueName, event.venueCity].filter(Boolean);
  return parts.length ? parts.join(", ") : "Venue TBA";
}

function eventStatusTone(status: string): "live" | "success" | "info" | "warning" {
  if (status === "LIVE") return "live";
  if (status === "PUBLISHED") return "success";
  if (status === "COMPLETED") return "info";
  return "warning";
}

export default function PublicHomePage() {
  const navigate = useNavigate();
  const events = usePublicEvents();
  const [joinCode, setJoinCode] = useState("");

  return (
    <PublicLayout>
      {/* Hero Section with authentic athletic photography & theme-native presenter lockup */}
      <section className="hero-showcase" aria-labelledby="home-hero-heading">
        <img src={heroAthletesImg} alt="" className="hero-showcase-bg" aria-hidden="true" />
        <div className="public-hero">
          <div className="public-hero-copy">
            <div className="presenter-lockup">
              <span>Presented by</span>
              <strong>{sahakshBrand.presentedBy}</strong>
            </div>
            <p className="eyebrow">{sahakshBrand.taglineSlash}</p>
            <h1 id="home-hero-heading">
              More Than a League.
              <br />
              <em>A Movement</em> for a Fitter Community.
            </h1>
            <p>{aboutContent.hero.subheading}</p>
            <div className="hero-ambition-line">
              <span>{sahakshBrand.positioning}</span>
              <span aria-hidden="true">·</span>
              <strong>{sahakshBrand.ambitionLine}</strong>
            </div>
            <div className="hero-actions">
              <a className="button" href="#events">
                <Flame size={16} aria-hidden="true" /> Explore Live &amp; Upcoming Events
              </a>
              <Link className="button secondary" to="/join">
                <QrCode size={16} aria-hidden="true" /> Register via Gym Code
              </Link>
              <a className="button secondary" href="#about">
                Our Story &amp; Vision
              </a>
            </div>
          </div>

          <aside className="hero-board" aria-label="Join via organization code">
            <p className="eyebrow">Quick Athlete &amp; Visitor Entry</p>
            <strong>Have a gym or club code?</strong>
            <form
              className="form-grid"
              style={{ marginTop: 12 }}
              onSubmit={(e) => {
                e.preventDefault();
                const clean = joinCode.trim();
                if (clean) navigate(`/join/${encodeURIComponent(clean)}`);
              }}
            >
              <label>
                Organization Invite Code or Slug
                <input
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  placeholder="e.g. IRONFO-3A9F12"
                  required
                />
              </label>
              <Button type="submit">
                Continue to Registration <ArrowRight size={15} aria-hidden="true" />
              </Button>
            </form>
          </aside>
        </div>
      </section>

      {/* Featured Events & Athlete Rosters */}
      <section className="public-paths" id="events" aria-labelledby="events-heading">
        <div className="panel-heading" style={{ marginBottom: 20, flexWrap: "wrap", alignItems: "flex-end" }}>
          <div className="section-heading">
            <p className="eyebrow">Featured Events</p>
            <h2 id="events-heading">Events &amp; Athlete Rosters</h2>
          </div>
          {events.data?.length ? (
            <StatusBadge tone="info">{events.data.length} Active Event(s)</StatusBadge>
          ) : null}
        </div>
        {events.isLoading && <p className="muted">Loading published events…</p>}
        {events.data?.length ? (
          <div className="public-card-grid">
            {events.data.map((ev) => {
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

                    <h3>{ev.name}</h3>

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
      </section>

      {/* Registration Paths */}
      <section className="public-paths" id="paths" aria-labelledby="paths-heading">
        <div className="section-heading" style={{ marginBottom: 18 }}>
          <p className="eyebrow">How to join</p>
          <h2 id="paths-heading">Steps to register as a Participant or Visitor</h2>
        </div>
        <div className="split-page">
          <aside className="hero-board">
            <StatusBadge tone="live">01 · Athlete Track</StatusBadge>
            <strong>Register as a Participant</strong>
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
            <StatusBadge tone="info">02 · Spectator Track</StatusBadge>
            <strong>Register as a Visitor</strong>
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
    </PublicLayout>
  );
}
