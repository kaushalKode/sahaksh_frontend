import { useMutation } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, CreditCard, QrCode, RotateCcw, XCircle } from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { PublicLayout } from "../../components/PublicLayout";
import { QrTicketPass } from "../../components/QrCodeCard";
import { Button, ErrorState, LoadingState, Panel, StatusBadge } from "../../components/ui";
import { useAuth } from "../../features/auth/AuthProvider";
import {
  useCreatePaymentCheckout,
  usePublicOrganization,
  useSimulateMockPayment,
} from "../../features/events/hooks";
import { eventsApi } from "../../services/api/events";
import type { CheckoutSession, MockPaymentResult, OrgJoinRegisterResponse } from "../../types/api";
import { errorMessage, formatCurrency, formatDateTime, idOf } from "../../utils/format";

export default function JoinOrganizationPage() {
  const { codeOrSlug } = useParams();
  const [searchParams] = useSearchParams();
  const preselectedEventId = searchParams.get("eventId") ?? "";
  const navigate = useNavigate();
  const { startSession } = useAuth();

  const [lookupInput, setLookupInput] = useState(codeOrSlug ?? "");
  const activeCode = codeOrSlug ?? "";
  const orgQuery = usePublicOrganization(activeCode);

  const [role, setRole] = useState<"PARTICIPANT" | "VISITOR">("PARTICIPANT");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [age, setAge] = useState("");
  const [weight, setWeight] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [bio, setBio] = useState("");
  const [eventId, setEventId] = useState("");
  const [selectedCompetitions, setSelectedCompetitions] = useState<string[]>([]);
  const [ticketQuantity, setTicketQuantity] = useState(1);

  const [registrationResult, setRegistrationResult] = useState<OrgJoinRegisterResponse | null>(null);
  const [checkoutSession, setCheckoutSession] = useState<CheckoutSession | null>(null);
  const [paymentResult, setPaymentResult] = useState<MockPaymentResult | null>(null);
  const [failureReason, setFailureReason] = useState("Simulated payment declined");

  const createCheckout = useCreatePaymentCheckout();
  const simulatePayment = useSimulateMockPayment();

  const registerMutation = useMutation({
    mutationFn: (payload: Parameters<typeof eventsApi.publicOrganizationRegister>[1]) =>
      eventsApi.publicOrganizationRegister(activeCode, payload),
    onSuccess: async (res) => {
      startSession(res.token);
      setRegistrationResult(res);
      const checkoutRes = await createCheckout.mutateAsync(idOf(res.order));
      setCheckoutSession(checkoutRes.checkout);
    },
  });

  useEffect(() => {
    if (orgQuery.data?.events.length && !eventId) {
      const matched =
        preselectedEventId && orgQuery.data.events.find((item) => idOf(item.event) === preselectedEventId);
      setEventId(idOf((matched || orgQuery.data.events[0]).event));
    }
  }, [eventId, orgQuery.data, preselectedEventId]);

  const selectedEventEntry = useMemo(
    () => orgQuery.data?.events.find((e) => idOf(e.event) === eventId),
    [eventId, orgQuery.data],
  );
  const selectedEvent = selectedEventEntry?.event;
  const activePricing = selectedEvent?.pricings ?? [];
  const regPrice = activePricing.find((p) => p.chargeType === "EVENT_REGISTRATION");
  const compPrice = activePricing.find((p) => p.chargeType === "COMPETITION_ENTRY");
  const ticketPrice = activePricing.find((p) => p.chargeType === "TICKET");

  const participantPricingReady = Boolean(regPrice && (selectedCompetitions.length <= 1 || compPrice));
  const visitorPricingReady = Boolean(ticketPrice);

  const estimatedTotal = useMemo(() => {
    if (role === "PARTICIPANT") {
      if (!selectedCompetitions.length || !regPrice) return null;
      return regPrice.amount + Math.max(0, selectedCompetitions.length - 1) * (compPrice?.amount ?? 0);
    }
    if (!ticketPrice) return null;
    return ticketPrice.amount * Math.max(1, ticketQuantity);
  }, [compPrice, regPrice, role, selectedCompetitions.length, ticketPrice, ticketQuantity]);

  const toggleCompetition = (cId: string) =>
    setSelectedCompetitions((prev) =>
      prev.includes(cId) ? prev.filter((item) => item !== cId) : [...prev, cId],
    );

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventId) return;
    registerMutation.mutate({
      role,
      name: name.trim(),
      username: username.trim(),
      age: Number(age),
      weight: Number(weight),
      email: email.trim() || undefined,
      phone: phone.trim() || undefined,
      password,
      bio: bio.trim() || undefined,
      eventId,
      competitionIds: role === "PARTICIPANT" ? selectedCompetitions : undefined,
      quantity: role === "VISITOR" ? ticketQuantity : undefined,
    });
  };

  const handleSimulate = (outcome: "CAPTURED" | "FAILED") => {
    if (!registrationResult || !checkoutSession) return;
    simulatePayment.mutate(
      {
        orderId: idOf(registrationResult.order),
        providerPaymentId: checkoutSession.providerPaymentId,
        outcome,
        failureReason: outcome === "FAILED" ? failureReason.trim() || "Simulated payment declined" : undefined,
        eventId: idOf(registrationResult.order.eventId),
        organizationId: registrationResult.organization.id,
      },
      { onSuccess: (res) => setPaymentResult(res) },
    );
  };

  const handleRetryCheckout = () => {
    if (!registrationResult) return;
    createCheckout.mutate(idOf(registrationResult.order), {
      onSuccess: (res) => {
        setPaymentResult(null);
        simulatePayment.reset();
        setCheckoutSession(res.checkout);
      },
    });
  };

  return (
    <PublicLayout>
      <div className="page">
        <header className="workspace-header">
          <p className="eyebrow">Organization registration link</p>
          <h1>
            {orgQuery.data
              ? `Join via ${orgQuery.data.organization.name}`
              : "Self-register with an organization code"}
          </h1>
          <p>
            Enter your personal profile (`name`, unique `username`, `age`, `weight`), complete payment, and download
            your QR ticket linked to your gym.
          </p>
        </header>

        {!activeCode && (
          <Panel title="Enter organization code or slug" eyebrow="Step 1">
            <form
              className="form-grid"
              onSubmit={(e) => {
                e.preventDefault();
                if (lookupInput.trim()) navigate(`/join/${encodeURIComponent(lookupInput.trim())}`);
              }}
            >
              <label>
                Organization invite code or slug
                <input
                  value={lookupInput}
                  onChange={(e) => setLookupInput(e.target.value)}
                  placeholder="e.g. IRONFO-3A9F12"
                  required
                />
              </label>
              <Button type="submit">
                <QrCode size={15} aria-hidden="true" /> Load organization
              </Button>
            </form>
          </Panel>
        )}

        {activeCode && orgQuery.isLoading && <LoadingState />}
        {activeCode && orgQuery.error && (
          <ErrorState message={errorMessage(orgQuery.error, "Invalid or inactive organization invite link.")} />
        )}

        {orgQuery.data && !registrationResult && (
          <Panel title="Your registration details" eyebrow={`Code: ${orgQuery.data.organization.inviteCode ?? orgQuery.data.organization.slug}`}>
            <form className="form-grid" onSubmit={handleRegisterSubmit}>
              <label>
                Register as
                <select
                  value={role}
                  onChange={(e) => {
                    setRole(e.target.value as "PARTICIPANT" | "VISITOR");
                    setSelectedCompetitions([]);
                  }}
                >
                  <option value="PARTICIPANT">Participant (Compete in events)</option>
                  <option value="VISITOR">Visitor (Entry ticket &amp; voting)</option>
                </select>
              </label>

              <label>
                Event
                <select
                  value={eventId}
                  onChange={(e) => {
                    setEventId(e.target.value);
                    setSelectedCompetitions([]);
                  }}
                  required
                >
                  <option value="">Select approved event</option>
                  {orgQuery.data.events.map((item) => (
                    <option key={idOf(item.event)} value={idOf(item.event)}>
                      {item.event.name} ({item.event.status})
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Full name
                <input value={name} onChange={(e) => setName(e.target.value)} required />
              </label>
              <label>
                Unique username
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_.-]/g, ""))}
                  placeholder="e.g. rohan_99"
                  minLength={3}
                  maxLength={30}
                  required
                />
              </label>
              <label>
                Age
                <input
                  type="number"
                  min={5}
                  max={120}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  required
                />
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
                  required
                />
              </label>
              <label>
                Email
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
              <label>
                Phone
                <input value={phone} onChange={(e) => setPhone(e.target.value)} />
              </label>
              <label>
                Password (min 8 chars)
                <input
                  type="password"
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </label>
              <label>
                Bio (optional)
                <input
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Training focus, category, etc."
                />
              </label>

              {role === "PARTICIPANT" && selectedEvent && (
                <>
                  <fieldset className="competition-select">
                    <legend>Select competitions</legend>
                    {selectedEvent.competitions?.length ? (
                      selectedEvent.competitions.map((comp) => {
                        const cId = idOf(comp);
                        return (
                          <label className="competition-option" key={cId}>
                            <input
                              type="checkbox"
                              checked={selectedCompetitions.includes(cId)}
                              onChange={() => toggleCompetition(cId)}
                            />
                            <span>{comp.name}</span>
                            <small>{comp.type}</small>
                          </label>
                        );
                      })
                    ) : (
                      <p className="muted">No competitions available for this event.</p>
                    )}
                  </fieldset>
                  <div className="price-preview">
                    <b>Registration fee</b>
                    {estimatedTotal !== null ? (
                      <span>
                        Total for {selectedCompetitions.length} competition(s):{" "}
                        {formatCurrency(estimatedTotal, regPrice?.currency ?? "INR")}
                      </span>
                    ) : (
                      <span>Select at least one competition to view fee.</span>
                    )}
                  </div>
                </>
              )}

              {role === "VISITOR" && selectedEvent && (
                <>
                  <label>
                    Ticket quantity (1–20)
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={ticketQuantity}
                      onChange={(e) => setTicketQuantity(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                    />
                  </label>
                  <div className="price-preview">
                    <b>Ticket pricing</b>
                    {ticketPrice && estimatedTotal !== null ? (
                      <span>
                        {formatCurrency(ticketPrice.amount, ticketPrice.currency)} × {ticketQuantity} ={" "}
                        {formatCurrency(estimatedTotal, ticketPrice.currency)}
                      </span>
                    ) : (
                      <span>Ticket pricing has not been configured for this event yet.</span>
                    )}
                  </div>
                </>
              )}

              {(registerMutation.error || createCheckout.error) && (
                <p className="field-error" role="alert">
                  {errorMessage(registerMutation.error ?? createCheckout.error)}
                </p>
              )}

              <Button
                disabled={
                  registerMutation.isPending ||
                  createCheckout.isPending ||
                  !eventId ||
                  (!email.trim() && !phone.trim()) ||
                  (role === "PARTICIPANT" && (selectedCompetitions.length === 0 || !participantPricingReady)) ||
                  (role === "VISITOR" && !visitorPricingReady)
                }
              >
                <CreditCard size={15} aria-hidden="true" />{" "}
                {registerMutation.isPending ? "Creating account & order…" : "Continue to payment"}
              </Button>
            </form>
          </Panel>
        )}

        {registrationResult && checkoutSession && (
          <Panel title="Complete payment to activate & issue QR ticket" eyebrow="Step 2 · Payment gateway">
            <div className="form-grid">
              <div className="quick-stat">
                <span>
                  {registrationResult.organization.name} ·{" "}
                  {registrationResult.order.orderNo ?? idOf(registrationResult.order)}
                </span>
                <StatusBadge
                  tone={
                    paymentResult?.payment.status === "CAPTURED"
                      ? "success"
                      : paymentResult?.payment.status === "FAILED"
                        ? "live"
                        : "warning"
                  }
                >
                  {paymentResult?.payment.status === "CAPTURED"
                    ? "PAID"
                    : paymentResult?.payment.status === "FAILED"
                      ? "FAILED"
                      : "PENDING"}
                </StatusBadge>
              </div>

              <div className="price-preview">
                <b>Order summary</b>
                <span>Account: {registrationResult.user.name} (@{registrationResult.user.username})</span>
                <span>Weight: {registrationResult.user.weight} kg · Age: {registrationResult.user.age}</span>
                <span>
                  Amount due: {formatCurrency(checkoutSession.amount, checkoutSession.currency)}
                </span>
              </div>

              {paymentResult?.payment.status !== "CAPTURED" && (
                <>
                  <label>
                    Failure reason (for failure test)
                    <input value={failureReason} onChange={(e) => setFailureReason(e.target.value)} />
                  </label>
                  {(simulatePayment.error || createCheckout.error) && (
                    <p className="field-error" role="alert">
                      {errorMessage(simulatePayment.error ?? createCheckout.error)}
                    </p>
                  )}
                  <div className="form-actions">
                    {paymentResult?.payment.status !== "FAILED" ? (
                      <>
                        <Button
                          type="button"
                          disabled={simulatePayment.isPending}
                          onClick={() => handleSimulate("CAPTURED")}
                        >
                          <CheckCircle2 size={15} />{" "}
                          {simulatePayment.isPending ? "Processing…" : "Simulate payment success"}
                        </Button>
                        <Button
                          type="button"
                          className="secondary"
                          disabled={simulatePayment.isPending}
                          onClick={() => handleSimulate("FAILED")}
                        >
                          <XCircle size={15} /> Simulate failure
                        </Button>
                      </>
                    ) : (
                      <Button type="button" disabled={createCheckout.isPending} onClick={handleRetryCheckout}>
                        <RotateCcw size={15} /> Retry payment
                      </Button>
                    )}
                  </div>
                </>
              )}

              {paymentResult?.payment.status === "CAPTURED" && (
                <>
                  <p className="success-message" role="status">
                    Payment captured at {formatDateTime(paymentResult.payment.verifiedAt)}! You are registered under{" "}
                    {registrationResult.organization.name}.
                  </p>
                  {paymentResult.tickets?.length ? (
                    <div className="ticket-pass-grid">
                      {paymentResult.tickets.map((t) => (
                        <QrTicketPass key={idOf(t)} ticket={t} autoReveal />
                      ))}
                    </div>
                  ) : null}
                  <div className="form-actions">
                    <Link className="button" to={role === "PARTICIPANT" ? "/participant" : "/visitor"}>
                      Open my {role === "PARTICIPANT" ? "Participant" : "Visitor"} Portal
                    </Link>
                  </div>
                </>
              )}
            </div>
          </Panel>
        )}
      </div>
    </PublicLayout>
  );
}
