import { useEffect, useMemo, useState } from "react";
import { QrCode, ScanLine, Ticket as TicketIcon } from "lucide-react";
import { Button, ErrorState, LoadingState, Panel, StatusBadge } from "../../components/ui";
import { useUiStore } from "../../app/store/uiStore";
import { useAuth } from "../../features/auth/AuthProvider";
import { isOwner } from "../../features/auth/permissions";
import {
  useCategories,
  useCheckins,
  useCheckinTicket,
  useCompetitions,
  useCreateEventPricing,
  useEventPricing,
  useEvents,
  useIssueTicket,
  useOrders,
  useScanCheckin,
  useTickets,
} from "../../features/events/hooks";
import { eventsApi } from "../../services/api/events";
import type { EventPricingInput, Ticket, TicketQr } from "../../types/api";
import { asRecord, errorMessage, formatCurrency, formatDateTime, formatWeightRange, idOf } from "../../utils/format";
import { QrScannerModal } from "../../components/QrScannerModal";

const defaultForm: EventPricingInput = {
  chargeType: "EVENT_REGISTRATION",
  amount: 499,
  currency: "INR",
};

export default function PricingTicketsPage() {
  const { session } = useAuth();
  const owner = isOwner(session ?? undefined);
  const { activeEventId, setActiveEventId } = useUiStore();
  const events = useEvents();

  const eventId = useMemo(
    () =>
      events.data?.find((e) => idOf(e) === activeEventId)
        ? (activeEventId ?? "")
        : idOf(events.data?.[0]),
    [activeEventId, events.data],
  );

  useEffect(() => {
    if (eventId && activeEventId !== eventId) setActiveEventId(eventId);
  }, [activeEventId, eventId, setActiveEventId]);

  const pricing = useEventPricing(eventId);
  const competitions = useCompetitions(eventId);
  const categories = useCategories(eventId);
  const orders = useOrders(eventId);
  const tickets = useTickets(eventId);
  const checkins = useCheckins(eventId);

  const createPricing = useCreateEventPricing();
  const issueTicket = useIssueTicket();
  const checkinTicket = useCheckinTicket();
  const scanCheckin = useScanCheckin();

  const [priceForm, setPriceForm] = useState<EventPricingInput>(defaultForm);
  const [packageCompetitionIds, setPackageCompetitionIds] = useState<string[]>([]);
  const [packageAmount, setPackageAmount] = useState(0);
  const [orderItemId, setOrderItemId] = useState("");
  const [manualTicketId, setManualTicketId] = useState("");
  const [qrInput, setQrInput] = useState("");
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [revealedQr, setRevealedQr] = useState<TicketQr | null>(null);
  const [qrError, setQrError] = useState("");
  const [qrLoadingId, setQrLoadingId] = useState("");
  const [scannerOpen, setScannerOpen] = useState(false);
  const [expandedTicketIds, setExpandedTicketIds] = useState<Set<string>>(new Set());
  const [ticketSearch, setTicketSearch] = useState("");

  const paidTicketItems = useMemo(() => {
    const items: Array<{ id: string; orderId: string; amount: number; currency: string }> = [];
    for (const order of orders.data ?? []) {
      if (order.status !== "PAID") continue;
      for (const item of order.items ?? []) {
        if ((item.itemType ?? item.chargeType) === "TICKET") {
          const itemId = idOf(item);
          if (itemId) {
            items.push({
              id: itemId,
              orderId: idOf(order),
              amount: item.totalAmount ?? item.amount ?? order.total ?? order.totalAmount ?? 0,
              currency: item.currency ?? order.currency ?? "INR",
            });
          }
        }
      }
    }
    return items;
  }, [orders.data]);

  const filteredTickets = useMemo(() => {
    const needle = ticketSearch.trim().toLowerCase();
    if (!needle) return tickets.data ?? [];
    return (tickets.data ?? []).filter((ticket) => {
      const competitionNames = ticket.competitions?.flatMap((entry) => [entry.name, entry.category?.name]) ?? [];
      return [
        ticket.ticketNo,
        ticket.ticketType,
        ticket.status,
        ticket.registrationNo,
        ticket.id,
        ticket.holder?.name,
        ticket.holder?.username,
        ticket.organization?.name,
        ...competitionNames,
      ].filter(Boolean).some((value) => String(value).toLowerCase().includes(needle));
    });
  }, [ticketSearch, tickets.data]);

  const filteredCategories = useMemo(
    () =>
      (categories.data ?? []).filter(
        (cat) => !priceForm.competitionId || idOf(cat.competitionId) === priceForm.competitionId,
      ),
    [categories.data, priceForm.competitionId],
  );

  const inspectTicket = async (ticketId: string) => {
    setQrError("");
    setQrLoadingId(ticketId);
    try {
      const [detail, qr] = await Promise.all([
        eventsApi.getTicket(ticketId),
        eventsApi.getTicketQr(ticketId),
      ]);
      setSelectedTicket(detail);
      setRevealedQr(qr);
      setQrInput(qr.qrToken);
    } catch (err) {
      setQrError(errorMessage(err, "Unable to fetch ticket QR details."));
    } finally {
      setQrLoadingId("");
    }
  };

  if (events.isLoading) return <LoadingState />;
  if (events.error) return <ErrorState message={errorMessage(events.error)} />;

  return (
    <div className="page owner-workspace">
      <header className="workspace-header">
        <p className="eyebrow">Revenue &amp; gate access</p>
        <h1>Pricing &amp; tickets</h1>
        <p>
          Configure event and competition pricing tiers, inspect version history, issue paid visitor tickets, and run QR gate check-ins.
        </p>
      </header>

      <Panel
        title="Active event scope"
        eyebrow="Context"
        className="full-span"
      >
        <label>
          Event
          <select value={eventId} onChange={(e) => setActiveEventId(e.target.value || undefined)}>
            {!events.data?.length && <option value="">No events available</option>}
            {events.data?.map((ev) => (
              <option key={idOf(ev)} value={idOf(ev)}>
                {ev.name} ({ev.status})
              </option>
            ))}
          </select>
        </label>
      </Panel>

      {owner && (
        <Panel title="Create pricing rule" eyebrow="Owner pricing authority">
          <p className="muted">
            Replaces the active price at the same scope while preserving historical records. Defaults: ₹499 registration, ₹199 additional competition, ₹299 visitor ticket.
          </p>
          <div className="form-actions">
            <Button
              type="button"
              className="secondary"
              onClick={() => setPriceForm({ chargeType: "EVENT_REGISTRATION", amount: 499, currency: "INR" })}
            >
              Preset ₹499 Reg
            </Button>
            <Button
              type="button"
              className="secondary"
              onClick={() => setPriceForm({ chargeType: "COMPETITION_ENTRY", amount: 199, currency: "INR" })}
            >
              Preset ₹199 Comp
            </Button>
            <Button
              type="button"
              className="secondary"
              onClick={() => setPriceForm({ chargeType: "TICKET", amount: 299, currency: "INR" })}
            >
              Preset ₹299 Ticket
            </Button>
          </div>
          <form
            className="form-grid"
            onSubmit={(e) => {
              e.preventDefault();
              if (!eventId) return;
              createPricing.mutate({
                eventId,
                payload: {
                  ...priceForm,
                  competitionId: priceForm.competitionId || undefined,
                  categoryId: priceForm.categoryId || undefined,
                  effectiveFrom: priceForm.effectiveFrom || undefined,
                  effectiveTo: priceForm.effectiveTo || undefined,
                },
              });
            }}
          >
            <label>
              Charge type
              <select
                value={priceForm.chargeType}
                onChange={(e) =>
                  setPriceForm((c) => ({ ...c, chargeType: e.target.value as EventPricingInput["chargeType"] }))
                }
              >
                <option value="EVENT_REGISTRATION">Event registration</option>
                <option value="COMPETITION_ENTRY">Competition entry</option>
                <option value="TICKET">Visitor ticket</option>
                <option value="OTHER">Other</option>
              </select>
            </label>
            <label>
              Amount
              <input
                type="number"
                min="0"
                required
                value={priceForm.amount}
                onChange={(e) => setPriceForm((c) => ({ ...c, amount: Number(e.target.value) }))}
              />
            </label>
            <label>
              Currency
              <input
                value={priceForm.currency}
                onChange={(e) => setPriceForm((c) => ({ ...c, currency: e.target.value.toUpperCase() }))}
                required
              />
            </label>
            <label>
              Competition override (optional)
              <select
                value={priceForm.competitionId ?? ""}
                onChange={(e) =>
                  setPriceForm((c) => ({ ...c, competitionId: e.target.value || undefined, categoryId: undefined }))
                }
              >
                <option value="">Event-level default</option>
                {competitions.data?.map((comp) => (
                  <option key={idOf(comp)} value={idOf(comp)}>
                    {comp.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Category override (optional)
              <select
                value={priceForm.categoryId ?? ""}
                onChange={(e) => setPriceForm((c) => ({ ...c, categoryId: e.target.value || undefined }))}
                disabled={!filteredCategories.length}
              >
                <option value="">All categories</option>
                {filteredCategories.map((cat) => (
                  <option key={idOf(cat)} value={idOf(cat)}>
                    {cat.name} ({cat.code})
                  </option>
                ))}
              </select>
            </label>
            <label>
              Effective from (optional)
              <input
                type="datetime-local"
                value={priceForm.effectiveFrom ?? ""}
                onChange={(e) => setPriceForm((c) => ({ ...c, effectiveFrom: e.target.value || undefined }))}
              />
            </label>
            <label>
              Effective to (optional)
              <input
                type="datetime-local"
                value={priceForm.effectiveTo ?? ""}
                onChange={(e) => setPriceForm((c) => ({ ...c, effectiveTo: e.target.value || undefined }))}
              />
            </label>
            {createPricing.error && (
              <p className="field-error" role="alert">
                {errorMessage(createPricing.error)}
              </p>
            )}
            {createPricing.isSuccess && (
              <p className="success-message" role="status">
                Pricing rule saved.
              </p>
            )}
            <Button disabled={!eventId || createPricing.isPending}>
              {createPricing.isPending ? "Saving…" : "Publish pricing"}
            </Button>
          </form>
          <section className="package-pricing">
            <h3>Competition package / combo price</h3>
            <p className="muted">
              Set a package price for this competition combination. It applies when a participant selects all competitions in the package, even if they select additional competitions; event registration is charged separately.
            </p>
            {!eventId && <p className="muted">Select an event to configure a package.</p>}
            {competitions.isLoading && <p className="muted">Loading competitions…</p>}
            {competitions.data?.length ? (
              <div className="package-competition-list">
                {competitions.data.map((competition) => {
                  const competitionId = idOf(competition);
                  return (
                    <label className="package-competition-option" key={competitionId}>
                      <input
                        type="checkbox"
                        checked={packageCompetitionIds.includes(competitionId)}
                        onChange={(event) => setPackageCompetitionIds((current) =>
                          event.target.checked
                            ? [...current, competitionId]
                            : current.filter((id) => id !== competitionId),
                        )}
                      />
                      {competition.name}
                    </label>
                  );
                })}
              </div>
            ) : null}
            {competitions.error && <p className="field-error" role="alert">{errorMessage(competitions.error)}</p>}
            <div className="package-price-actions">
              <label>
                Package total (INR)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={packageAmount}
                  onChange={(event) => setPackageAmount(Number(event.target.value))}
                />
              </label>
              <Button
                type="button"
                disabled={!eventId || packageCompetitionIds.length < 2 || packageAmount < 0 || createPricing.isPending}
                onClick={() => createPricing.mutate({
                  eventId,
                  payload: {
                    chargeType: "COMPETITION_PACKAGE",
                    competitionIds: packageCompetitionIds,
                    amount: packageAmount,
                    currency: "INR",
                  },
                }, { onSuccess: () => { setPackageCompetitionIds([]); setPackageAmount(0); } })}
              >
                {createPricing.isPending ? "Saving package…" : "Create package price"}
              </Button>
            </div>
            {pricing.data?.filter((rule) => rule.chargeType === "COMPETITION_PACKAGE").map((rule) => {
              const bundleNames = rule.competitionIds?.map((competitionId) =>
                competitions.data?.find((competition) => idOf(competition) === competitionId)?.name ?? competitionId,
              );
              return (
                <article className="package-saved-row" key={idOf(rule)}>
                  <strong>{formatCurrency(rule.amount, rule.currency)}</strong>
                  <span>{bundleNames?.join(" + ") || "Competition package"}</span>
                  <StatusBadge tone={rule.status === "INACTIVE" ? "neutral" : "success"}>
                    {rule.status ?? "ACTIVE"}
                  </StatusBadge>
                </article>
              );
            })}
          </section>
        </Panel>
      )}

      <Panel
        title="Pricing version history"
        eyebrow="Active & historical rules"
        className={!owner ? "full-span" : undefined}
      >
        <div className="event-list">
          {pricing.isLoading && <p className="muted">Loading pricing rules…</p>}
          {pricing.data?.length ? (
            pricing.data.map((rule) => (
              <article className="event-row" key={idOf(rule)}>
                <div>
                  <h3>{rule.chargeType.replace(/_/g, " ")}</h3>
                  <p>
                    {rule.competitionId ? "Competition scoped" : "Event level"}
                    {rule.categoryId ? " · Category override" : ""}
                    {rule.effectiveFrom ? ` · From ${formatDateTime(rule.effectiveFrom)}` : ""}
                  </p>
                </div>
                <div className="row-meta-end">
                  <strong>{formatCurrency(rule.amount, rule.currency)}</strong>
                  <StatusBadge tone={rule.status === "INACTIVE" ? "neutral" : "success"}>
                    {rule.status ?? "ACTIVE"}
                  </StatusBadge>
                </div>
              </article>
            ))
          ) : (
            <p className="muted">No pricing rules found for this event.</p>
          )}
        </div>
      </Panel>

      <Panel title="Issue visitor ticket" eyebrow="Ticket fulfillment">
        <p className="muted">
          Issues a ticket for a paid <code>TICKET</code> order item. Server generates the QR token automatically.
        </p>
        <form
          className="form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            if (!eventId || !orderItemId.trim()) return;
            issueTicket.mutate(
              { eventId, orderItemId: orderItemId.trim() },
              { onSuccess: () => setOrderItemId("") },
            );
          }}
        >
          {paidTicketItems.length > 0 && (
            <label>
              Paid ticket order items
              <select value={orderItemId} onChange={(e) => setOrderItemId(e.target.value)}>
                <option value="">Select paid ticket item</option>
                {paidTicketItems.map((item) => (
                  <option key={item.id} value={item.id}>
                    Item {item.id.slice(-8)} · Order {item.orderId.slice(-6)} · {formatCurrency(item.amount, item.currency)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Order item ID
            <input
              value={orderItemId}
              onChange={(e) => setOrderItemId(e.target.value)}
              placeholder="Paste paid TICKET orderItemId"
              required
            />
          </label>
          {issueTicket.error && (
            <p className="field-error" role="alert">
              {errorMessage(issueTicket.error)}
            </p>
          )}
          {issueTicket.isSuccess && (
            <p className="success-message" role="status">
              Ticket issued. Check the issued tickets list below.
            </p>
          )}
          <Button disabled={!eventId || issueTicket.isPending}>
            <TicketIcon size={15} aria-hidden="true" />{" "}
            {issueTicket.isPending ? "Issuing…" : "Issue ticket"}
          </Button>
        </form>
      </Panel>

      <Panel title="Gate QR check-in desk" eyebrow="Entry validation">
        <form
          className="form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            if (!eventId || !qrInput.trim()) return;
            scanCheckin.mutate(
              { eventId, qrToken: qrInput.trim() },
              { onSuccess: () => setQrInput("") },
            );
          }}
        >
          <label>
            Scan or paste QR token
            <input
              value={qrInput}
              onChange={(e) => setQrInput(e.target.value)}
              placeholder="Paste ticket QR token"
              required
            />
          </label>
          {scanCheckin.error && (
            <p className="field-error" role="alert">
              {errorMessage(scanCheckin.error)}
            </p>
          )}
          {scanCheckin.isSuccess && (
            <p className="success-message" role="status">
              QR check-in recorded.
            </p>
          )}
          <Button type="button" disabled={!eventId || scanCheckin.isPending} onClick={() => setScannerOpen(true)}>
            <ScanLine size={15} aria-hidden="true" /> Scan & check in
          </Button>
          <Button type="submit" className="secondary" disabled={!eventId || scanCheckin.isPending || !qrInput.trim()}>
            {scanCheckin.isPending ? "Validating…" : "Validate & check in"}
          </Button>
        </form>

        <form
          className="form-grid form-section-title"
          onSubmit={(e) => {
            e.preventDefault();
            if (!eventId || !manualTicketId.trim()) return;
            checkinTicket.mutate(
              { eventId, ticketId: manualTicketId.trim(), mode: "event" },
              { onSuccess: () => setManualTicketId("") },
            );
          }}
        >
          <label>
            Direct check-in by ticket ID
            <input
              value={manualTicketId}
              onChange={(e) => setManualTicketId(e.target.value)}
              placeholder="Paste ticketId"
              required
            />
          </label>
          {checkinTicket.error && (
            <p className="field-error" role="alert">
              {errorMessage(checkinTicket.error)}
            </p>
          )}
          {checkinTicket.isSuccess && (
            <p className="success-message" role="status">
              Ticket checked in successfully.
            </p>
          )}
          <Button type="submit" className="secondary" disabled={!eventId || checkinTicket.isPending}>
            {checkinTicket.isPending ? "Checking in…" : "Check in by ID"}
          </Button>
        </form>
      </Panel>

      <QrScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetected={(value) => {
          setQrInput(value);
          setScannerOpen(false);
        }}
      />

      <Panel
        title="Issued tickets & QR inspector"
        eyebrow="Event tickets"
        className="full-span"
        action={
          <input
            className="issued-ticket-search"
            type="search"
            aria-label="Search issued tickets"
            placeholder="Search tickets…"
            value={ticketSearch}
            onChange={(event) => setTicketSearch(event.target.value)}
          />
        }
      >
        {qrError && (
          <p className="field-error" role="alert">
            {qrError}
          </p>
        )}
        {revealedQr && (
          <div className="qr-callout" role="region" aria-label="Revealed ticket QR">
            <div>
              <p className="eyebrow">Authorized QR token</p>
              <strong>{revealedQr.ticketNo ?? revealedQr.ticketId}</strong>
              <code className="mono-token">{revealedQr.qrToken}</code>
            </div>
            <div className="form-actions">
              <StatusBadge tone={revealedQr.status === "USED" ? "warning" : "success"}>
                {revealedQr.status ?? selectedTicket?.status ?? "VALID"}
              </StatusBadge>
              {revealedQr.status !== "USED" && (
                <Button
                  type="button"
                  disabled={checkinTicket.isPending}
                  onClick={() =>
                    checkinTicket.mutate({
                      eventId,
                      ticketId: revealedQr.ticketId,
                      mode: "direct",
                    })
                  }
                >
                  Check in now
                </Button>
              )}
            </div>
          </div>
        )}
        <div className="event-list">
          {tickets.isLoading && <p className="muted">Loading tickets…</p>}
          {filteredTickets.length ? (
            filteredTickets.map((ticket, index) => {
              const tId = idOf(ticket);
              const ticketType = ticket.ticketType ?? (ticket.eventRegistrationId ? "PARTICIPANT" : "VISITOR");
              const expanded = expandedTicketIds.has(tId);
              const toggleTicket = () => setExpandedTicketIds((current) => {
                const next = new Set(current);
                if (next.has(tId)) next.delete(tId);
                else next.add(tId);
                return next;
              });
              return (
                <article className={`event-row issued-ticket-record ${expanded ? "expanded" : "collapsed"}`} key={tId}>
                  <button type="button" className="issued-ticket-toggle" aria-expanded={expanded} onClick={toggleTicket}>
                    <span className="issued-ticket-serial" aria-label={`Ticket number ${index + 1}`}>
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div>
                    <p className="eyebrow">{ticketType} · {ticket.organization?.name ?? "Organization not linked"}{ticket.registrationNo ? ` · ${ticket.registrationNo}` : ""}</p>
                    <h3>{ticket.ticketNo ?? `Ticket ${tId.slice(-8)}`}</h3>
                    <p>
                      ID: {tId} · Issued {formatDateTime(ticket.issuedAt ?? ticket.createdAt)}
                    </p>
                    {!expanded && <small className="issued-ticket-collapsed-summary">{ticket.holder?.name ?? "Holder not supplied"} · {ticket.competitions?.length ?? 0} entr{ticket.competitions?.length === 1 ? "y" : "ies"}</small>}
                    </div>
                  </button>
                  {expanded && <>
                  <div className="issued-ticket-details">
                    <span><b>Holder</b>{ticket.holder?.name ?? "Not supplied"}{ticket.holder?.username ? ` · @${ticket.holder.username}` : ""}</span>
                    <span><b>Profile</b>{ticket.holder?.age ?? "—"} years · {ticket.holder?.weight ?? "—"} kg</span>
                    <span><b>Issued</b>{formatDateTime(ticket.issuedAt ?? ticket.createdAt)}</span>
                    <span><b>Ticket ID</b>{tId}</span>
                    <span><b>Order item</b>{idOf(ticket.orderItemId) || "—"}</span>
                    <span><b>Registration ID</b>{ticket.eventRegistrationId ?? "—"}</span>
                  </div>
                  <div className="issued-ticket-competitions">
                    <strong>Entries ({ticket.competitions?.length ?? 0})</strong>
                    {ticket.competitions?.length ? ticket.competitions.map((entry) => (
                      <div className="issued-ticket-competition" key={entry.id}>
                        <span><b>{entry.name ?? "Competition"}</b>{entry.category ? `${entry.category.name} (${formatWeightRange(entry.category)})` : "Uncategorized"}</span>
                        <span>{entry.registeredWeight ?? "—"} kg registered · {entry.weighInWeight ?? "—"} kg official</span>
                        <StatusBadge tone={entry.weighInStatus === "FINALIZED" ? "success" : "warning"}>{entry.weighInStatus ?? "PENDING"}</StatusBadge>
                      </div>
                    )) : <span className="muted">No competition entries attached.</span>}
                  </div>
                  </>}
                  <div className="row-actions issued-ticket-actions">
                    <StatusBadge
                      tone={
                        ticket.status === "USED"
                          ? "warning"
                          : ticket.status === "CANCELLED"
                            ? "live"
                            : "success"
                      }
                    >
                      {ticket.status ?? "VALID"}
                    </StatusBadge>
                    <Button
                      type="button"
                      className="secondary"
                      disabled={qrLoadingId === tId}
                      onClick={() => inspectTicket(tId)}
                    >
                      <QrCode size={14} aria-hidden="true" />{" "}
                      {qrLoadingId === tId ? "Loading…" : "Inspect & QR"}
                    </Button>
                  </div>
                </article>
              );
            })
          ) : (
            <p className="muted">{ticketSearch ? "No tickets match this search." : "No tickets issued for this event yet."}</p>
          )}
        </div>
      </Panel>

      <Panel title="Gate check-in log" eyebrow="Attendance audit" className="full-span">
        <div className="event-list">
          {checkins.isLoading && <p className="muted">Loading check-ins…</p>}
          {checkins.data?.length ? (
            checkins.data.map((checkin, idx) => {
              const rec = asRecord(checkin);
              const ticket = asRecord(rec.ticketId);
              const staff = asRecord(rec.checkedInBy ?? rec.staffId);
              return (
                <article className="event-row" key={idOf(checkin) || idx}>
                  <div>
                    <h3>{String(ticket.ticketNo ?? idOf(rec.ticketId) ?? "Ticket")}</h3>
                    <p>
                      Checked in {formatDateTime(String(rec.checkedInAt ?? rec.createdAt ?? ""))}
                      {typeof staff.name === "string" ? ` · Staff: ${staff.name}` : ""}
                    </p>
                  </div>
                  <StatusBadge tone="success">CHECKED IN</StatusBadge>
                </article>
              );
            })
          ) : (
            <p className="muted">No check-ins recorded for this event yet.</p>
          )}
        </div>
      </Panel>
    </div>
  );
}
