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
} from "../../components/LeagueIcons";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { CategoryAnalyticsGrid } from "../../components/CategoryAnalyticsGrid";
import {
  ErrorState,
  LoadingState,
  Panel,
  StatCard,
  StatusBadge,
} from "../../components/ui";
import {
  useAnalytics,
  useCategories,
  useCheckins,
  useCompetitions,
  useEvents,
  useEventPricing,
  useEventWeighIns,
  useRegistrations,
  useTickets,
} from "../../features/events/hooks";
import { useUiStore } from "../../app/store/uiStore";
import { useAuth } from "../../features/auth/AuthProvider";
import { isOwner } from "../../features/auth/permissions";
import { operationsApi } from "../../services/api/operations";
import { formatDateTime, formatWeightRange, idOf } from "../../utils/format";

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
  const participant = asRecord(record.participant ?? record.participantId);
  return nestedText(participant.userId ?? participant, "Participant pending");
};
const ticketLabel = (ticket: unknown) => {
  const record = asRecord(ticket);
  return typeof record.ticketNo === "string" ? record.ticketNo : typeof record.id === "string" ? record.id.slice(-8) : "Ticket";
};
export default function CommandCenter() {
  const { session } = useAuth();
  const owner = isOwner(session ?? undefined);
  const { data: events, isLoading, error } = useEvents();
  const { activeEventId, setActiveEventId } = useUiStore();
  const [rosterSearch, setRosterSearch] = useState("");
  const [expandedRosterIds, setExpandedRosterIds] = useState<Set<string>>(new Set());
  const event = useMemo(
    () =>
      events?.find((item) => (item.id ?? item._id) === activeEventId) ??
      events?.[0],
    [events, activeEventId],
  );
  const eventId = event && (event.id ?? event._id);
  const analytics = useAnalytics(eventId);
  const competitions = useCompetitions(eventId);
  const categories = useCategories(eventId);
  const weighIns = useEventWeighIns(eventId);
  const registrations = useRegistrations(eventId);
  const pricing = useEventPricing(eventId);
  const tickets = useTickets(eventId);
  const checkins = useCheckins(eventId);
  const ownerUsers = useQuery({
    queryKey: ["owner", "users"],
    queryFn: ({ signal }) => operationsApi.users(signal),
    enabled: owner,
  });
  const usersById = useMemo(
    () => new Map((ownerUsers.data?.users ?? []).map((user) => [idOf(user), user])),
    [ownerUsers.data?.users],
  );
  const ticketsByRegistrationId = useMemo(
    () => new Map((tickets.data ?? []).filter((ticket) => ticket.eventRegistrationId).map((ticket) => [String(ticket.eventRegistrationId), ticket])),
    [tickets.data],
  );
  const filteredRegistrations = useMemo(() => {
    const needle = rosterSearch.trim().toLowerCase();
    if (!needle) return registrations.data ?? [];
    return (registrations.data ?? []).filter((registration) => {
      const record = asRecord(registration);
      const participant = asRecord(record.participant ?? record.participantId);
      const participantUser = asRecord(participant.user ?? participant.userId);
      const user = usersById.get(idOf(participantUser)) ?? participantUser;
      const organization = asRecord(asRecord(record.eventOrganization).organization ?? record.eventOrganization);
      const entries = Array.isArray(record.competitions) ? record.competitions : [];
      const entryNames = entries.map((entry) => {
        const item = asRecord(entry);
        return asRecord(item.competition ?? item.competitionId).name;
      });
      return [
        record.registrationNo,
        record.id,
        user.name,
        user.username,
        user.email,
        user.phone,
        organization.name,
        ...entryNames,
      ].filter(Boolean).some((value) => String(value).toLowerCase().includes(needle));
    });
  }, [registrations.data, rosterSearch, usersById]);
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
      <CategoryAnalyticsGrid
        categories={categories.data}
        competitions={competitions.data}
        weighIns={weighIns.data}
        isLoading={categories.isLoading || weighIns.isLoading}
      />
      <section className="ops-grid">
        <Panel
          title="Registered participants"
          eyebrow="Event roster"
          className="event-data-panel roster-panel"
          action={
            <input
              className="command-roster-search"
              type="search"
              aria-label="Search registered participants"
              placeholder="Search roster…"
              value={rosterSearch}
              onChange={(event) => setRosterSearch(event.target.value)}
            />
          }
        >
          <div className="event-list command-roster-list">
            {registrations.isLoading && <p className="muted">Loading registrations...</p>}
            {filteredRegistrations.length ? filteredRegistrations.map((registration, index) => {
              const registrationRecord = asRecord(registration);
              const participant = asRecord(registrationRecord.participant ?? registrationRecord.participantId);
              const participantUser = asRecord(participant.user ?? participant.userId);
              const user = usersById.get(idOf(participantUser)) ?? participantUser;
              const organizationRecord = asRecord(asRecord(registrationRecord.eventOrganization).organization ?? registrationRecord.eventOrganization);
              const entries = Array.isArray(registrationRecord.competitions) ? registrationRecord.competitions : [];
              const ticket = ticketsByRegistrationId.get(String(registrationRecord.id ?? registrationRecord._id));
              const registrationId = String(registrationRecord.id ?? registrationRecord._id ?? index);
              const expanded = expandedRosterIds.has(registrationId);
              const toggleRosterRow = () => setExpandedRosterIds((current) => {
                const next = new Set(current);
                if (next.has(registrationId)) next.delete(registrationId);
                else next.add(registrationId);
                return next;
              });
              return (
                <article className={`event-row command-roster-record ${expanded ? "expanded" : "collapsed"}`} key={registrationId}>
                  <button
                    type="button"
                    className="command-roster-toggle"
                    aria-expanded={expanded}
                    onClick={toggleRosterRow}
                  >
                    <div className="command-roster-heading">
                      <span className="command-roster-serial" aria-label={`Roster number ${index + 1}`}>
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <div>
                      <p className="eyebrow">
                        {String(registrationRecord.registrationNo ?? "Registration")} · {String(organizationRecord.name ?? "Gym not supplied")}
                      </p>
                      <h3>{String(user.name ?? participantName(registration))}</h3>
                      <p className="muted">
                        {user.username ? `@${String(user.username)} · ` : ""}
                        Participant ID: {idOf(participant) || "—"}
                      </p>
                        {!expanded && <small className="command-roster-collapsed-summary">{String(user.email ?? "No email")} · {entries.length} competition entr{entries.length === 1 ? "y" : "ies"}</small>}
                      </div>
                      <StatusBadge tone={registrationRecord.status === "CONFIRMED" ? "success" : "warning"}>
                        {String(registrationRecord.status ?? "PENDING")}
                      </StatusBadge>
                    </div>
                  </button>

                  {expanded && <>
                    <div className="command-roster-details">
                    <span><b>Contact</b>{String(user.email ?? "No email")}{user.phone ? ` · ${String(user.phone)}` : " · No phone"}</span>
                    <span><b>Age / weight</b>{String(user.age ?? "—")} years · {String(user.weight ?? "—")} kg</span>
                    <span><b>Gym</b>{String(organizationRecord.name ?? "Not linked")}</span>
                    <span><b>Registered</b>{formatDateTime(String(registrationRecord.registeredAt ?? registrationRecord.createdAt ?? ""))}</span>
                    <span><b>Registration ID</b>{registrationId}</span>
                    <span><b>Ticket</b>{ticket ? `${ticket.ticketNo ?? idOf(ticket)} · ${ticket.status ?? "VALID"}` : "No ticket issued"}</span>
                    </div>

                    <div className="command-roster-entries">
                    <strong>Competition entries ({entries.length})</strong>
                    {entries.length ? <>
                      <div className="command-roster-entry-head" aria-hidden="true"><span>Competition / category</span><span>Weight record</span><span>Weigh-in</span></div>
                      {entries.map((entry, entryIndex) => {
                      const entryRecord = asRecord(entry);
                      const competition = asRecord(entryRecord.competition ?? entryRecord.competitionId);
                      const category = asRecord(entryRecord.category ?? entryRecord.categoryId);
                      return (
                        <div className="command-roster-entry" key={String(entryRecord.id ?? entryRecord._id ?? entryIndex)}>
                          <span><b>{String(competition.name ?? "Competition")}</b>{category.name ? `${String(category.name)} (${formatWeightRange({ minWeight: typeof category.minWeight === "number" ? category.minWeight : null, maxWeight: typeof category.maxWeight === "number" ? category.maxWeight : null })})` : "Uncategorized"}</span>
                          <span>{String(entryRecord.registeredWeight ?? "—")} kg registered · {String(entryRecord.weighInWeight ?? "—")} kg official</span>
                          <StatusBadge tone={entryRecord.weighInStatus === "FINALIZED" ? "success" : "warning"}>{String(entryRecord.weighInStatus ?? "PENDING")}</StatusBadge>
                        </div>
                      );
                      })}
                    </> : <span className="muted">No competition entries attached.</span>}
                    </div>
                  </>}
                </article>
              );
            }) : !registrations.isLoading && <p className="muted">{rosterSearch ? "No roster records match this search." : "No participants registered yet."}</p>}
          </div>
        </Panel>
        <Panel title="Competitions" eyebrow="Configured disciplines" className="event-data-panel compact-disciplines-panel">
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
