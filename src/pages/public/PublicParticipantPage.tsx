import { ArrowLeft } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { PublicLayout } from "../../components/PublicLayout";
import { ErrorState, LoadingState, Panel, StatCard, StatusBadge } from "../../components/ui";
import { usePublicParticipant } from "../../features/events/hooks";
import { errorMessage, formatDateTime, idOf } from "../../utils/format";

export default function PublicParticipantPage() {
  const { participantId } = useParams();
  const profileQuery = usePublicParticipant(participantId);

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
              <p className="eyebrow">Athlete profile</p>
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
            </div>
          </div>
          {participant.bio && <p>{participant.bio}</p>}
        </header>

        <section className="metric-grid" style={{ marginBottom: 18 }}>
          <StatCard label="Events" value={String(stats.totalEvents)} meta="Participated" />
          <StatCard label="Competitions" value={String(stats.totalCompetitions)} meta="Entries" tone="blue" />
          <StatCard label="Support votes" value={String(stats.totalVotesReceived)} meta="Pre-event support" tone="green" />
          <StatCard label="Comments" value={String(stats.totalComments)} meta="Supporter notes" tone="amber" />
        </section>

        <div className="portal-grid">
          <Panel title="Events & competition results" eyebrow="League history">
            <div className="event-list" style={{ maxHeight: "none" }}>
              {registrations.length ? (
                registrations.map((reg) => (
                  <article className="event-row" key={reg.id}>
                    <div>
                      <h3>
                        <Link to={`/events/${reg.event.slug}`}>{reg.event.name}</Link>
                      </h3>
                      <p className="muted">
                        {reg.organization?.name ?? "Organization"} · {formatDateTime(reg.event.startAt)}
                      </p>
                      {reg.competitions.map((c) => (
                        <p key={c.id}>
                          <b>{c.competition.name}</b>
                          {c.category ? ` (${c.category.name})` : ""}
                          {c.result?.rank ? ` · Rank #${c.result.rank}` : ""}
                          {c.result?.score !== undefined && c.result?.score !== null
                            ? ` · Score ${c.result.score}`
                            : ""}
                        </p>
                      ))}
                    </div>
                    <StatusBadge tone={reg.status === "CONFIRMED" ? "success" : "warning"}>{reg.status}</StatusBadge>
                  </article>
                ))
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
                        {c.author?.name ?? "Visitor"}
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
