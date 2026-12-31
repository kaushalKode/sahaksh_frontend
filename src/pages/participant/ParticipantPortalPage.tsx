import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { CalendarDays, ExternalLink, MapPin, Save, Trophy } from "../../components/LeagueIcons";
import { Link } from "react-router-dom";
import { QrTicketPass } from "../../components/QrCodeCard";
import { ReferralPanel } from "../../components/ReferralPanel";
import { Button, ErrorState, LoadingState, Panel, StatCard, StatusBadge } from "../../components/ui";
import { useAuth } from "../../features/auth/AuthProvider";
import { authApi } from "../../features/auth/auth";
import {
  useMyTickets,
  useParticipantEvents,
  useParticipantStats,
  useUploadAvatar,
} from "../../features/events/hooks";
import { SessionShell } from "../../layouts/SessionShell";
import type { RegistrationCompetition } from "../../types/api";
import {
  asRecord,
  errorMessage,
  formatDateTime,
  formatWeightRange,
  idOf,
  weighInStatusLabel,
} from "../../utils/format";
import { BIO_CHAR_LIMIT, charCount, limitChars } from "../../utils/textLimits";
import { sanitizeUsername } from "../../utils/username";

function venueLabel(event?: {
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

export default function ParticipantPortalPage() {
  const { session, isRestoring } = useAuth();
  const queryClient = useQueryClient();
  const participantId = idOf(session?.participant);

  const statsQuery = useParticipantStats(participantId || undefined);
  const eventsQuery = useParticipantEvents(participantId || undefined);
  const ticketsQuery = useMyTickets();
  const uploadAvatar = useUploadAvatar();

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [age, setAge] = useState("");
  const [weight, setWeight] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [bio, setBio] = useState("");
  const [facebookUrl, setFacebookUrl] = useState("");
  const [instagramUrl, setInstagramUrl] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [groupByCategory, setGroupByCategory] = useState(true);

  const categoryOptions = useMemo(() => {
    const map = new Map<string, string>();
    (eventsQuery.data ?? []).forEach((reg) => {
      reg.competitions?.forEach((entry) => {
        if (entry.category?.name) {
          map.set(entry.category.name, formatWeightRange(entry.category));
        }
      });
    });
    return Array.from(map.entries()).map(([name, range]) => ({ name, range }));
  }, [eventsQuery.data]);

  useEffect(() => {
    if (session?.user) {
      setName(session.user.name ?? "");
      setUsername(session.user.username ?? "");
      setAge(session.user.age ? String(session.user.age) : "");
      setWeight(session.user.weight ? String(session.user.weight) : "");
      setAvatarUrl(session.user.avatarUrl ?? "");
      setBio(limitChars(session.user.bio ?? "", BIO_CHAR_LIMIT));
      setFacebookUrl(session.user.facebookUrl ?? "");
      setInstagramUrl(session.user.instagramUrl ?? "");
      setWhatsappNumber(session.user.whatsappNumber ?? "");
    }
  }, [session?.user]);

  const updateProfile = useMutation({
    mutationFn: authApi.updateMe,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["auth", "session"] });
      if (participantId) {
        queryClient.invalidateQueries({ queryKey: ["participants", participantId, "stats"] });
      }
      queryClient.invalidateQueries({ queryKey: ["tickets", "me"] });
    },
  });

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

  const stats = statsQuery.data?.stats;
  const receivedComments = statsQuery.data?.comments ?? [];

  return (
    <SessionShell>
      <div className="portal-page">
        <header className="portal-header">
          <p className="eyebrow">Participant portal</p>
          <h1>
            {session.user.name}
            {session.user.username ? ` (@${session.user.username})` : ""}
          </h1>
          <p>
            Get ready for your local challenge. Update your profile, read encouragement from supporters, download
            your QR ticket and check the rules, schedule and venue before the day.
          </p>
          {participantId && (
            <div className="form-actions" style={{ marginTop: 10 }}>
              <Link className="button secondary" to={`/athletes/${participantId}`}>
                <ExternalLink size={14} aria-hidden="true" /> View public athlete card
              </Link>
            </div>
          )}
        </header>

        <ReferralPanel userId={session.user.id} referralCode={session.user.referralCode} />

        <section className="metric-grid" style={{ marginBottom: 18 }}>
          <StatCard
            label="Events registered"
            value={String(stats?.totalEvents ?? eventsQuery.data?.length ?? 0)}
            meta="Active & past events"
          />
          <StatCard
            label="Competitions"
            value={String(stats?.totalCompetitions ?? 0)}
            meta="Total entries"
            tone="blue"
          />
          <StatCard
            label="Support votes"
            value={String(stats?.totalVotesReceived ?? 0)}
            meta="Pre-event cheers"
            tone="green"
          />
          <StatCard
            label="Comments received"
            value={String(stats?.totalComments ?? 0)}
            meta="Community notes"
            tone="amber"
          />
        </section>

        <div className="portal-grid">
          <Panel title="Edit athlete profile" eyebrow="DP, name, bio & stats">
            {avatarUrl && (
              <div className="profile-avatar-row">
                <img src={avatarUrl} alt={name || session.user.name} className="profile-avatar" />
                <span className="muted">Current profile photo</span>
              </div>
            )}
            <form
              className="form-grid"
              onSubmit={(e) => {
                e.preventDefault();
                updateProfile.mutate({
                  name: name.trim(),
                  username: username.trim() || undefined,
                  age: age ? Number(age) : undefined,
                  weight: weight ? Number(weight) : undefined,
                  bio: limitChars(bio.trim(), BIO_CHAR_LIMIT) || undefined,
                  facebookUrl: facebookUrl.trim() || undefined,
                  instagramUrl: instagramUrl.trim() || undefined,
                  whatsappNumber: whatsappNumber.trim() || undefined,
                });
              }}
            >
              <label>
                Full name
                <input value={name} onChange={(e) => setName(e.target.value)} required />
              </label>
              <label>
                Unique username
                <input
                  value={username}
                  onChange={(e) => setUsername(sanitizeUsername(e.target.value))}
                />
              </label>
              <label>
                Age
                <input type="number" min={5} max={120} value={age} onChange={(e) => setAge(e.target.value)} />
              </label>
              <label>
                Weight (kg)
                <input
                  type="number"
                  step="0.1"
                  min={20}
                  max={400}
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                />
              </label>
              <label className="full-span">
                Display picture
                <input className="file-input" type="file" accept="image/*" disabled={uploadAvatar.isPending} onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) uploadAvatar.mutate(file);
                }} />
                <small className="muted">Image files up to 10 MB.</small>
                {uploadAvatar.error && <small className="field-error" role="alert">{errorMessage(uploadAvatar.error)}</small>}
                {uploadAvatar.isSuccess && <small className="success-message" role="status">Display picture uploaded.</small>}
              </label>
              <label className="full-span">
                Bio
                <textarea
                  rows={3}
                  maxLength={BIO_CHAR_LIMIT}
                  value={bio}
                  onChange={(e) => setBio(limitChars(e.target.value, BIO_CHAR_LIMIT))}
                  placeholder="Your lifting PRs, gym, training bio…"
                />
                <small className="muted">{charCount(bio)}/{BIO_CHAR_LIMIT} characters</small>
              </label>
              <label>Facebook profile URL<input type="url" value={facebookUrl} onChange={(e) => setFacebookUrl(e.target.value)} placeholder="https://facebook.com/…" /></label>
              <label>Instagram profile URL<input type="url" value={instagramUrl} onChange={(e) => setInstagramUrl(e.target.value)} placeholder="https://instagram.com/…" /></label>
              <label>WhatsApp number<input type="tel" value={whatsappNumber} onChange={(e) => setWhatsappNumber(e.target.value)} placeholder="+91…" /></label>
              {updateProfile.error && (
                <p className="field-error" role="alert">
                  {errorMessage(updateProfile.error)}
                </p>
              )}
              {updateProfile.isSuccess && (
                <p className="success-message" role="status">
                  Profile updated!
                </p>
              )}
              <Button disabled={updateProfile.isPending}>
                <Save size={15} aria-hidden="true" /> {updateProfile.isPending ? "Saving…" : "Save details"}
              </Button>
            </form>
          </Panel>

          <Panel title="Comments on my profile" eyebrow="Supporter feedback">
            <div className="event-list">
              {statsQuery.isLoading && <p className="muted">Loading comments…</p>}
              {receivedComments.length ? (
                receivedComments.map((c) => (
                  <article className="event-row" key={c.id}>
                    <div>
                      <h3>
                        {c.author?.name ?? "Supporter"}
                        {c.competition?.name ? ` · ${c.competition.name}` : ""}
                      </h3>
                      <p>{c.body}</p>
                      <small className="muted">{formatDateTime(c.createdAt)}</small>
                    </div>
                  </article>
                ))
              ) : (
                !statsQuery.isLoading && <p className="muted">No supporter comments received yet.</p>
              )}
            </div>
          </Panel>

          <Panel title="My QR tickets" eyebrow="Download pass">
            <div className="ticket-pass-grid">
              {ticketsQuery.isLoading && <p className="muted">Loading tickets…</p>}
              {ticketsQuery.data?.length
                ? ticketsQuery.data.map((ticket) => <QrTicketPass key={idOf(ticket)} ticket={ticket} />)
                : !ticketsQuery.isLoading && (
                    <p className="muted">
                      Your participant QR ticket is automatically issued once payment for an event registration is
                      completed.
                    </p>
                  )}
            </div>
          </Panel>
        </div>

        <div style={{ marginTop: 18 }}>
        <Panel
          title="Registered event details & competition rules"
          eyebrow="Schedule, venue & procedures"
          className="full-span"
        >
          <p className="muted" style={{ marginBottom: 12 }}>
            <strong>Weigh-in notice:</strong> Final category will be labeled at the time of weigh-in by organisers.
            Validated entries display <b>Category Validated</b> once organisers complete weigh-in.
          </p>

          {categoryOptions.length > 0 && (
            <div className="roster-toolbar" style={{ marginBottom: 14 }}>
              <div className="filter-pills" role="tablist" aria-label="Filter your entries by category">
                <button
                  type="button"
                  role="tab"
                  aria-selected={categoryFilter === "ALL"}
                  className={`filter-pill ${categoryFilter === "ALL" ? "active" : ""}`}
                  onClick={() => setCategoryFilter("ALL")}
                >
                  All Categories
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

          <div className="event-list" style={{ maxHeight: "none" }}>
            {eventsQuery.isLoading && <p className="muted">Loading registered events…</p>}
            {eventsQuery.data?.length ? (
              eventsQuery.data.map((reg) => {
                const ev = typeof reg.event === "object" && reg.event ? reg.event : undefined;
                const eo = asRecord(reg.eventOrganization);
                const org = asRecord(eo.organization);
                const filteredEntries = (reg.competitions ?? []).filter((entry) =>
                  categoryFilter === "ALL" ? true : entry.category?.name === categoryFilter,
                );

                const renderEntryRow = (entry: RegistrationCompetition) => {
                  const comp = entry.competition;
                  const validated = entry.weighInStatus === "FINALIZED";
                  return (
                    <article className="event-row" key={idOf(entry)}>
                      <div>
                        <div className="row-actions" style={{ justifyContent: "flex-start", gap: 8, marginBottom: 4 }}>
                          <h3 style={{ margin: 0 }}>
                            <Trophy size={14} style={{ verticalAlign: "text-bottom", marginRight: 6 }} />
                            {comp?.name ?? "Competition"}
                          </h3>
                          <StatusBadge tone={entry.category ? "info" : "neutral"}>
                            {entry.category
                              ? `${entry.category.name} (${formatWeightRange(entry.category)})`
                              : "Uncategorized"}
                          </StatusBadge>
                          <StatusBadge tone={validated ? "success" : "warning"}>
                            {weighInStatusLabel(entry.weighInStatus)}
                          </StatusBadge>
                        </div>
                        <p className="muted">
                          {comp?.type ?? "FITNESS"} · Entry: {entry.status}
                          {entry.registeredWeight !== null && entry.registeredWeight !== undefined
                            ? ` · Registered weight: ${entry.registeredWeight} kg`
                            : ""}
                          {entry.weighInWeight !== null && entry.weighInWeight !== undefined
                            ? ` · Official weigh-in: ${entry.weighInWeight} kg`
                            : ""}
                        </p>
                        <p style={{ marginTop: 4 }}>
                          <b>Rules / Procedure:</b>{" "}
                          {comp?.rules || "Standard competition rules apply at the venue."}
                        </p>
                      </div>
                      {ev?.slug && comp?.id && (
                        <Link className="button secondary" to={`/events/${ev.slug}/competitions/${comp.id}`}>
                          View competition
                        </Link>
                      )}
                    </article>
                  );
                };

                const groupedEntries = new Map<string, { label: string; range: string; items: RegistrationCompetition[] }>();
                if (groupByCategory) {
                  filteredEntries.forEach((entry) => {
                    const key = entry.category?.name ?? "__UNCATEGORIZED__";
                    const existing = groupedEntries.get(key) ?? {
                      label: entry.category?.name ?? "Uncategorized",
                      range: entry.category ? formatWeightRange(entry.category) : "Open / No weight limit",
                      items: [],
                    };
                    existing.items.push(entry);
                    groupedEntries.set(key, existing);
                  });
                }

                return (
                  <article className="panel" key={idOf(reg)} style={{ padding: 16 }}>
                    <div className="row-actions" style={{ justifyContent: "space-between", width: "100%" }}>
                      <div>
                        <p className="eyebrow">
                          {reg.registrationNo ?? "Registration"} · {String(org.name ?? "Organization")}
                        </p>
                        <h3>{ev?.name ?? "Event"}</h3>
                      </div>
                      <StatusBadge tone={reg.status === "CONFIRMED" ? "success" : "warning"}>
                        {reg.status ?? "PENDING"}
                      </StatusBadge>
                    </div>
                    {ev && (
                      <p className="muted" style={{ marginTop: 6 }}>
                        <CalendarDays size={14} style={{ verticalAlign: "text-bottom", marginRight: 6 }} />
                        {formatDateTime(ev.startAt)} — {formatDateTime(ev.endAt)} ·{" "}
                        <MapPin size={14} style={{ verticalAlign: "text-bottom", margin: "0 6px" }} />
                        {venueLabel(ev)}
                      </p>
                    )}
                    <div className="event-list" style={{ marginTop: 12 }}>
                      {filteredEntries.length ? (
                        groupByCategory ? (
                          Array.from(groupedEntries.entries()).map(([groupKey, group]) => (
                            <div className="category-group-block" key={groupKey}>
                              <div className="category-group-head">
                                <strong>{group.label}</strong>
                                <span className="muted">
                                  {group.range} · {group.items.length} entry(s)
                                </span>
                              </div>
                              {group.items.map(renderEntryRow)}
                            </div>
                          ))
                        ) : (
                          filteredEntries.map(renderEntryRow)
                        )
                      ) : (
                        <p className="muted">No competition entries match this category filter.</p>
                      )}
                    </div>
                  </article>
                );
              })
            ) : (
              !eventsQuery.isLoading && (
                <p className="muted">
                  You have not registered for any events yet. Ask your organization for an invite link or{" "}
                  <Link to="/join">join with an organization code</Link>.
                </p>
              )
            )}
          </div>
        </Panel>
        </div>
      </div>
    </SessionShell>
  );
}
