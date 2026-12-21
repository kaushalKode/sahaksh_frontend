import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { eventDayApi } from "../../services/api/eventDay";
import { errorMessage } from "../../utils/format";
import sahakshLogo from "../../assets/sahaksh-league-logo.png";

function safeImage(url: string) {
  try { const parsed = new URL(url, window.location.origin); return ["http:", "https:"].includes(parsed.protocol) ? parsed.href : undefined; } catch { return undefined; }
}

export default function EventDayPage() {
  const { slug = "" } = useParams();
  const query = useQuery({ queryKey: ["event-day", slug], queryFn: ({ signal }) => eventDayApi.publicDisplay(slug, signal), enabled: Boolean(slug), refetchInterval: 10000, refetchIntervalInBackground: false, retry: (count, error) => (error as { status?: number }).status !== 404 && count < 2 });
  if (query.isPending) return <main className="event-day"><p role="status">Loading event display...</p></main>;
  if ((query.error as { status?: number } | null)?.status === 404) return <main className="event-day"><h1>Event display unavailable</h1><p>This display is not available right now.</p></main>;
  if (!query.data) return <main className="event-day"><h1>Unable to load display</h1><p role="alert">{errorMessage(query.error)}</p><button onClick={() => query.refetch()}>Retry</button></main>;
  const { event, settings, competitions, entries, activities, generatedAt } = query.data;
  const categoryGroups = entries ? Array.from(entries.reduce((groups, entry) => {
    const label = entry.category?.name || "Open Category";
    const group = groups.get(label) ?? [];
    group.push(entry);
    groups.set(label, group);
    return groups;
  }, new Map<string, typeof entries>())) : [];

  return <main className="event-day">
    <header><Link to={`/events/${encodeURIComponent(slug)}`}>Sahaksh League</Link><h1>{event.name}</h1><p>Everyday passion. A local stage. Cheer for every effort.</p><p>{event.status} {event.venueName && `· ${event.venueName}`} {event.venueCity && `· ${event.venueCity}`}</p><p role="status">Updated {new Date(generatedAt).toLocaleTimeString()} {query.isFetching ? "· Refreshing..." : query.isError ? "· Connection lost, retrying" : ""}</p></header>
    {settings.showCompetitions && competitions && <section><h2>Competitions</h2>{competitions.length ? <div className="event-day-grid">{competitions.map(c => <article key={c.id}><h3>{c.name}</h3><p>{c.status}</p><p>{c.categories?.map(category => category.name).join(" · ") || "No categories"}</p></article>)}</div> : <p>No competitions available.</p>}</section>}
    {(settings.showParticipants || settings.showScores) && entries && <section className="event-day-participants"><h2>{settings.showScores ? "Participants and scores" : "Participants"}</h2>{entries.length ? categoryGroups.map(([category, group]) => <section className="event-day-category" key={category}><header><h3>{category}</h3><span>{group.length} contestant{group.length === 1 ? "" : "s"}</span></header><div className="event-day-grid">{group.map(entry => {
      const name = entry.participant.displayName || entry.participant.user.name;
      const avatar = safeImage(entry.participant.user.avatarUrl || "");
      return <article className="event-day-contestant" key={entry.entryId}><div className="event-day-card-brand"><img src={sahakshLogo} alt="" /><span>SAHAKSH <b>LEAGUE</b><small>LOCAL FITNESS</small></span></div><div className="event-day-contestant-head">{avatar ? <img src={avatar} alt="" /> : <div className="event-day-avatar-fallback" aria-hidden="true">{name.slice(0, 1).toUpperCase()}</div>}<div><h3>{name}</h3><p>{entry.organization.name} · {entry.competition.name}</p></div></div>{settings.showScores && <><div className="event-day-score"><div><span>Judge score</span><strong>{entry.judgeResult?.score ?? "—"}</strong></div><div><span>Live score total</span><strong>{entry.liveAudienceScore?.total ?? 0}</strong></div></div><div className="event-day-secondary-stats"><span>Average live score <b>{entry.liveAudienceScore?.average == null ? "—" : entry.liveAudienceScore.average.toFixed(2)}</b></span><span>Pre-event support <b>{entry.supportCount ?? 0}</b></span>{entry.judgeResult?.rank != null && <span>Rank <b>#{entry.judgeResult.rank}</b></span>}</div></>}</article>;
    })}</div></section>) : <p>No confirmed entries available.</p>}</section>}
    {settings.showActivities && activities && <section className="event-day-media"><h2>Our community in action</h2>{activities.length ? <div className="event-day-carousel"><div className="event-day-carousel-track">{[...activities, ...activities].map((item, index) => <article className="event-day-media-card" key={`${item.id}-${index >= activities.length ? "copy" : "main"}`} aria-hidden={index >= activities.length || undefined} inert={index >= activities.length || undefined}>{item.type === "IMAGE" && safeImage(item.url) && <img src={safeImage(item.url)} alt={item.title || item.caption || "Event media"} />}{item.type !== "IMAGE" && safeImage(item.url) && <a className="event-day-media-link" href={safeImage(item.url)} target="_blank" rel="noreferrer">View media</a>}<h3>{item.title || "Event media"}</h3>{item.caption && <p>{item.caption}</p>}</article>)}</div></div> : <p>No approved media yet.</p>}</section>}
  </main>;
}
