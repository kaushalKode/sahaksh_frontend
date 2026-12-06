import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  CircleAlert,
  Clock3,
  QrCode,
  Radio,
  ScanLine,
  Send,
  Trophy,
  Users,
} from "lucide-react";
import { useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ErrorState,
  LoadingState,
  Panel,
  StatCard,
  StatusBadge,
} from "../../components/ui";
import {
  useAnalytics,
  useCheckins,
  useCompetitions,
  useEvents,
  useEventPricing,
  useRegistrations,
  useTickets,
} from "../../features/events/hooks";
import { useUiStore } from "../../app/store/uiStore";

const stages = [
  "Configure",
  "Register",
  "Check-in",
  "Compete",
  "Vote",
  "Score",
  "Rank",
  "Analyze",
];
const formatCurrency = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
const asRecord = (value: unknown) => value && typeof value === "object" ? value as Record<string, unknown> : {};
const nestedText = (value: unknown, fallback: string) => {
  const record = asRecord(value);
  return typeof record.name === "string" ? record.name : typeof record.displayName === "string" ? record.displayName : fallback;
};
const participantName = (registration: unknown) => {
  const record = asRecord(registration);
  const participant = asRecord(record.participantId ?? record.participant);
  return nestedText(participant.userId ?? participant, "Participant pending");
};
const ticketLabel = (ticket: unknown) => {
  const record = asRecord(ticket);
  return typeof record.ticketNo === "string" ? record.ticketNo : typeof record.id === "string" ? record.id.slice(-8) : "Ticket";
};
export default function CommandCenter() {
  const { data: events, isLoading, error } = useEvents();
  const { activeEventId, setActiveEventId } = useUiStore();
  const event = useMemo(
    () =>
      events?.find((item) => (item.id ?? item._id) === activeEventId) ??
      events?.[0],
    [events, activeEventId],
  );
  const eventId = event && (event.id ?? event._id);
  const analytics = useAnalytics(eventId);
  const competitions = useCompetitions(eventId);
  const registrations = useRegistrations(eventId);
  const pricing = useEventPricing(eventId);
  const tickets = useTickets(eventId);
  const checkins = useCheckins(eventId);
  useEffect(() => {
    if (eventId && activeEventId !== eventId) setActiveEventId(eventId);
  }, [activeEventId, eventId, setActiveEventId]);
  if (isLoading) return <LoadingState />;
  if (error)
    return <ErrorState message={(error as { message?: string }).message} />;
  if (!event || !eventId)
    return (
      <section className="empty-command">
        <p className="eyebrow">Command center</p>
        <h1>Choose an event to begin operations.</h1>
        <p>
          Create or assign an event through the API, then it will appear here
          with live operational telemetry.
        </p>
        <Link className="button" to="/admin/events">
          Open event management <ArrowUpRight size={16} />
        </Link>
      </section>
    );
  const a = analytics.data;
  return (
    <div className="command">
      <section className="hero-panel">
        <div>
          <div className="hero-flags">
            <StatusBadge tone="live">{event.status}</StatusBadge>
            <span className="eyebrow">EVENT COMMAND CENTER</span>
          </div>
          <h1>{event.name}</h1>
          <p>
            {(typeof event.venue === "string"
              ? event.venue
              : event.venue?.name || event.venueName) || "Venue to be confirmed"} ·{" "}
            {new Date(event.startAt).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </p>
        </div>
        <div className="hero-actions">
          <button type="button" className="button secondary">
            <Clock3 size={16} aria-hidden="true" /> Event clock
          </button>
          <button type="button" className="button">
            <Radio size={16} aria-hidden="true" /> Broadcast update
          </button>
        </div>
      </section>
      <ol className="pipeline" aria-label="Event lifecycle stages">
        {stages.map((stage, index) => (
          <li className={index < 3 ? "done" : undefined} key={stage}>
            <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
            {stage}
          </li>
        ))}
      </ol>
      <section className="metric-grid">
        <StatCard
          label="Registrations"
          value={String(a?.registrations ?? "—")}
          meta={`${registrations.data?.length ?? 0} loaded records`}
        />
        <StatCard
          label="Live competitions"
          value={String(
            competitions.data?.filter((c) => c.status === "LIVE").length ?? 0,
          )}
          meta={`${a?.competitions ?? 0} total disciplines`}
          tone="amber"
        />
        <StatCard
          label="Paid revenue"
          value={a ? formatCurrency(a.revenue) : "—"}
          meta={`${a?.paidOrders ?? 0} paid orders`}
          tone="green"
        />
        <StatCard
          label="Audience activity"
          value={String(a?.liveVotes ?? "—")}
          meta={`${a?.preEventSupports ?? 0} pre-event supports`}
          tone="blue"
        />
      </section>
      <section className="dashboard-grid">
        <Panel
          title="Competition floor status"
          eyebrow="Official event telemetry"
          action={<StatusBadge tone="live">Live operations</StatusBadge>}
          className="floor"
        >
          <div className="floor-head">
            <div>
              <span className="eyebrow">Current operational stage</span>
              <h3>
                {competitions.data?.find((c) => c.status === "LIVE")?.name ??
                  "No live competition"}
              </h3>
            </div>
            <div className="timer">
              04:12<small>HEAT WINDOW</small>
            </div>
          </div>
          <div className="lane-grid">
            {competitions.data?.slice(0, 4).map((competition, index) => (
              <article className="lane" key={competition.id ?? competition._id}>
                <div>
                  <span>LANE {String(index + 1).padStart(2, "0")}</span>
                  <StatusBadge
                    tone={competition.status === "LIVE" ? "live" : "neutral"}
                  >
                    {competition.status}
                  </StatusBadge>
                </div>
                <h3>{competition.name}</h3>
                <p>{competition.type}</p>
                <strong>
                  {competition.votingEnabled
                    ? "Voting enabled"
                    : "Official scoring"}
                </strong>
              </article>
            )) ?? (
              <p className="muted">
                Competition telemetry will appear after configuration.
              </p>
            )}
          </div>
        </Panel>
        <Panel title="Fast QR gate scanner" eyebrow="Gate & check-in" className="gate">
          <div className="scanner">
            <QrCode size={42} aria-hidden="true" />
            <span>
              <i aria-hidden="true" /> READY TO SCAN
            </span>
            <ScanLine aria-hidden="true" />
          </div>
          <div className="quick-stat">
            <span>CHECK-INS RECORDED</span>
            <strong>{checkins.data?.length ?? 0}</strong>
          </div>
          <Link to="/admin/checkins" className="text-link">
            Open check-in desk <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </Panel>
        <Panel
          title="Operational alerts"
          eyebrow="Attention queue"
          className="alerts"
        >
          {[
            {
              icon: CircleAlert,
              text: "Review registrations awaiting confirmation.",
              count: registrations.data?.length ?? 0,
            },
            {
              icon: CheckCircle2,
              text: "Verified results remain separate from LIVE scoring.",
              count: 0,
            },
            {
              icon: Activity,
              text: "Audience support and live score are independently tracked.",
              count: a?.liveVotes ?? 0,
            },
          ].map(({ icon: Icon, text, count }) => (
            <div className="alert-row" key={text}>
              <Icon aria-hidden="true" />
              <span>{text}</span>
              <b>{count}</b>
            </div>
          ))}
        </Panel>
        <Panel
          title="Gym standings"
          eyebrow="Rankings snapshot"
          className="standings"
        >
          <div className="standing">
            <span aria-hidden="true">01</span>
            <div>
              <b>Rankings publish after verified results</b>
              <small>Official scoring authority only</small>
            </div>
            <Trophy aria-hidden="true" />
          </div>
          <div className="standing">
            <span aria-hidden="true">02</span>
            <div>
              <b>Pre-event support</b>
              <small>Participant-specific, never a result metric</small>
            </div>
            <Users aria-hidden="true" />
          </div>
          <div className="standing">
            <span aria-hidden="true">03</span>
            <div>
              <b>Live audience score</b>
              <small>Competition-level audience average</small>
            </div>
            <Send aria-hidden="true" />
          </div>
        </Panel>
      </section>
      <section className="ops-grid">
        <Panel title="Registered participants" eyebrow="Event roster" className="event-data-panel">
          <div className="event-list">{registrations.isLoading && <p className="muted">Loading registrations...</p>}{registrations.data?.length ? registrations.data.slice(0, 6).map((registration, index) => <article className="event-row" key={String(asRecord(registration).id ?? asRecord(registration)._id ?? index)}><div><h3>{participantName(registration)}</h3><p>Event registration</p></div><StatusBadge tone="success">Registered</StatusBadge></article>) : <p className="muted">No participants registered yet.</p>}</div>
        </Panel>
        <Panel title="Competitions" eyebrow="Configured disciplines" className="event-data-panel">
          <div className="event-list">{competitions.data?.length ? competitions.data.map((competition) => <article className="event-row" key={competition.id ?? competition._id}><div><h3>{competition.name}</h3><p>{competition.type}</p></div><StatusBadge tone={competition.status === "LIVE" ? "live" : "neutral"}>{competition.status}</StatusBadge></article>) : <p className="muted">No competitions configured.</p>}</div>
        </Panel>
        <Panel title="Pricing" eyebrow="Current event prices" className="event-data-panel">
          <div className="event-list">{pricing.data?.filter((price) => price.status !== "INACTIVE").length ? pricing.data.filter((price) => price.status !== "INACTIVE").map((price) => <article className="event-row" key={price.id ?? price._id}><div><h3>{price.chargeType.replace(/_/g, " ")}</h3><p>{price.currency}</p></div><strong>{formatCurrency(price.amount)}</strong></article>) : <p className="muted">No active pricing configured.</p>}</div>
        </Panel>
        <Panel title="Tickets" eyebrow="Visitor access" className="event-data-panel">
          <div className="event-list">{tickets.isLoading && <p className="muted">Loading tickets...</p>}{tickets.data?.length ? tickets.data.slice(0, 6).map((ticket, index) => <article className="event-row" key={String(asRecord(ticket).id ?? asRecord(ticket)._id ?? index)}><div><h3>{ticketLabel(ticket)}</h3><p>Visitor ticket</p></div><StatusBadge tone={asRecord(ticket).status === "USED" ? "warning" : "success"}>{String(asRecord(ticket).status ?? "VALID")}</StatusBadge></article>) : <p className="muted">No tickets issued yet.</p>}</div>
        </Panel>
      </section>
    </div>
  );
}
