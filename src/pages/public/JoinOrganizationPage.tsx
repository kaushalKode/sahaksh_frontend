import { useMutation } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { CreditCard, RotateCcw } from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { PublicSocialLinks } from "../../components/PublicSocialLinks";
import { QrTicketPass } from "../../components/QrCodeCard";
import { Button, ErrorState, LoadingState, Panel, StatusBadge } from "../../components/ui";
import { useAuth } from "../../features/auth/AuthProvider";
import { authApi } from "../../features/auth/auth";
import { useUsernameAvailability } from "../../features/auth/useUsernameAvailability";
import { AuthShell } from "../../layouts/AuthShell";
import {
  useCreateRazorpayOrder,
  usePublicEvent,
  usePublicEvents,
  usePublicOrganization,
  useUploadAvatar,
  useVerifyRazorpayPayment,
} from "../../features/events/hooks";
import { eventsApi } from "../../services/api/events";
import { sanitizeUsername } from "../../utils/username";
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
import { checkoutPriceBreakdown, findApplicableCompetitionPackage } from "../../utils/pricing";

const BIO_CHARACTER_LIMIT = 280;

export default function JoinOrganizationPage() {
  const { codeOrSlug } = useParams();
  const [searchParams] = useSearchParams();
  const preselectedEventId = searchParams.get("eventId") ?? "";
  const referralParam = searchParams.get("referralCode") ?? searchParams.get("ref") ?? "";
  const { startSession } = useAuth();

  const activeCode = codeOrSlug ?? "";
  const [registrationSource, setRegistrationSource] = useState<"SELF" | "GYM" | "USER_REFERRAL">(
    activeCode || searchParams.get("gymCode") ? "GYM" : referralParam ? "USER_REFERRAL" : "SELF",
  );
  const [gymCode, setGymCode] = useState(activeCode || searchParams.get("gymCode") || "");
  const [referralCode, setReferralCode] = useState(referralParam);
  const organizationCode = activeCode || (registrationSource === "GYM" ? gymCode.trim() : "");
  const orgQuery = usePublicOrganization(organizationCode);
  const publicEventsQuery = usePublicEvents();

  const [role, setRole] = useState<"PARTICIPANT" | "VISITOR">("PARTICIPANT");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const usernameAvailability = useUsernameAvailability(username);
  const [age, setAge] = useState("");
  const [weight, setWeight] = useState("");
  const [email, setEmail] = useState("");
  const [emailCode, setEmailCode] = useState("");
  const [emailVerificationId, setEmailVerificationId] = useState("");
  const [emailVerified, setEmailVerified] = useState(false);
  const [emailVerificationMessage, setEmailVerificationMessage] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [displayImageFile, setDisplayImageFile] = useState<File | null>(null);
  const [displayImagePreview, setDisplayImagePreview] = useState("");
  const [displayImageMessage, setDisplayImageMessage] = useState("");
  const [bio, setBio] = useState("");
  const [fitnessIndustryRelated, setFitnessIndustryRelated] = useState(false);
  const [fitnessIndustryRole, setFitnessIndustryRole] = useState<"GYM_OWNER" | "TRAINER" | "COACH" | "OTHER">("OTHER");
  const [eventId, setEventId] = useState("");
  const [selectedCompetitions, setSelectedCompetitions] = useState<string[]>([]);
  const [ticketQuantity, setTicketQuantity] = useState(1);
  const [couponCode, setCouponCode] = useState("");
  const [validatedCouponKey, setValidatedCouponKey] = useState("");
  const normalizedCouponCode = couponCode.trim().toUpperCase();

  useEffect(() => {
    if (!displayImageFile) {
      setDisplayImagePreview("");
      return;
    }
    const previewUrl = URL.createObjectURL(displayImageFile);
    setDisplayImagePreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [displayImageFile]);

  const [registrationResult, setRegistrationResult] = useState<OrgJoinRegisterResponse | null>(null);
  const [registrationToken, setRegistrationToken] = useState<string | null>(null);
  const [razorpayOrder, setRazorpayOrder] = useState<RazorpayOrder | null>(null);
  const [paymentResult, setPaymentResult] = useState<RazorpayVerificationResult | null>(null);
  const [paymentMessage, setPaymentMessage] = useState<string | null>(null);

  const createCheckout = useCreateRazorpayOrder();
  const verifyPayment = useVerifyRazorpayPayment();
  const uploadAvatar = useUploadAvatar();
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
    mutationFn: (payload: Parameters<typeof eventsApi.publicRegistration>[0]) => eventsApi.publicRegistration(payload),
    onSuccess: async (res) => {
      setRegistrationResult(res);
      setRegistrationToken(res.registrationToken);
      try {
        const checkoutOrder = await createCheckout.mutateAsync({ orderId: idOf(res.order), authToken: res.registrationToken });
        setRazorpayOrder(checkoutOrder);
      } catch {
        setRazorpayOrder(null);
      }
    },
  });
  const couponValidationMutation = useMutation({
    mutationFn: (payload: Parameters<typeof eventsApi.validatePublicCoupon>[0]) => eventsApi.validatePublicCoupon(payload),
  });
  const usernameSubmitError = duplicateFieldLabel(registerMutation.error) === "username";

  const availableEvents = useMemo(
    () => (orgQuery.data?.events.map((item) => item.event) ?? (registrationSource === "GYM" ? [] : publicEventsQuery.data ?? []))
      .filter((event) => event.status === "PUBLISHED" || event.status === "LIVE"),
    [orgQuery.data, publicEventsQuery.data, registrationSource],
  );
  useEffect(() => {
    if (!eventId && preselectedEventId && availableEvents.some((item) => idOf(item) === preselectedEventId)) {
      setEventId(preselectedEventId);
    }
  }, [availableEvents, eventId, preselectedEventId]);

  useEffect(() => {
    if (!registerMutation.error) return;
    const field = duplicateFieldLabel(registerMutation.error);
    if (!field) return;
    const inputName = field === "mobile number" ? "phone" : field;
    window.setTimeout(() => document.querySelector<HTMLInputElement>(`input[name="${inputName}"]`)?.focus(), 0);
  }, [registerMutation.error]);

  const selectedEventEntry = availableEvents.find((event) => idOf(event) === eventId);
  const selectedEventQuery = usePublicEvent(!orgQuery.data ? selectedEventEntry?.slug : undefined);
  const selectedEvent = orgQuery.data
    ? orgQuery.data.events.find((item) => idOf(item.event) === eventId)?.event
    : selectedEventQuery.data;
  const activePricing = selectedEvent?.pricings ?? [];
  const regPrice = activePricing.find((p) => p.chargeType === "EVENT_REGISTRATION");
  const compPrice = activePricing.find((p) => p.chargeType === "COMPETITION_ENTRY");
  const packagePrice = findApplicableCompetitionPackage(activePricing, selectedCompetitions);
  const uncoveredCompetitionCount = selectedCompetitions.filter(
    (competitionId) => !packagePrice?.competitionIds?.map(String).includes(String(competitionId)),
  ).length;
  const ticketPrice = activePricing.find((p) => p.chargeType === "TICKET");
  const couponCurrency = role === "PARTICIPANT"
    ? packagePrice?.currency ?? regPrice?.currency ?? compPrice?.currency ?? "INR"
    : ticketPrice?.currency ?? "INR";
  const couponValidationKey = `${normalizedCouponCode}|${registrationSource}|${registrationSource === "GYM" ? organizationCode.trim().toUpperCase() : ""}|${eventId}|${role}|${couponCurrency}|${selectedCompetitions.slice().sort().join(",")}|${ticketQuantity}`;

  const participantPricingReady = Boolean((uncoveredCompetitionCount === 0 || regPrice) && (uncoveredCompetitionCount <= 1 || compPrice));
  const visitorPricingReady = Boolean(ticketPrice);

  const estimatedTotal = useMemo(() => {
    if (role === "PARTICIPANT") {
      if (!selectedCompetitions.length) return null;
      const regularEntryTotal = uncoveredCompetitionCount
        ? (regPrice?.amount ?? 0) + Math.max(0, uncoveredCompetitionCount - 1) * (compPrice?.amount ?? 0)
        : 0;
      if (!regPrice && uncoveredCompetitionCount > 0) return null;
      return (packagePrice?.amount ?? 0) + regularEntryTotal;
    }
    if (!ticketPrice) return null;
    return ticketPrice.amount * Math.max(1, ticketQuantity);
  }, [compPrice, uncoveredCompetitionCount, packagePrice, regPrice, role, selectedCompetitions.length, ticketPrice, ticketQuantity]);
  const checkoutGst = razorpayOrder && registrationResult
    ? checkoutPriceBreakdown({
        originalSubtotal: Number(estimatedTotal ?? registrationResult.order.subtotal ?? razorpayOrder.amount / 100),
        total: Number(registrationResult.order.total ?? razorpayOrder.amount / 100),
        hasCoupon: Boolean(registrationResult.order.couponCode || couponCode.trim()),
        discountAmount: registrationResult.order.discountAmount,
      })
    : null;

  const toggleCompetition = (cId: string) =>
    setSelectedCompetitions((prev) =>
      prev.includes(cId) ? prev.filter((item) => item !== cId) : [...prev, cId],
    );

  const checkCoupon = async (): Promise<boolean> => {
    if (!normalizedCouponCode) return true;
    try {
      await couponValidationMutation.mutateAsync({
        couponCode: normalizedCouponCode,
        registrationSource,
        gymCode: registrationSource === "GYM" ? organizationCode : undefined,
        currency: couponCurrency,
        subtotal: estimatedTotal ?? 0,
      });
      setValidatedCouponKey(couponValidationKey);
      return true;
    } catch {
      setValidatedCouponKey("");
      return false;
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventId) return;
    if (!emailVerified || !emailVerificationId) {
      setEmailVerificationMessage("Verify your email before continuing to payment.");
      return;
    }
    if (normalizedCouponCode && validatedCouponKey !== couponValidationKey && !(await checkCoupon())) return;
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
      registrationSource,
      gymCode: registrationSource === "GYM" ? organizationCode : undefined,
      referralCode: registrationSource === "USER_REFERRAL" ? referralCode.trim() : undefined,
      fitnessIndustryRelated,
      fitnessIndustryRole: fitnessIndustryRelated ? fitnessIndustryRole : undefined,
      competitionIds: role === "PARTICIPANT" ? selectedCompetitions : undefined,
      quantity: role === "VISITOR" ? ticketQuantity : undefined,
      couponCode: normalizedCouponCode || undefined,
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
          if (role === "PARTICIPANT" && displayImageFile) {
            try {
              await uploadAvatar.mutateAsync(displayImageFile);
              setDisplayImageMessage("Your display image was saved to your profile.");
            } catch (uploadError) {
              setDisplayImageMessage(`Registration succeeded, but the image could not be saved. You can upload it from your profile settings. ${errorMessage(uploadError)}`);
            }
          }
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
    <AuthShell>
      <div className="page join-checkout-page">
        <header className="workspace-header">
          <p className="eyebrow">Join your local fitness community</p>
          <h1>
            {orgQuery.data
              ? `Join via ${orgQuery.data.organization.name}`
              : activeCode
                ? "Join through your organization"
                : "Register for an event"}
          </h1>
          <p>
            Choose participant or visitor, select an event, then pay to activate the account and receive its QR pass.
          </p>
        </header>

        {orgQuery.data && <div className="public-organization-contact"><PublicSocialLinks {...orgQuery.data.organization} /></div>}

        {!activeCode && (
          <Panel title="Registration source" eyebrow="Step 1">
            <div className="form-grid">
              <label>
                How are you registering?
                <select value={registrationSource} onChange={(event) => {
                  const next = event.target.value as typeof registrationSource;
                  setRegistrationSource(next);
                  setEventId("");
                  setSelectedCompetitions([]);
                }}>
                  <option value="SELF">Register myself</option>
                  <option value="GYM">Through a gym referral</option>
                  <option value="USER_REFERRAL">Through another user</option>
                </select>
              </label>
              {registrationSource === "GYM" && <label>Gym invite code<input value={gymCode} onChange={(event) => { setGymCode(event.target.value); setEventId(""); setSelectedCompetitions([]); }} required /></label>}
              {registrationSource === "USER_REFERRAL" && <label>User referral code<input value={referralCode} onChange={(event) => setReferralCode(event.target.value.toUpperCase())} required /></label>}
            </div>
          </Panel>
        )}

        {registrationSource === "GYM" && organizationCode && orgQuery.isLoading && <LoadingState />}
        {registrationSource === "GYM" && organizationCode && orgQuery.error && (
          <ErrorState message={errorMessage(orgQuery.error, "Invalid or inactive organization invite link.")} />
        )}

        {(!activeCode || orgQuery.data) && !registrationResult && (
          <Panel title="Your registration details" eyebrow={orgQuery.data ? `Organization: ${orgQuery.data.organization.name}` : "Event signup"}>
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
                  <option value="">Select event</option>
                  {availableEvents.map((item) => (
                    <option key={idOf(item)} value={idOf(item)}>
                      {item.name} ({item.status})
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
                  aria-invalid={usernameAvailability === "taken" || usernameSubmitError}
                  aria-describedby={usernameSubmitError ? "join-username-duplicate" : "join-username-status"}
                  onChange={(e) => {
                    setUsername(sanitizeUsername(e.target.value));
                    registerMutation.reset();
                  }}
                  placeholder="e.g. rohan_99"
                  minLength={3}
                  maxLength={30}
                  required
                />
                {usernameSubmitError && <small id="join-username-duplicate" className="field-error" role="alert">This username is already taken. Choose another username.</small>}
                {!usernameSubmitError && <small id="join-username-status" className={usernameAvailability === "taken" ? "field-error" : usernameAvailability === "available" ? "success-message" : "field-hint"} role={usernameAvailability === "taken" ? "alert" : "status"}>
                  {usernameAvailability === "checking" ? "Checking username…" : usernameAvailability === "available" ? "Username is available." : usernameAvailability === "taken" ? "This username is already taken." : usernameAvailability === "error" ? "Could not check username availability. You can still try to register." : ""}
                </small>}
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
              {role === "PARTICIPANT" && (
                <div className="form-field">
                  <label htmlFor="participant-display-image">Display image (optional)</label>
                  <input
                    id="participant-display-image"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(event) => {
                      const file = event.target.files?.[0] ?? null;
                      if (file && !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
                        setDisplayImageFile(null);
                        setDisplayImageMessage("Choose a JPG, PNG, WebP, or GIF image.");
                        event.target.value = "";
                        return;
                      }
                      if (file && file.size > 10 * 1024 * 1024) {
                        setDisplayImageFile(null);
                        setDisplayImageMessage("Choose an image smaller than 10 MB.");
                        event.target.value = "";
                        return;
                      }
                      setDisplayImageFile(file);
                      setDisplayImageMessage("");
                    }}
                  />
                  <small className="field-hint">This image will be used for your profile, event listings, and participant dashboard display.</small>
                  {displayImagePreview && <img className="profile-avatar" src={displayImagePreview} alt="Selected participant display image preview" />}
                  {displayImageMessage && <small className={displayImageMessage.startsWith("Your display image") ? "success-message" : "field-error"} role="status">{displayImageMessage}</small>}
                </div>
              )}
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
                {emailVerificationId && (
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
                      disabled={emailVerified || emailCode.length !== 6 || verifyEmailCode.isPending}
                      onClick={() => verifyEmailCode.mutate()}
                    >
                      {emailVerified ? "Email verified" : verifyEmailCode.isPending ? "Verifying…" : "Verify email"}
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
              <label className="checkbox-label"><input type="checkbox" checked={fitnessIndustryRelated} onChange={(event) => setFitnessIndustryRelated(event.target.checked)} /> I work in the fitness industry</label>
              {fitnessIndustryRelated && <label>Your role<select value={fitnessIndustryRole} onChange={(event) => setFitnessIndustryRole(event.target.value as typeof fitnessIndustryRole)}><option value="GYM_OWNER">Gym owner</option><option value="TRAINER">Trainer</option><option value="COACH">Coach</option><option value="OTHER">Other</option></select></label>}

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
                        {packagePrice ? "Order total (registration + package)" : `Total for ${selectedCompetitions.length} competition(s)`}:{" "}
                        {formatCurrency(estimatedTotal, packagePrice?.currency ?? regPrice?.currency ?? "INR")}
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

              {selectedEvent && (
                <div className="form-grid">
                  {registrationSource === "GYM" && organizationCode && <p className="muted">Your gym’s active referral offer is applied automatically when you leave the coupon field empty. Entered regular coupons are checked before checkout and take precedence.</p>}
                  <label>
                    Discount coupon (optional)
                    <input value={couponCode} onChange={(event) => { setCouponCode(event.target.value.toUpperCase()); setValidatedCouponKey(""); couponValidationMutation.reset(); }} maxLength={40} placeholder="Enter coupon code" autoCapitalize="characters" />
                    <small className="muted coupon-hint">Discount and GST are confirmed at checkout.</small>
                  </label>
                  <div className="form-actions">
                    <Button type="button" className="secondary" disabled={!normalizedCouponCode || couponValidationMutation.isPending} onClick={() => void checkCoupon()}>
                      {couponValidationMutation.isPending ? "Applying coupon…" : "Apply coupon"}
                    </Button>
                    {validatedCouponKey === couponValidationKey && couponValidationMutation.data && <p className="success-message" role="status">Coupon {couponValidationMutation.data.couponCode} is valid for this registration.</p>}
                    {couponValidationMutation.error && <p className="field-error" role="alert">{errorMessage(couponValidationMutation.error, "Coupon could not be verified.")}</p>}
                  </div>
                </div>
              )}

              {(registerMutation.error || createCheckout.error) && (
                <p className="field-error" role="alert">
                  {errorMessage(registerMutation.error ?? createCheckout.error)}
                </p>
              )}

              <Button
                disabled={
                  registerMutation.isPending ||
                  couponValidationMutation.isPending ||
                  usernameAvailability === "checking" ||
                  usernameAvailability === "taken" ||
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

        {registrationResult && (
          <Panel title="Complete payment to activate & issue QR ticket" eyebrow="Step 2 · Payment gateway">
            <div className="form-grid">
              <div className="quick-stat">
                <span>
                  {registrationResult.organization?.name ?? "Independent registration"} ·{" "}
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
                {checkoutGst && razorpayOrder && (
                  <>
                    {(registrationResult.order.couponCode || couponCode.trim() || checkoutGst.discount > 0) && <span>{couponCode.trim() ? "Coupon applied" : registrationSource === "GYM" ? "Gym referral discount applied" : "Coupon applied"}{registrationResult.order.couponCode ? <>: <b>{registrationResult.order.couponCode}</b></> : couponCode.trim() ? <>: <b>{couponCode.trim().toUpperCase()}</b></> : null}</span>}
                    <div className="checkout-receipt" aria-label="Payment receipt">
                      <div className="receipt-line"><span>Amount before discount</span><strong>{formatCurrency(checkoutGst.originalSubtotal, razorpayOrder.currency)}</strong></div>
                      {(checkoutGst.discount > 0 || registrationResult.order.couponCode || couponCode.trim()) && <div className="receipt-line receipt-discount"><span>{registrationSource === "GYM" ? "Gym / coupon discount" : "Coupon discount"}</span><strong>−{formatCurrency(checkoutGst.discount, razorpayOrder.currency)}</strong></div>}
                      <div className="receipt-line"><span>GST <small>18% on {formatCurrency(checkoutGst.taxableSubtotal, razorpayOrder.currency)}</small></span><strong>{formatCurrency(checkoutGst.gst, razorpayOrder.currency)}</strong></div>
                      <div className="receipt-line receipt-total"><span>Total to pay</span><strong>{formatCurrency(checkoutGst.total, razorpayOrder.currency)}</strong></div>
                    </div>
                    <small className="muted">
                      Current Razorpay order amount: {formatCurrency(razorpayOrder.amount / 100, razorpayOrder.currency)}
                    </small>
                  </>
                )}
              </div>

              {!razorpayOrder && paymentResult?.payment.status !== "CAPTURED" && (
                <div className="form-actions">
                  {createCheckout.isPending
                    ? <p className="muted" role="status">Preparing your payment checkout…</p>
                    : <p className="field-error" role="alert">{createCheckout.error ? errorMessage(createCheckout.error, "Payment checkout could not be prepared.") : "Payment checkout is not ready yet."}</p>}
                  <Button type="button" disabled={createCheckout.isPending} onClick={handleRetryCheckout}>
                    <RotateCcw size={15} /> {createCheckout.isPending ? "Preparing checkout…" : "Retry checkout setup"}
                  </Button>
                </div>
              )}

              {razorpayOrder && paymentResult?.payment.status !== "CAPTURED" && (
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
                    Payment captured at {formatDateTime(paymentResult.payment.verifiedAt)}! {registrationResult.organization
                      ? `Your registration through ${registrationResult.organization.name} is confirmed.`
                      : "Your independent event registration is confirmed."} Final category will be labeled at the time of weigh-in by organisers.
                  </p>
                  {displayImageMessage && <p className={displayImageMessage.startsWith("Your display image") ? "success-message" : "field-error"} role="status">{displayImageMessage}</p>}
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
    </AuthShell>
  );
}
