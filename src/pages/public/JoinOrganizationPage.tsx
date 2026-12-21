import { useMutation } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { CreditCard, QrCode, RotateCcw } from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { PublicLayout } from "../../components/PublicLayout";
import { PublicSocialLinks } from "../../components/PublicSocialLinks";
import { QrTicketPass } from "../../components/QrCodeCard";
import { Button, ErrorState, LoadingState, Panel, StatusBadge } from "../../components/ui";
import { useAuth } from "../../features/auth/AuthProvider";
import { authApi } from "../../features/auth/auth";
import {
  useCreateRazorpayOrder,
  usePublicOrganization,
  useVerifyRazorpayPayment,
} from "../../features/events/hooks";
import { eventsApi } from "../../services/api/events";
import type { OrgJoinRegisterResponse, RazorpayOrder, RazorpayVerificationResult } from "../../types/api";
import {
  errorMessage,
  duplicateFieldLabel,
  formatCurrency,
  formatDateTime,
  formatWeightRange,
  idOf,
  matchCategoryForWeight,
  weighInStatusLabel,
} from "../../utils/format";

const BIO_CHARACTER_LIMIT = 280;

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
  const [emailCode, setEmailCode] = useState("");
  const [emailVerificationId, setEmailVerificationId] = useState("");
  const [emailVerified, setEmailVerified] = useState(false);
  const [emailVerificationMessage, setEmailVerificationMessage] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [bio, setBio] = useState("");
  const [eventId, setEventId] = useState("");
  const [selectedCompetitions, setSelectedCompetitions] = useState<string[]>([]);
  const [ticketQuantity, setTicketQuantity] = useState(1);

  const [registrationResult, setRegistrationResult] = useState<OrgJoinRegisterResponse | null>(null);
  const [registrationToken, setRegistrationToken] = useState<string | null>(null);
  const [razorpayOrder, setRazorpayOrder] = useState<RazorpayOrder | null>(null);
  const [paymentResult, setPaymentResult] = useState<RazorpayVerificationResult | null>(null);
  const [paymentMessage, setPaymentMessage] = useState<string | null>(null);

  const createCheckout = useCreateRazorpayOrder();
  const verifyPayment = useVerifyRazorpayPayment();
  const requestEmailCode = useMutation({
    mutationFn: () => authApi.requestEmailCode(email.trim()),
    onSuccess: (result) => {
      setEmailVerificationId(result.verificationId);
      setEmailVerificationMessage("Verification code sent. It expires in 5 minutes.");
    },
  });
  const verifyEmailCode = useMutation({
    mutationFn: () => authApi.verifyEmailCode({ verificationId: emailVerificationId, code: emailCode.trim() }),
    onSuccess: (result) => {
      setEmailVerified(result.verified);
      setEmailVerificationMessage(result.verified ? "Email verified." : "The verification code is invalid.");
    },
  });

  const registerMutation = useMutation({
    mutationFn: (payload: Parameters<typeof eventsApi.publicOrganizationRegister>[1]) =>
      eventsApi.publicOrganizationRegister(activeCode, payload),
    onSuccess: async (res) => {
      setRegistrationResult(res);
      setRegistrationToken(res.registrationToken);
      const checkoutOrder = await createCheckout.mutateAsync({ orderId: idOf(res.order), authToken: res.registrationToken });
      setRazorpayOrder(checkoutOrder);
    },
  });

  useEffect(() => {
    if (orgQuery.data?.events.length && !eventId) {
      const matched =
        preselectedEventId && orgQuery.data.events.find((item) => idOf(item.event) === preselectedEventId);
      setEventId(idOf((matched || orgQuery.data.events[0]).event));
    }
  }, [eventId, orgQuery.data, preselectedEventId]);

  useEffect(() => {
    if (!registerMutation.error) return;
    const field = duplicateFieldLabel(registerMutation.error);
    if (!field) return;
    const inputName = field === "mobile number" ? "phone" : field;
    window.setTimeout(() => document.querySelector<HTMLInputElement>(`input[name="${inputName}"]`)?.focus(), 0);
  }, [registerMutation.error]);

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
    if (!emailVerified || !emailVerificationId) {
      setEmailVerificationMessage("Verify your email before continuing to payment.");
      return;
    }
    registerMutation.mutate({
      role,
      name: name.trim(),
      username: username.trim(),
      age: Number(age),
      weight: Number(weight),
      email: email.trim(),
      emailVerificationId,
      phone: phone.trim() || undefined,
      password,
      bio: bio.trim() || undefined,
      eventId,
      competitionIds: role === "PARTICIPANT" ? selectedCompetitions : undefined,
      quantity: role === "VISITOR" ? ticketQuantity : undefined,
    });
  };

  const handlePay = () => {
    if (!registrationResult || !razorpayOrder) return;
    const Razorpay = window.Razorpay;
    const key = import.meta.env.VITE_RAZORPAY_KEY_ID || razorpayOrder.key_id;
    if (!Razorpay || !key) {
      setPaymentMessage("Payment checkout is unavailable. Please refresh and try again.");
      return;
    }

    setPaymentMessage(null);
    const checkout = new Razorpay({
      key,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      name: "Sahaksh League",
      description: "Event registration",
      order_id: razorpayOrder.order_id,
      prefill: {
        name: registrationResult.user.name,
        email: registrationResult.user.email ?? undefined,
        contact: registrationResult.user.phone ?? undefined,
      },
      theme: { color: "#f4b400" },
      handler: async (response) => {
        try {
          const result = await verifyPayment.mutateAsync({
            orderId: idOf(registrationResult.order),
            authToken: registrationToken ?? undefined,
            ...response,
          });
          if (!result.verified) throw new Error("Payment verification failed.");
          if (!result.token) throw new Error("Payment was verified, but an account token was not returned.");
          startSession(result.token);
          setPaymentResult(result);
          setPaymentMessage(null);
        } catch (error) {
          setPaymentMessage(errorMessage(error, "Payment verification failed. Please contact support if you were charged."));
        }
      },
      modal: {
        ondismiss: () => {
          setRegistrationResult(null);
          setRegistrationToken(null);
          setRazorpayOrder(null);
          setPaymentResult(null);
          setPaymentMessage("Payment cancelled. No ticket was issued. You can restart registration when ready.");
        },
      },
    });
    checkout.on("payment.failed", (event) => {
      setRegistrationResult(null);
      setRegistrationToken(null);
      setRazorpayOrder(null);
      setPaymentResult(null);
      setPaymentMessage(event.error?.description || "Payment failed. Please try again.");
    });
    checkout.open();
  };

  const handleRetryCheckout = () => {
    if (!registrationResult) return;
    if (!registrationToken) return;
    createCheckout.mutate({ orderId: idOf(registrationResult.order), authToken: registrationToken }, {
      onSuccess: (res) => {
        setPaymentResult(null);
        setPaymentMessage(null);
        setRazorpayOrder(res);
      },
    });
  };

  return (
    <PublicLayout>
      <div className="page">
        <header className="workspace-header">
          <p className="eyebrow">Join your local fitness community</p>
          <h1>
            {orgQuery.data
              ? `Join via ${orgQuery.data.organization.name}`
              : "Join with your gym code"}
          </h1>
          <p>
            Take part in a friendly local challenge or come along to cheer. Fill in your profile, review the event
            details and entry fee, then complete payment to get your gym-linked QR ticket.
          </p>
        </header>

        {orgQuery.data && <div className="public-organization-contact"><PublicSocialLinks {...orgQuery.data.organization} /></div>}

        {!activeCode && (
          <Panel title="Enter organization code or name" eyebrow="Step 1">
            <form
              className="form-grid"
              onSubmit={(e) => {
                e.preventDefault();
                if (lookupInput.trim()) navigate(`/join/${encodeURIComponent(lookupInput.trim())}`);
              }}
            >
              <label>
                Organization invite code or name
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
                  name="username"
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
                <input
                  name="email"
                  type="email"
                  value={email}
                  required
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setEmailVerified(false);
                    setEmailVerificationId("");
                    setEmailCode("");
                    setEmailVerificationMessage("");
                  }}
                />
                <div className="form-actions">
                  <Button
                    type="button"
                    className="secondary"
                    disabled={!email.trim() || requestEmailCode.isPending || emailVerified}
                    onClick={() => requestEmailCode.mutate()}
                  >
                    {requestEmailCode.isPending ? "Sending code…" : emailVerificationId ? "Resend code" : "Send verification code"}
                  </Button>
                </div>
                {emailVerificationId && !emailVerified && (
                  <div className="form-inline-two">
                    <label>
                      Email verification code
                      <input
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        value={emailCode}
                        onChange={(e) => setEmailCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                        placeholder="6-digit code"
                      />
                    </label>
                    <Button
                      type="button"
                      disabled={emailCode.length !== 6 || verifyEmailCode.isPending}
                      onClick={() => verifyEmailCode.mutate()}
                    >
                      {verifyEmailCode.isPending ? "Verifying…" : "Verify email"}
                    </Button>
                  </div>
                )}
                {emailVerificationMessage && (
                  <small className={emailVerified ? "success-message" : "field-hint"}>{emailVerificationMessage}</small>
                )}
                {(requestEmailCode.error || verifyEmailCode.error) && (
                  <small className="field-error" role="alert">
                    {errorMessage(requestEmailCode.error ?? verifyEmailCode.error, "Unable to verify this email.")}
                  </small>
                )}
              </label>
              <label>
                Phone
                <input name="phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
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
                  maxLength={BIO_CHARACTER_LIMIT}
                />
                <small className="field-hint bio-counter">{bio.length}/{BIO_CHARACTER_LIMIT} characters</small>
              </label>

              {role === "PARTICIPANT" && selectedEvent && (
                <>
                  <fieldset className="competition-select">
                    <legend>Select competitions</legend>
                    {selectedEvent.competitions?.length ? (
                      selectedEvent.competitions.map((comp) => {
                        const cId = idOf(comp);
                        const parsedWeight = weight.trim() ? Number(weight) : undefined;
                        const matchedCat =
                          parsedWeight !== undefined && Number.isFinite(parsedWeight)
                            ? matchCategoryForWeight(comp.categories, parsedWeight)
                            : undefined;
                        return (
                          <label className="competition-option" key={cId}>
                            <input
                              type="checkbox"
                              checked={selectedCompetitions.includes(cId)}
                              onChange={() => toggleCompetition(cId)}
                            />
                            <span>
                              {comp.name}
                              {matchedCat ? (
                                <small style={{ display: "block", color: "var(--accent)" }}>
                                  Provisional category: {matchedCat.name} ({formatWeightRange(matchedCat)})
                                </small>
                              ) : comp.categories?.length ? (
                                <small style={{ display: "block" }}>
                                  Enter weight to preview matching category ({comp.categories.length} weight classes)
                                </small>
                              ) : null}
                            </span>
                            <small>{comp.type}</small>
                          </label>
                        );
                      })
                    ) : (
                      <p className="muted">No competitions available for this event.</p>
                    )}
                  </fieldset>
                  <p className="muted" style={{ margin: "0 0 8px" }}>
                    <strong>Weigh-in notice:</strong> Final category will be labeled at the time of weigh-in by
                    organisers.
                  </p>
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
                  !emailVerified ||
                  (role === "PARTICIPANT" && (selectedCompetitions.length === 0 || !participantPricingReady)) ||
                  (role === "VISITOR" && !visitorPricingReady)
                }
              >
                <CreditCard size={15} aria-hidden="true" />{" "}
                {registerMutation.isPending ? "Preparing your payment…" : "Continue to payment"}
              </Button>
            </form>
          </Panel>
        )}

        {registrationResult && razorpayOrder && (
          <Panel title="Complete payment to activate & issue QR ticket" eyebrow="Step 2 · Payment gateway">
            <div className="form-grid">
              <div className="quick-stat">
                <span>
                  {registrationResult.organization.name} ·{" "}
                  {registrationResult.order.orderNo ?? idOf(registrationResult.order)}
                </span>
                <StatusBadge
                  tone={paymentResult?.payment.status === "CAPTURED" ? "success" : "warning"}
                >
                  {paymentResult?.payment.status === "CAPTURED" ? "PAID" : "PENDING"}
                </StatusBadge>
              </div>

              <div className="price-preview order-summary">
                <b>Order summary · payment details</b>
                <span>Account: {registrationResult.user.name} (@{registrationResult.user.username})</span>
                <span>Weight: {registrationResult.user.weight} kg · Age: {registrationResult.user.age}</span>
                {registrationResult.competitionEntries?.length ? (
                  <>
                    <b>Assigned competitions &amp; provisional categories</b>
                    {registrationResult.competitionEntries.map((entry) => {
                      const compObj =
                        typeof entry.competition === "object" && entry.competition ? entry.competition : undefined;
                      return (
                        <span key={idOf(entry)}>
                          {compObj?.name ?? "Competition"}:{" "}
                          {entry.category
                            ? `${entry.category.name} (${formatWeightRange(entry.category)})`
                            : "Standard / Uncategorized"}{" "}
                          · {weighInStatusLabel(entry.weighInStatus)}
                        </span>
                      );
                    })}
                    <small className="muted">
                      Final category will be labeled at the time of weigh-in by organisers.
                    </small>
                  </>
                ) : null}
                <span>
                  Amount due: {formatCurrency(razorpayOrder.amount / 100, razorpayOrder.currency)}
                </span>
              </div>

              {paymentResult?.payment.status !== "CAPTURED" && (
                <>
                  {paymentMessage && <p className="field-error" role="alert">{paymentMessage}</p>}
                  {(verifyPayment.error || createCheckout.error) && (
                    <p className="field-error" role="alert">
                      {errorMessage(verifyPayment.error ?? createCheckout.error)}
                    </p>
                  )}
                  <div className="form-actions">
                    {paymentResult?.payment.status !== "FAILED" ? (
                      <>
                        <Button
                          type="button"
                          disabled={verifyPayment.isPending}
                          onClick={handlePay}
                        >
                          <CreditCard size={15} />{" "}
                          {verifyPayment.isPending ? "Verifying payment..." : "Pay with Razorpay"}
                        </Button>
                        <Button
                          type="button"
                          className="secondary"
                          disabled={verifyPayment.isPending}
                          onClick={handleRetryCheckout}
                        >
                          <RotateCcw size={15} /> Refresh payment order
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
                    {registrationResult.organization.name}. Final category will be labeled at the time of weigh-in by
                    organisers.
                  </p>
                  {registrationResult.competitionEntries?.length ? (
                    <div className="price-preview">
                      <b>Your registered competitions &amp; categories</b>
                      {registrationResult.competitionEntries.map((entry) => {
                        const compObj =
                          typeof entry.competition === "object" && entry.competition ? entry.competition : undefined;
                        return (
                          <span key={idOf(entry)}>
                            {compObj?.name ?? "Competition"}:{" "}
                            {entry.category
                              ? `${entry.category.name} (${formatWeightRange(entry.category)})`
                              : "Uncategorized"}{" "}
                            · {weighInStatusLabel(entry.weighInStatus)}
                          </span>
                        );
                      })}
                    </div>
                  ) : null}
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
              <p className="muted payment-help">
                Payment issue or amount debited without a ticket?{" "}
                <a href="mailto:info@sahaksh.com?subject=Payment%20help%20-%20Sahaksh%20League">Email support</a> with your order number.
              </p>
            </div>
          </Panel>
        )}
      </div>
    </PublicLayout>
  );
}
