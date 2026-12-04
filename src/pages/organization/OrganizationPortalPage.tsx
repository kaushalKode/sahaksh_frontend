import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, CreditCard, RotateCcw, Ticket as TicketIcon, XCircle } from "lucide-react";
import { Button, ErrorState, LoadingState, Panel, StatusBadge } from "../../components/ui";
import { SessionShell } from "../../layouts/SessionShell";
import {
  useCreatePaymentCheckout,
  useMyOrders,
  useSimulateMockPayment,
} from "../../features/events/hooks";
import {
  type OrgCheckoutState,
  useCreateAndCheckoutVisitor,
  useCreateAndRegisterParticipant,
  useEventPricingForOrganization,
  useOrganizationCompetitions,
  useOrganizationEvents,
  useOrganizationMembers,
  useOrganizationParticipants,
  useOrganizations,
} from "../../features/organizations/hooks";
import type {
  Event,
  EventRegistration,
  MockPaymentResult,
  Order,
  OrderItem,
  Participant,
  RegistrationCompetition,
  User,
} from "../../types/api";
import { errorMessage, formatCurrency, formatDateTime, idOf } from "../../utils/format";

type UserForm = {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: "PARTICIPANT" | "VISITOR";
};

type StepCache = {
  user?: User;
  participant?: Participant;
  registration?: EventRegistration;
  competitionEntries?: RegistrationCompetition[];
  order?: Order;
  items?: OrderItem[];
};

const emptyUser: UserForm = { name: "", email: "", phone: "", password: "", role: "PARTICIPANT" };
const eventOf = (value: unknown) => (typeof value === "object" && value !== null ? (value as Event) : undefined);
const recordOf = (value: unknown) => (value && typeof value === "object" ? (value as Record<string, unknown>) : {});
const memberName = (value: unknown) => {
  const record = recordOf(value);
  const user = recordOf(record.userId ?? record.user);
  return typeof user.name === "string" ? user.name : "Member";
};
const participantName = (value: unknown) => {
  const record = recordOf(value);
  const participant = recordOf(record.participantId ?? record.participant);
  const user = recordOf(participant.userId ?? participant.user);
  return typeof user.name === "string"
    ? user.name
    : typeof participant.displayName === "string"
      ? participant.displayName
      : "Participant";
};

