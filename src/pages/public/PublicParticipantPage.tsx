import { useMemo, useState } from "react";
import { ArrowLeft, Building2 } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { PublicLayout } from "../../components/PublicLayout";
import { PublicSocialLinks } from "../../components/PublicSocialLinks";
import { ErrorState, LoadingState, Panel, StatusBadge } from "../../components/ui";
import { usePublicParticipant } from "../../features/events/hooks";
import { errorMessage, formatDateTime, formatScore, formatWeightRange, idOf, weighInStatusLabel } from "../../utils/format";

export default function PublicParticipantPage() {
  const { participantId } = useParams();
  const profileQuery = usePublicParticipant(participantId);
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [groupByCategory, setGroupByCategory] = useState(false);

  const categoryOptions = useMemo(() => {
    const map = new Map<string, string>();
    (profileQuery.data?.registrations ?? []).forEach((reg) => {
      reg.competitions.forEach((c) => {
        if (c.category?.name) map.set(c.category.name, formatWeightRange(c.category));
      });
    });
    return Array.from(map.entries()).map(([name, range]) => ({ name, range }));
  }, [profileQuery.data?.registrations]);

  if (profileQuery.isLoading) {
    return (
      <PublicLayout>
        <LoadingState />
      </PublicLayout>
    );
  }
  if (profileQuery.error || !profileQuery.data) {
    return (
      <PublicLayout>
        <ErrorState message={errorMessage(profileQuery.error, "Athlete profile not found.")} />
      </PublicLayout>
    );
  }

  const { participant, stats, registrations, comments } = profileQuery.data;
  const associatedGyms = Array.from(new Set(registrations.map((registration) => registration.organization?.name).filter(Boolean)));

  return (
    <PublicLayout>
      <div className="page">
        <div className="row-actions" style={{ marginBottom: 14 }}>
          <Link className="text-link" to="/">
            <ArrowLeft size={14} /> Back to events
          </Link>
        </div>

        <header className="workspace-header">
          <div className="profile-avatar-row">
            {participant.avatarUrl && (
              <img src={participant.avatarUrl} alt={participant.displayName} className="profile-avatar" />
            )}
            <div>
              <p className="eyebrow">Meet your local fitness community</p>
              <h1>
                {participant.displayName}
                {participant.username ? ` (@${participant.username})` : ""}
              </h1>
              <p className="muted">
                {participant.age ? `${participant.age} yrs` : "Age —"} ·{" "}
                {participant.weight !== null && participant.weight !== undefined
                  ? `${participant.weight} kg`
                  : "Weight —"}
              </p>
              <p className="participant-associated-gym">
                Gym: <strong>{associatedGyms.length ? associatedGyms.join(", ") : "Independent"}</strong>
              </p>
              <PublicSocialLinks facebookUrl={participant.facebookUrl} instagramUrl={participant.instagramUrl} whatsappNumber={participant.whatsappNumber} />
            </div>
          </div>
          {participant.bio && <p>{participant.bio}</p>}
        </header>

        <section className="participant-profile-stat-grid" aria-label="Participant statistics">
          <article className="participant-profile-stat"><span>Events</span><strong>{stats.totalEvents}</strong><small>Participated</small></article>
          <article className="participant-profile-stat"><span>Competitions</span><strong>{stats.totalCompetitions}</strong><small>Entries</small></article>
          <article className="participant-profile-stat"><span>Support votes</span><strong>{stats.totalVotesReceived}</strong><small>Pre-event support</small></article>
          <article className="participant-profile-stat"><span>Comments</span><strong>{stats.totalComments}</strong><small>Supporter notes</small></article>
        </section>

        <div className="portal-grid">
          <Panel title="Local challenges & competition results" eyebrow="Every effort has a story">
            {categoryOptions.length > 0 && (
              <div className="roster-toolbar" style={{ marginBottom: 12 }}>
                <div className="filter-pills" role="tablist" aria-label="Filter competitions by category">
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
              {registrations.length ? (
                registrations
                  .filter((reg) =>
                    categoryFilter === "ALL"
                      ? true
                      : reg.competitions.some((c) => c.category?.name === categoryFilter),
                  )
                  .map((reg) => {
                    const comps = reg.competitions.filter((c) =>
                      categoryFilter === "ALL" ? true : c.category?.name === categoryFilter,
                    );
                    const groups = new Map<string, typeof comps>();
                    if (groupByCategory) {
                      comps.forEach((c) => {
                        const key = c.category?.name ?? "Uncategorized";
                        const list = groups.get(key) ?? [];
                        list.push(c);
                        groups.set(key, list);
                      });
                    }
                    return (
                      <article className="event-row" key={reg.id}>
                        <div style={{ display: "grid", gap: 6 }}>
                          <h3>
                            <Link to={`/events/${reg.event.slug}`}>{reg.event.name}</Link>
                          </h3>
                          <p className="muted">
                            {reg.organization?.name ?? "Organization"} · {formatDateTime(reg.event.startAt)}
                          </p>
                          {groupByCategory ? (
                            Array.from(groups.entries()).map(([catName, entries]) => (
                              <div className="category-group-block" key={catName} style={{ padding: 10 }}>
                                <div className="category-group-head">
                                  <strong>{catName}</strong>
                                </div>
                                {entries.map((c) => (
                                  <div
                                    key={c.id}
                                    style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}
                                  >
                                    <b>{c.competition.name}</b>
                                    {c.category && (
                                      <StatusBadge tone="info">
                                        {c.category.name} ({formatWeightRange(c.category)})
                                      </StatusBadge>
                                    )}
                                    <StatusBadge tone={c.weighInStatus === "FINALIZED" ? "success" : "warning"}>
                                      {weighInStatusLabel(c.weighInStatus)}
                                    </StatusBadge>
                                    {c.result?.rank ? <span>· Rank #{c.result.rank}</span> : null}
                                    {c.result?.score !== undefined && c.result?.score !== null ? (
                                      <span>· Score {formatScore(c.result.score)}</span>
                                    ) : null}
                                  </div>
                                ))}
                              </div>
                            ))
                          ) : (
                            comps.map((c) => (
                              <div
                                key={c.id}
                                style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}
                              >
                                <b>{c.competition.name}</b>
                                {c.category ? (
                                  <StatusBadge tone="info">
                                    {c.category.name} ({formatWeightRange(c.category)})
                                  </StatusBadge>
                                ) : (
                                  <StatusBadge tone="neutral">Uncategorized</StatusBadge>
                                )}
                                <StatusBadge tone={c.weighInStatus === "FINALIZED" ? "success" : "warning"}>
                                  {weighInStatusLabel(c.weighInStatus)}
                                </StatusBadge>
                                {c.result?.rank ? <span>· Rank #{c.result.rank}</span> : null}
                                {c.result?.score !== undefined && c.result?.score !== null ? (
                                  <span>· Score {formatScore(c.result.score)}</span>
                                ) : null}
                              </div>
                            ))
                          )}
                        </div>
                        <StatusBadge tone={reg.status === "CONFIRMED" ? "success" : "warning"}>{reg.status}</StatusBadge>
                      </article>
                    );
                  })
              ) : (
                <p className="muted">No public event entries recorded yet.</p>
              )}
            </div>
          </Panel>

          <Panel title="Recent comments" eyebrow="Supporter notes">
            <div className="event-list">
              {comments.length ? (
                comments.map((c) => (
                  <article className="event-row" key={idOf(c)}>
                    <div>
                      <h3>
                        {c.author?.name ?? "Visitor"}{c.author?.username ? ` (${c.author.username})` : ""}{" "}
                        <StatusBadge tone="warning"><Building2 size={10} aria-hidden="true" /> {c.author?.organizationMembers?.[0]?.organization?.name ?? registrations.find((entry) => idOf(entry.event) === c.eventId)?.organization?.name ?? "Event Member"}</StatusBadge>
                        {c.competition?.name ? ` · ${c.competition.name}` : ""}
                      </h3>
                      <p>{c.body}</p>
                      <small className="muted">{formatDateTime(c.createdAt)}</small>
                    </div>
                  </article>
                ))
              ) : (
                <p className="muted">No comments received yet.</p>
              )}
            </div>
          </Panel>
        </div>
      </div>
    </PublicLayout>
  );
}