export default function OrganizationPortalPage() {
  const organizations = useOrganizations();
  const createParticipantCheckout = useCreateAndRegisterParticipant();
  const createVisitorCheckout = useCreateAndCheckoutVisitor();
  const createCheckout = useCreatePaymentCheckout();
  const simulatePayment = useSimulateMockPayment();
  const myOrders = useMyOrders();

  const [organizationId, setOrganizationId] = useState("");
  const [eventId, setEventId] = useState("");
  const [selectedCompetitions, setSelectedCompetitions] = useState<string[]>([]);
  const [ticketQuantity, setTicketQuantity] = useState(1);
  const [user, setUser] = useState<UserForm>(emptyUser);
  const [stepCache, setStepCache] = useState<StepCache>({});
  const [activeCheckout, setActiveCheckout] = useState<OrgCheckoutState | null>(null);
  const [paymentResult, setPaymentResult] = useState<MockPaymentResult | null>(null);
  const [failureReason, setFailureReason] = useState("Simulated payment declined");

  const organizationEvents = useOrganizationEvents(organizationId);
  const members = useOrganizationMembers(organizationId);
  const participants = useOrganizationParticipants(organizationId);
  const competitions = useOrganizationCompetitions(organizationId, eventId);
  const pricing = useEventPricingForOrganization(eventId);

  useEffect(() => {
    if (!organizationId && organizations.data?.[0]) setOrganizationId(idOf(organizations.data[0]));
  }, [organizationId, organizations.data]);

  const approvedEvents = useMemo(
    () => (organizationEvents.data ?? []).filter((association) => association.status === "APPROVED"),
    [organizationEvents.data],
  );

  const selectedAssociation = useMemo(
    () => approvedEvents.find((association) => idOf(association.eventId) === eventId),
    [approvedEvents, eventId],
  );

  const activePricing = useMemo(
    () => pricing.data?.filter((item) => item.status !== "INACTIVE") ?? [],
    [pricing.data],
  );

  const regPrice = useMemo(
    () => activePricing.find((item) => item.chargeType === "EVENT_REGISTRATION"),
    [activePricing],
  );
  const compPrice = useMemo(
    () => activePricing.find((item) => item.chargeType === "COMPETITION_ENTRY"),
    [activePricing],
  );
  const ticketPrice = useMemo(
    () => activePricing.find((item) => item.chargeType === "TICKET"),
    [activePricing],
  );

  const participantPricingReady = Boolean(regPrice && (selectedCompetitions.length <= 1 || compPrice));
  const visitorPricingReady = Boolean(ticketPrice);

  const estimatedTotal = useMemo(() => {
    if (user.role === "PARTICIPANT") {
      if (!selectedCompetitions.length || !regPrice) return null;
      const additional = Math.max(0, selectedCompetitions.length - 1);
      return regPrice.amount + additional * (compPrice?.amount ?? 0);
    }
    if (!ticketPrice) return null;
    return ticketPrice.amount * Math.max(1, ticketQuantity);
  }, [compPrice, regPrice, selectedCompetitions.length, ticketPrice, ticketQuantity, user.role]);

  const toggleCompetition = (id: string) => {
    setStepCache((prev) => (prev.user ? { user: prev.user, participant: prev.participant } : {}));
    setSelectedCompetitions((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  };

  const resetForNext = () => {
    setActiveCheckout(null);
    setPaymentResult(null);
    setStepCache({});
    setSelectedCompetitions([]);
    setTicketQuantity(1);
    setUser((current) => ({ ...emptyUser, role: current.role }));
    createParticipantCheckout.reset();
    createVisitorCheckout.reset();
    simulatePayment.reset();
    createCheckout.reset();
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!organizationId || !eventId) return;
    setPaymentResult(null);
    simulatePayment.reset();

    const payload = {
      name: user.name,
      email: user.email || undefined,
      phone: user.phone || undefined,
      password: user.password,
    };

    if (user.role === "VISITOR") {
      createVisitorCheckout.mutate(
        {
          organizationId,
          user: payload,
          eventId,
          eventOrganizationId: selectedAssociation ? idOf(selectedAssociation) : undefined,
          quantity: ticketQuantity,
          resume: stepCache,
          onStepProgress: (partial) => setStepCache((prev) => ({ ...prev, ...partial })),
        },
        {
          onSuccess: (state) => {
            setActiveCheckout(state);
            setStepCache({});
          },
        },
      );
      return;
    }

    createParticipantCheckout.mutate(
      {
        organizationId,
        user: payload,
        eventId,
        competitionIds: selectedCompetitions,
        resume: stepCache,
        onStepProgress: (partial) => setStepCache((prev) => ({ ...prev, ...partial })),
      },
      {
        onSuccess: (state) => {
          setActiveCheckout(state);
          setStepCache({});
        },
      },
    );
  };

  const resumeOrderCheckout = (order: Order) => {
    const orderId = idOf(order);
    if (!orderId) return;
    setPaymentResult(null);
    simulatePayment.reset();
    createCheckout.mutate(orderId, {
      onSuccess: (res) => {
        const items = order.items ?? [];
        const hasTicket = items.some((it) => (it.type ?? it.itemType) === "TICKET");
        const orderEventId = idOf(order.eventId);
        const orderOrgId =
          typeof order.metadata?.organizationId === "string"
            ? order.metadata.organizationId
            : organizationId;
        if (hasTicket) {
          setActiveCheckout({
            role: "VISITOR",
            organizationId: orderOrgId,
            eventId: orderEventId,
            user: { id: "", name: "Visitor ticket order" },
            order,
            items,
            checkout: res.checkout,
          });
        } else {
          setActiveCheckout({
            role: "PARTICIPANT",
            organizationId: orderOrgId,
            eventId: orderEventId,
            user: { id: "", name: "Participant registration order" },
            participant: {},
            registration: {},
            competitionEntries: [],
            order,
            items,
            checkout: res.checkout,
          });
        }
      },
    });
  };

  const handleSimulateOutcome = (outcome: "CAPTURED" | "FAILED") => {
    if (!activeCheckout) return;
    simulatePayment.mutate(
      {
        orderId: idOf(activeCheckout.order),
        providerPaymentId: activeCheckout.checkout.providerPaymentId,
        outcome,
        failureReason: outcome === "FAILED" ? failureReason.trim() || "Simulated payment declined" : undefined,
        eventId: activeCheckout.eventId,
        organizationId: activeCheckout.organizationId,
      },
      {
        onSuccess: (res) => {
          setPaymentResult(res);
        },
      },
    );
  };

  const handleRetryCheckout = () => {
    if (!activeCheckout) return;
    createCheckout.mutate(idOf(activeCheckout.order), {
      onSuccess: (res) => {
        setPaymentResult(null);
        simulatePayment.reset();
        setActiveCheckout((current) => (current ? { ...current, checkout: res.checkout } : null));
      },
    });
  };

  if (organizations.isLoading) {
    return (
      <SessionShell>
        <LoadingState />
      </SessionShell>
    );
  }
  if (organizations.error) {
    return (
      <SessionShell>
        <ErrorState message={(organizations.error as { message?: string }).message} />
      </SessionShell>
    );
  }

  const isSubmitting = createVisitorCheckout.isPending || createParticipantCheckout.isPending;
  const setupError = createVisitorCheckout.error ?? createParticipantCheckout.error;
  const isCaptured = paymentResult?.payment.status === "CAPTURED";
  const isFailed = paymentResult?.payment.status === "FAILED";

  return (
    <SessionShell>
      <div className="portal-page">
        <header className="portal-header">
          <p className="eyebrow">Organization portal</p>
          <h1>Register athletes &amp; visitors</h1>
          <p>
            Registration and visitor onboarding create an order and require mock payment simulation before entries are
            confirmed or visitor tickets are generated.
          </p>
        </header>

        <div className="portal-grid">
          <Panel
            title={activeCheckout ? "Mock payment simulation & fulfillment" : "Create account, order & checkout"}
            eyebrow={activeCheckout ? "Step 2 · Payment gateway (MOCK)" : "Step 1 · Organization roster"}
          >
            {!activeCheckout ? (
              <form className="form-grid" onSubmit={submit}>
                <label>
                  Organization
                  <select
                    value={organizationId}
                    onChange={(event) => {
                      setOrganizationId(event.target.value);
                      setEventId("");
                      setSelectedCompetitions([]);
                      setStepCache({});
                    }}
                    required
                  >
                    <option value="">Select organization</option>
                    {organizations.data?.map((organization) => (
                      <option key={idOf(organization)} value={idOf(organization)}>
                        {organization.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Account type
                  <select
                    value={user.role}
                    onChange={(event) => {
                      setUser((current) => ({ ...current, role: event.target.value as UserForm["role"] }));
                      setStepCache({});
                    }}
                  >
                    <option value="PARTICIPANT">Participant (competitions)</option>
                    <option value="VISITOR">Visitor (entry ticket)</option>
                  </select>
                </label>

                <label>
                  Full name
                  <input
                    value={user.name}
                    onChange={(event) => setUser((current) => ({ ...current, name: event.target.value }))}
                    required
                  />
                </label>
                <label>
                  Email
                  <input
                    type="email"
                    value={user.email}
                    onChange={(event) => {
                      setUser((current) => ({ ...current, email: event.target.value }));
                      setStepCache({});
                    }}
                  />
                </label>
                <label>
                  Phone
                  <input
                    value={user.phone}
                    onChange={(event) => {
                      setUser((current) => ({ ...current, phone: event.target.value }));
                      setStepCache({});
                    }}
                  />
                </label>
                <label>
                  Temporary password
                  <input
                    type="password"
                    minLength={8}
                    value={user.password}
                    onChange={(event) => setUser((current) => ({ ...current, password: event.target.value }))}
                    required
                  />
                </label>

                <label>
                  Approved event
                  <select
                    value={eventId}
                    onChange={(event) => {
                      setEventId(event.target.value);
                      setSelectedCompetitions([]);
                      setStepCache((prev) => (prev.user ? { user: prev.user, participant: prev.participant } : {}));
                    }}
                    required
                    disabled={organizationEvents.isLoading}
                  >
                    <option value="">Select event</option>
                    {approvedEvents.map((association) => {
                      const ev = eventOf(association.eventId);
                      return (
                        <option key={idOf(association)} value={idOf(association.eventId)}>
                          {ev?.name ?? idOf(association.eventId)}
                        </option>
                      );
                    })}
                  </select>
                </label>

                {user.role === "PARTICIPANT" ? (
                  <>
                    <fieldset className="competition-select">
                      <legend>Competitions</legend>
                      {!eventId && <p className="muted">Select an approved event above to choose competitions.</p>}
                      {competitions.isLoading && <p className="muted">Loading competitions...</p>}
                      {competitions.data?.map((competition) => {
                        const id = idOf(competition);
                        return (
                          <label className="competition-option" key={id}>
                            <input
                              type="checkbox"
                              checked={selectedCompetitions.includes(id)}
                              onChange={() => toggleCompetition(id)}
                            />
                            <span>{competition.name}</span>
                            <small>{competition.type}</small>
                          </label>
                        );
                      })}
                      {eventId && !competitions.isLoading && !competitions.data?.length && (
                        <p className="muted">No available competitions for this event.</p>
                      )}
                    </fieldset>
                    <div className="price-preview">
                      <b>Server pricing</b>
                      {activePricing.length ? (
                        <>
                          {activePricing.map((item) => (
                            <span key={idOf(item)}>
                              {item.chargeType.replace(/_/g, " ")}: {formatCurrency(item.amount, item.currency)}
                            </span>
                          ))}
                          {estimatedTotal !== null && (
                            <span>
                              <b>Order total ({selectedCompetitions.length} comp):</b>{" "}
                              {formatCurrency(estimatedTotal, regPrice?.currency ?? "INR")}
                            </span>
                          )}
                        </>
                      ) : (
                        <span>Owner pricing has not been configured yet.</span>
                      )}
                    </div>
                    {eventId && !pricing.isLoading && !participantPricingReady && (
                      <p className="field-error" role="alert">
                        Participant registration is unavailable until the owner configures event registration
                        {selectedCompetitions.length > 1 ? " and competition entry" : ""} pricing.
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <label>
                      Ticket quantity (1–20)
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={ticketQuantity}
                        onChange={(event) => setTicketQuantity(Math.max(1, Math.min(20, Number(event.target.value) || 1)))}
                        required
                      />
                    </label>
                    <div className="price-preview">
                      <b>Visitor ticket pricing</b>
                      {ticketPrice ? (
                        <>
                          <span>
                            TICKET: {formatCurrency(ticketPrice.amount, ticketPrice.currency)} × {ticketQuantity}
                          </span>
                          {estimatedTotal !== null && (
                            <span>
                              <b>Order total:</b> {formatCurrency(estimatedTotal, ticketPrice.currency)}
                            </span>
                          )}
                        </>
                      ) : (
                        <span>
                          {eventId
                            ? "Visitor ticket pricing has not been configured by the owner yet."
                            : "Select an approved event to view ticket pricing."}
                        </span>
                      )}
                    </div>
                    {eventId && !pricing.isLoading && !visitorPricingReady && (
                      <p className="field-error" role="alert">
                        Visitor ticket purchase is unavailable until the owner configures TICKET pricing for this event.
                      </p>
                    )}
                  </>
                )}

                {setupError && (
                  <p className="field-error" role="alert">
                    {errorMessage(setupError, "Unable to create order and start mock checkout.")}
                  </p>
                )}

                <Button
                  disabled={
                    isSubmitting ||
                    !organizations.data?.length ||
                    !eventId ||
                    (user.role === "PARTICIPANT" && (selectedCompetitions.length === 0 || !participantPricingReady)) ||
                    (user.role === "VISITOR" && !visitorPricingReady)
                  }
                >
                  <CreditCard size={15} aria-hidden="true" />{" "}
                  {isSubmitting
                    ? "Creating account & order…"
                    : user.role === "PARTICIPANT"
                      ? "Register & proceed to mock payment"
                      : "Create visitor & proceed to mock payment"}
                </Button>
              </form>
            ) : (
              <div className="form-grid">
                <div className="quick-stat">
                  <span>
                    ORDER {activeCheckout.order.orderNo ?? `#${idOf(activeCheckout.order).slice(-8)}`} ·{" "}
                    {activeCheckout.role}
                  </span>
                  <StatusBadge tone={isCaptured ? "success" : isFailed ? "live" : "warning"}>
                    {isCaptured ? "PAID" : isFailed ? "PAYMENT FAILED" : "PENDING PAYMENT"}
                  </StatusBadge>
                </div>

                <div className="price-preview">
                  <b>Checkout summary ({activeCheckout.checkout.provider})</b>
                  <span>Holder: {activeCheckout.user.name}</span>
                  <span>Provider Order: {activeCheckout.checkout.providerOrderId}</span>
                  <span>Provider Payment ID: {activeCheckout.checkout.providerPaymentId}</span>
                  {activeCheckout.items.map((item) => (
                    <span key={idOf(item) || item.description}>
                      {item.description ?? item.type ?? item.itemType}:{" "}
                      {formatCurrency(item.totalAmount ?? item.amount ?? 0, item.currency ?? activeCheckout.checkout.currency)}
                    </span>
                  ))}
                  <span>
                    <b>Total due:</b>{" "}
                    {formatCurrency(activeCheckout.checkout.amount, activeCheckout.checkout.currency)}
                  </span>
                </div>

                {!isCaptured && (
                  <>
                    <label>
                      Failure reason (used only if simulating failure)
                      <input
                        value={failureReason}
                        onChange={(event) => setFailureReason(event.target.value)}
                        placeholder="Simulated payment declined"
                      />
                    </label>

                    {isFailed && (
                      <p className="field-error" role="alert">
                        Simulated payment failed. Order remains PENDING — retry checkout or simulate capture.
                      </p>
                    )}

                    {(simulatePayment.error || createCheckout.error) && (
                      <p className="field-error" role="alert">
                        {errorMessage(simulatePayment.error ?? createCheckout.error)}
                      </p>
                    )}

                    <div className="form-actions">
                      {!isFailed ? (
                        <>
                          <Button
                            type="button"
                            disabled={simulatePayment.isPending}
                            onClick={() => handleSimulateOutcome("CAPTURED")}
                          >
                            <CheckCircle2 size={15} aria-hidden="true" />{" "}
                            {simulatePayment.isPending ? "Simulating…" : "Simulate payment success (Capture)"}
                          </Button>
                          <Button
                            type="button"
                            className="secondary"
                            disabled={simulatePayment.isPending}
                            onClick={() => handleSimulateOutcome("FAILED")}
                          >
                            <XCircle size={15} aria-hidden="true" /> Simulate payment failure
                          </Button>
                        </>
                      ) : (
                        <Button
                          type="button"
                          disabled={createCheckout.isPending}
                          onClick={handleRetryCheckout}
                        >
                          <RotateCcw size={15} aria-hidden="true" />{" "}
                          {createCheckout.isPending ? "Starting new session…" : "Retry checkout & mock payment"}
                        </Button>
                      )}
                    </div>
                  </>
                )}

                {isCaptured && paymentResult && (
                  <>
                    <p className="success-message" role="status">
                      {activeCheckout.role === "PARTICIPANT"
                        ? "Payment captured! Order marked PAID, participant registration and competition entries CONFIRMED, and participant commission recorded."
                        : "Payment captured! Order marked PAID, visitor tickets generated, and visitor commission recorded."}
                    </p>

                    <div className="price-preview">
                      <b>Payment receipt</b>
                      <span>Provider: {paymentResult.payment.provider}</span>
                      <span>Payment ID: {paymentResult.payment.providerPaymentId}</span>
                      <span>
                        Amount:{" "}
                        {formatCurrency(
                          paymentResult.payment.amount,
                          paymentResult.payment.currency ?? activeCheckout.checkout.currency,
                        )}
                      </span>
                      <span>Verified: {formatDateTime(paymentResult.payment.verifiedAt)}</span>
                    </div>

                    {paymentResult.tickets?.length ? (
                      <div className="event-list">
                        {paymentResult.tickets.map((ticket) => (
                          <article className="event-row" key={idOf(ticket)}>
                            <div>
                              <h3>
                                <TicketIcon size={14} style={{ verticalAlign: "text-bottom", marginRight: 6 }} />
                                {ticket.ticketNo ?? idOf(ticket)}
                              </h3>
                              <p>
                                Visitor ticket · Holder: {activeCheckout.user.name} (visitor can view QR under Account)
                              </p>
                            </div>
                            <StatusBadge tone={ticket.status === "USED" ? "warning" : "success"}>
                              {ticket.status ?? "VALID"}
                            </StatusBadge>
                          </article>
                        ))}
                      </div>
                    ) : null}

                    <div className="form-actions">
                      <Button type="button" onClick={resetForNext}>
                        Register another person
                      </Button>
                    </div>
                  </>
                )}
              </div>
            )}
          </Panel>

          <Panel title="Organization access" eyebrow="Scope">
            <div className="event-list">
              {organizations.data?.length ? (
                organizations.data.map((organization) => (
                  <article className="event-row" key={idOf(organization)}>
                    <div>
                      <h3>{organization.name}</h3>
                      <p>{organization.type} - You manage this organization</p>
                    </div>
                  </article>
                ))
              ) : (
                <p className="muted">No active organization memberships were returned for this account.</p>
              )}
            </div>
          </Panel>

          <Panel title="Recent orders & tickets" eyebrow="Mock payment queue">
            <div className="event-list">
              {myOrders.isLoading && <p className="muted">Loading orders...</p>}
              {myOrders.data?.length ? (
                myOrders.data.map((order) => {
                  const oId = idOf(order);
                  const orderTickets = (order.items ?? [])
                    .map((item) => item.ticket)
                    .filter((t): t is NonNullable<typeof t> => Boolean(t));
                  const pending = order.status === "PENDING";
                  return (
                    <article className="event-row" key={oId}>
                      <div>
                        <h3>
                          {order.orderNo ?? `#${oId.slice(-8)}`} ·{" "}
                          {formatCurrency(order.total ?? order.totalAmount ?? order.amount ?? 0, order.currency ?? "INR")}
                        </h3>
                        <p>
                          {orderTickets.length
                            ? `Tickets: ${orderTickets.map((t) => `${t.ticketNo} (${t.status ?? "VALID"})`).join(", ")}`
                            : `${order.items?.length ?? 0} item(s)`}
                        </p>
                      </div>
                      <div className="row-actions">
                        <StatusBadge tone={order.status === "PAID" ? "success" : pending ? "warning" : "neutral"}>
                          {order.status ?? "PENDING"}
                        </StatusBadge>
                        {pending && (
                          <Button
                            type="button"
                            className="secondary"
                            disabled={createCheckout.isPending}
                            onClick={() => resumeOrderCheckout(order)}
                          >
                            Pay
                          </Button>
                        )}
                      </div>
                    </article>
                  );
                })
              ) : (
                <p className="muted">No orders created yet.</p>
              )}
            </div>
          </Panel>

          <Panel title="Registered participants" eyebrow="Organization roster">
            <div className="event-list">
              {participants.isLoading && <p className="muted">Loading participants...</p>}
              {participants.data?.length ? (
                participants.data.map((registration, index) => (
                  <article
                    className="event-row"
                    key={String(recordOf(registration).id ?? recordOf(registration)._id ?? index)}
                  >
                    <div>
                      <h3>{participantName(registration)}</h3>
                      <p>{String(recordOf(registration).registrationNo ?? "Registered for an organization event")}</p>
                    </div>
                    <StatusBadge tone={recordOf(registration).status === "CONFIRMED" ? "success" : "warning"}>
                      {String(recordOf(registration).status ?? "PENDING")}
                    </StatusBadge>
                  </article>
                ))
              ) : (
                <p className="muted">No participants have been registered yet.</p>
              )}
            </div>
          </Panel>

          <Panel title="Visitors & members" eyebrow="Organization roster">
            <div className="event-list">
              {members.isLoading && <p className="muted">Loading members...</p>}
              {members.data?.length ? (
                members.data.map((member, index) => (
                  <article className="event-row" key={String(recordOf(member).id ?? recordOf(member)._id ?? index)}>
                    <div>
                      <h3>{memberName(member)}</h3>
                      <p>{String(recordOf(member).status ?? "ACTIVE")}</p>
                    </div>
                  </article>
                ))
              ) : (
                <p className="muted">No visitors or members have been added yet.</p>
              )}
            </div>
          </Panel>
        </div>
      </div>
    </SessionShell>
  );
}
