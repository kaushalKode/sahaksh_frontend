import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  RefreshCw,
  RotateCcw,
  Search,
  Share2,
  Ticket as TicketIcon,
  XCircle,
} from "lucide-react";
import { QrCodeImage, QrTicketPass, downloadQrPng, shareQrPng } from "../../components/QrCodeCard";
import sahakshLogo from "../../assets/sahaksh-league-logo.png";
import { Button, ErrorState, LoadingState, Panel, StatusBadge } from "../../components/ui";
import { SessionShell } from "../../layouts/SessionShell";
import { useUsernameAvailability } from "../../features/auth/useUsernameAvailability";
import { sanitizeUsername } from "../../utils/username";
import { eventsApi } from "../../services/api/events";
import {
  useCreatePaymentCheckout,
  useMyOrders,
  usePublicEvents,
  useSimulateMockPayment,
} from "../../features/events/hooks";
import {
  type OrgCheckoutState,
  useCreateAndCheckoutVisitor,
  useCreateAndRegisterParticipant,
  useEventPricingForOrganization,
  useOrganizationCompetitions,
  useOrganizationEvents,
  useOrganizationInvite,
  useOrganizationRoster,
  useOrganizations,
  useRegenerateOrganizationInvite,
  useUploadOrganizationLogo,
  useUpdateOrganization,
} from "../../features/organizations/hooks";
import { organizationsApi } from "../../services/api/organizations";
import type {
  Event,
  EventOrganization,
  EventRegistration,
  MockPaymentResult,
  Order,
  OrderItem,
  Participant,
  RegistrationCompetition,
  User,
} from "../../types/api";
import { exportRosterToExcel, exportRosterToPdf } from "../../utils/exportRoster";
import {
  asRecord,
  duplicateFieldLabel,
  errorMessage,
  formatCurrency,
  formatDateTime,
  formatWeightRange,
  idOf,
  matchCategoryForWeight,
  weighInStatusLabel,
} from "../../utils/format";
import { checkoutPriceBreakdown, findApplicableCompetitionPackage } from "../../utils/pricing";

type UserForm = {
  name: string;
  username: string;
  age: string;
  weight: string;
  email: string;
  phone: string;
  facebookUrl: string;
  instagramUrl: string;
  whatsappNumber: string;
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

const emptyUser: UserForm = {
  name: "",
  username: "",
  age: "",
  weight: "",
  email: "",
  phone: "",
  facebookUrl: "",
  instagramUrl: "",
  whatsappNumber: "",
  password: "",
  role: "PARTICIPANT",
};
const eventOf = (value: unknown) => (typeof value === "object" && value !== null ? (value as Event) : undefined);

export default function OrganizationPortalPage() {
  const organizations = useOrganizations();
  const uploadOrganizationLogo = useUploadOrganizationLogo();
  const updateOrganization = useUpdateOrganization();
  const createParticipantCheckout = useCreateAndRegisterParticipant();
  const createVisitorCheckout = useCreateAndCheckoutVisitor();
  const usernameSubmitError = duplicateFieldLabel(createVisitorCheckout.error ?? createParticipantCheckout.error) === "username";
  const createCheckout = useCreatePaymentCheckout();
  const simulatePayment = useSimulateMockPayment();
  const regenerateInvite = useRegenerateOrganizationInvite();
  const myOrders = useMyOrders();

  const [organizationId, setOrganizationId] = useState("");
  const [organizationProfile, setOrganizationProfile] = useState({ facebookUrl: "", instagramUrl: "", whatsappNumber: "", googleMapsUrl: "", address: "" });
  const [eventId, setEventId] = useState("");
  const [selectedCompetitions, setSelectedCompetitions] = useState<string[]>([]);
  const [ticketQuantity, setTicketQuantity] = useState(1);
  const [couponCode, setCouponCode] = useState("");
  const [user, setUser] = useState<UserForm>(emptyUser);
  const usernameAvailability = useUsernameAvailability(user.username);
  const [stepCache, setStepCache] = useState<StepCache>({});
  const [activeCheckout, setActiveCheckout] = useState<OrgCheckoutState | null>(null);
  const [paymentResult, setPaymentResult] = useState<MockPaymentResult | null>(null);
  const [failureReason, setFailureReason] = useState("Simulated payment declined");
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [rosterFilter, setRosterFilter] = useState<"ALL" | "PARTICIPANT" | "VISITOR">("ALL");
  const [rosterCategoryFilter, setRosterCategoryFilter] = useState("ALL");
  const [rosterSearch, setRosterSearch] = useState("");
  const [csvDownloading, setCsvDownloading] = useState(false);
  const [rosterQrBusyKey, setRosterQrBusyKey] = useState<string | null>(null);
  const [rosterQrSharedKey, setRosterQrSharedKey] = useState<string | null>(null);
  const [registrationValidationError, setRegistrationValidationError] = useState("");

  const organizationEvents = useOrganizationEvents(organizationId);
  const selectedOrganization = organizations.data?.find((organization) => idOf(organization) === organizationId);
  useEffect(() => {
    if (selectedOrganization) {
      setOrganizationProfile({
        facebookUrl: selectedOrganization.facebookUrl ?? "",
        instagramUrl: selectedOrganization.instagramUrl ?? "",
        whatsappNumber: selectedOrganization.whatsappNumber ?? "",
        googleMapsUrl: selectedOrganization.googleMapsUrl ?? "",
        address: selectedOrganization.address ?? "",
      });
    }
  }, [selectedOrganization]);
  const publicEvents = usePublicEvents();
  const invite = useOrganizationInvite(organizationId);
  const roster = useOrganizationRoster(organizationId);
  const competitions = useOrganizationCompetitions(organizationId, eventId);
  const pricing = useEventPricingForOrganization(eventId);

  const eventsById = useMemo(() => {
    const map = new Map<string, Event>();
    (publicEvents.data ?? []).forEach((ev) => {
      const id = idOf(ev);
      if (id) map.set(id, ev);
    });
    return map;
  }, [publicEvents.data]);

  const resolveAssociationEvent = (association: EventOrganization) => {
    const rec = asRecord(association);
    const directEvent = eventOf(rec.event) ?? eventOf(association.eventId);
    const evId = idOf(rec.event ?? association.eventId);
    const lookupEvent = evId ? eventsById.get(evId) : undefined;
    const name =
      directEvent?.name ??
      lookupEvent?.name ??
      (typeof rec.eventName === "string" && rec.eventName ? rec.eventName : undefined) ??
      "Approved Event";
    const status = directEvent?.status ?? lookupEvent?.status;
    return { id: evId, name, status };
  };

  useEffect(() => {
    if (!organizationId && organizations.data?.[0]) setOrganizationId(idOf(organizations.data[0]));
  }, [organizationId, organizations.data]);

  const approvedEvents = useMemo(
    () => (organizationEvents.data ?? []).filter((association) => association.status === "APPROVED"),
    [organizationEvents.data],
  );

  const selectedAssociation = useMemo(
    () => approvedEvents.find((association) => resolveAssociationEvent(association).id === eventId),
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
  const packagePrice = useMemo(
    () => findApplicableCompetitionPackage(activePricing, selectedCompetitions),
    [activePricing, selectedCompetitions],
  );
  const uncoveredCompetitionCount = useMemo(
    () => selectedCompetitions.filter(
      (competitionId) => !packagePrice?.competitionIds?.map(String).includes(String(competitionId)),
    ).length,
    [packagePrice, selectedCompetitions],
  );
  const ticketPrice = useMemo(
    () => activePricing.find((item) => item.chargeType === "TICKET"),
    [activePricing],
  );

  const participantPricingReady = Boolean((uncoveredCompetitionCount === 0 || regPrice) && (uncoveredCompetitionCount <= 1 || compPrice));
  const visitorPricingReady = Boolean(ticketPrice);

  const estimatedTotal = useMemo(() => {
    if (user.role === "PARTICIPANT") {
      if (!selectedCompetitions.length) return null;
      const regularEntryTotal = uncoveredCompetitionCount
        ? (regPrice?.amount ?? 0) + Math.max(0, uncoveredCompetitionCount - 1) * (compPrice?.amount ?? 0)
        : 0;
      if (!regPrice && uncoveredCompetitionCount > 0) return null;
      return (packagePrice?.amount ?? 0) + regularEntryTotal;
    }
    if (!ticketPrice) return null;
    return ticketPrice.amount * Math.max(1, ticketQuantity);
  }, [compPrice, uncoveredCompetitionCount, packagePrice, regPrice, selectedCompetitions.length, ticketPrice, ticketQuantity, user.role]);

  const inviteUrl = useMemo(() => {
    if (!invite.data?.invitePath) return "";
    return `${window.location.origin}${invite.data.invitePath}`;
  }, [invite.data?.invitePath]);

  const rosterCategories = useMemo(() => {
    const names = new Set<string>();
    (roster.data?.participants ?? []).forEach((row) => {
      row.competitions.forEach((comp) => {
        const catName = comp.categoryDetails?.name ?? comp.category;
        if (catName) names.add(catName);
      });
    });
    return Array.from(names).sort();
  }, [roster.data?.participants]);

  const filteredRosterRows = useMemo(() => {
    const participants = roster.data?.participants ?? [];
    const visitors = roster.data?.visitors ?? [];
    const combined =
      rosterFilter === "PARTICIPANT"
        ? participants
        : rosterFilter === "VISITOR"
          ? visitors
          : [...participants, ...visitors];
    const term = rosterSearch.trim().toLowerCase();
    return combined.filter((row) => {
      if (rosterCategoryFilter !== "ALL") {
        if (row.type !== "PARTICIPANT") return false;
        if (rosterCategoryFilter === "__UNCATEGORIZED__") {
          if (!row.competitions.some((c) => !(c.categoryDetails?.name ?? c.category))) return false;
        } else if (!row.competitions.some((c) => (c.categoryDetails?.name ?? c.category) === rosterCategoryFilter)) {
          return false;
        }
      }
      if (!term) return true;
      return [
        row.name,
        row.username ?? "",
        row.email ?? "",
        row.phone ?? "",
        row.event?.name ?? "",
        row.ticketNo ?? "",
        row.type === "PARTICIPANT"
          ? row.competitions
              .map((c) => `${c.name} ${c.categoryDetails?.name ?? c.category ?? ""} ${weighInStatusLabel(c.weighInStatus)}`)
              .join(" ")
          : "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [roster.data, rosterFilter, rosterCategoryFilter, rosterSearch]);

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
    if (usernameAvailability === "checking" || usernameAvailability === "taken") return;
    setPaymentResult(null);
    simulatePayment.reset();
    setRegistrationValidationError("");
    const selectedEvent = eventsById.get(eventId);
    if (user.role === "PARTICIPANT" && selectedEvent?.registrationEnd && new Date(selectedEvent.registrationEnd).getTime() <= Date.now()) {
      setRegistrationValidationError("Participant registration is closed for this event. No account or registration was created.");
      return;
    }

    const payload = {
      name: user.name.trim(),
      username: user.username.trim() || undefined,
      age: user.age ? Number(user.age) : undefined,
      weight: user.weight ? Number(user.weight) : undefined,
      email: user.email.trim() || undefined,
      phone: user.phone.trim() || undefined,
      facebookUrl: user.facebookUrl.trim() || undefined,
      instagramUrl: user.instagramUrl.trim() || undefined,
      whatsappNumber: user.whatsappNumber.trim() || undefined,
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
          couponCode: couponCode.trim().toUpperCase() || undefined,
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
        couponCode: couponCode.trim().toUpperCase() || undefined,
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

  const handleCopyInvite = async () => {
    if (!inviteUrl) return;
    await navigator.clipboard.writeText(inviteUrl);
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2000);
  };

  const handleDownloadCsv = async () => {
    if (!organizationId) return;
    setCsvDownloading(true);
    try {
      const blob = await organizationsApi.exportRosterCsv(organizationId);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${roster.data?.organization.slug ?? "organization"}-roster.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } finally {
      setCsvDownloading(false);
    }
  };

  const handleRosterQrAction = async (
    row: (typeof filteredRosterRows)[number],
    mode: "download" | "share",
  ) => {
    const rowKey = `${row.type}-${row.id}`;
    const rec = asRecord(row);
    const visitorTicketId = row.type === "VISITOR" ? row.tickets?.[0]?.id : undefined;
    const ticketId =
      visitorTicketId ||
      (typeof rec.ticketId === "string" ? rec.ticketId : "") ||
      idOf(rec.ticket);
    const ticketLabel = row.ticketNo ?? (row.type === "VISITOR" ? row.tickets?.[0]?.ticketNo : undefined) ?? "PASS";

    setRosterQrBusyKey(rowKey);
    try {
      let qrValue = ticketLabel;
      if (ticketId) {
        try {
          const qrRes = await eventsApi.getTicketQr(ticketId);
          if (qrRes.qrToken) qrValue = qrRes.qrToken;
        } catch {
          // Fallback to ticketNo if QR token lookup fails
        }
      }
      const branding = {
        variant: (row.type === "PARTICIPANT" ? "participant" : "visitor") as "participant" | "visitor",
        brandText: "SAHAKSH LEAGUE",
        presentedBy: "PRESENTED BY LAKHAN MACHINE TOOLS",
        organizationName: row.name,
        gymCode: ticketLabel,
      };
      if (mode === "download") {
        await downloadQrPng(qrValue, `${ticketLabel}-qr.png`, branding);
      } else {
        const result = await shareQrPng(qrValue, `${ticketLabel}-qr.png`, branding);
        if (result === "copied") {
          setRosterQrSharedKey(rowKey);
          setTimeout(() => setRosterQrSharedKey((cur) => (cur === rowKey ? null : cur)), 2000);
        }
      }
    } finally {
      setRosterQrBusyKey((cur) => (cur === rowKey ? null : cur));
    }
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
  const checkoutGst = activeCheckout
    ? checkoutPriceBreakdown({
        originalSubtotal: Number(estimatedTotal ?? activeCheckout.order.subtotal ?? activeCheckout.checkout.amount),
        total: Number(activeCheckout.order.total ?? activeCheckout.checkout.amount),
        hasCoupon: Boolean(activeCheckout.order.couponCode || couponCode.trim()),
        discountAmount: activeCheckout.order.discountAmount,
      })
    : null;

  return (
    <SessionShell>
      <div className="portal-page org-portal-page">
        <header className="portal-header">
          <p className="eyebrow">Organization portal</p>
          <h1>Gym roster, invite links &amp; registrations</h1>
          <p>
            Share your organization QR/invite link so athletes and visitors can self-register, or onboard them directly
            through mock payment simulation and export full Excel/PDF rosters.
          </p>
        </header>

        <Panel title="Gym branding" eyebrow="Shown across participant cards and event pages">
          <div className="form-grid">
            <label>
              Organization
              <select value={organizationId} onChange={(event) => setOrganizationId(event.target.value)}>
                <option value="">Select organization</option>
                {organizations.data?.map((organization) => <option key={idOf(organization)} value={idOf(organization)}>{organization.name}</option>)}
              </select>
            </label>
            {selectedOrganization?.logoUrl}
            {selectedOrganization?.logoUrl && <img className="profile-avatar-sm" src={selectedOrganization.logoUrl} alt={`${selectedOrganization.name} logo`} />}
            <label>
              Upload gym logo
              <input className="file-input" type="file" accept="image/*" disabled={!organizationId || uploadOrganizationLogo.isPending} onChange={(event) => {
                const file = event.target.files?.[0];
                if (file && organizationId) uploadOrganizationLogo.mutate({ organizationId, file });
              }} />
              <small className="muted">Image files up to 10 MB.</small>
            </label>
            {uploadOrganizationLogo.error && <p className="field-error" role="alert">{(uploadOrganizationLogo.error as { message?: string }).message}</p>}
            {uploadOrganizationLogo.isSuccess && <p className="success-message" role="status">Gym logo uploaded.</p>}
          </div>
        </Panel>

        <Panel title="Public organization profile" eyebrow="Social links & location shown to everyone">
          <form className="form-grid" onSubmit={(event) => { event.preventDefault(); if (!organizationId) return; updateOrganization.mutate({ organizationId, payload: { ...organizationProfile } }); }}>
            <label>Facebook page URL<input type="url" value={organizationProfile.facebookUrl} onChange={(event) => setOrganizationProfile((current) => ({ ...current, facebookUrl: event.target.value }))} placeholder="https://facebook.com/…" /></label>
            <label>Instagram page URL<input type="url" value={organizationProfile.instagramUrl} onChange={(event) => setOrganizationProfile((current) => ({ ...current, instagramUrl: event.target.value }))} placeholder="https://instagram.com/…" /></label>
            <label>WhatsApp number<input type="tel" value={organizationProfile.whatsappNumber} onChange={(event) => setOrganizationProfile((current) => ({ ...current, whatsappNumber: event.target.value }))} placeholder="+91…" /></label>
            <label>Address<input value={organizationProfile.address} onChange={(event) => setOrganizationProfile((current) => ({ ...current, address: event.target.value }))} placeholder="Gym address" /></label>
            <label className="full-span">Google Maps link<input type="url" value={organizationProfile.googleMapsUrl} onChange={(event) => setOrganizationProfile((current) => ({ ...current, googleMapsUrl: event.target.value }))} placeholder="https://maps.google.com/…" /></label>
            {updateOrganization.error && <p className="field-error" role="alert">{errorMessage(updateOrganization.error)}</p>}
            {updateOrganization.isSuccess && <p className="success-message" role="status">Public organization profile saved.</p>}
            <Button disabled={!organizationId || updateOrganization.isPending}>{updateOrganization.isPending ? "Saving…" : "Save public profile"}</Button>
          </form>
        </Panel>

        <div className="portal-grid">
          <Panel
            title={activeCheckout ? "Mock payment simulation & fulfillment" : "Create account, order & checkout"}
            eyebrow={activeCheckout ? "Step 2 · Payment gateway (MOCK)" : "Step 1 · Direct onboarding"}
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
                  Unique username
                  <input
                    name="username"
                    value={user.username}
                    aria-invalid={usernameAvailability === "taken" || usernameSubmitError}
                    aria-describedby={usernameSubmitError ? "org-username-duplicate" : "org-username-status"}
                    onChange={(event) => {
                      setUser((current) => ({
                        ...current,
                        username: sanitizeUsername(event.target.value),
                      }));
                      setStepCache({});
                    }}
                    placeholder="e.g. rohan_99"
                    minLength={3}
                    maxLength={30}
                    required
                  />
                  {usernameSubmitError && <small id="org-username-duplicate" className="field-error" role="alert">This username is already taken. Choose another username.</small>}
                  {!usernameSubmitError && <small id="org-username-status" className={usernameAvailability === "taken" ? "field-error" : usernameAvailability === "available" ? "success-message" : "field-hint"} role={usernameAvailability === "taken" ? "alert" : "status"}>
                    {usernameAvailability === "checking" ? "Checking username…" : usernameAvailability === "available" ? "Username is available." : usernameAvailability === "taken" ? "This username is already taken." : usernameAvailability === "error" ? "Could not check username availability. You can still try to continue." : ""}
                  </small>}
                </label>
                <label>
                  Age
                  <input
                    type="number"
                    min={5}
                    max={120}
                    value={user.age}
                    onChange={(event) => setUser((current) => ({ ...current, age: event.target.value }))}
                    placeholder="24"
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
                    value={user.weight}
                    onChange={(event) => setUser((current) => ({ ...current, weight: event.target.value }))}
                    placeholder="74.5"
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
                {user.role === "PARTICIPANT" && <>
                  <label>Facebook profile URL<input type="url" value={user.facebookUrl} onChange={(event) => setUser((current) => ({ ...current, facebookUrl: event.target.value }))} placeholder="https://facebook.com/…" /></label>
                  <label>Instagram profile URL<input type="url" value={user.instagramUrl} onChange={(event) => setUser((current) => ({ ...current, instagramUrl: event.target.value }))} placeholder="https://instagram.com/…" /></label>
                  <label>WhatsApp number<input type="tel" value={user.whatsappNumber} onChange={(event) => setUser((current) => ({ ...current, whatsappNumber: event.target.value }))} placeholder="+91…" /></label>
                </>}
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
                      const evInfo = resolveAssociationEvent(association);
                      return (
                        <option key={idOf(association) || evInfo.id} value={evInfo.id}>
                          {evInfo.name}
                          {evInfo.status ? ` (${evInfo.status})` : ""}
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
                        const parsedWeight = user.weight.trim() ? Number(user.weight) : undefined;
                        const matchedCat =
                          parsedWeight !== undefined && Number.isFinite(parsedWeight)
                            ? matchCategoryForWeight(competition.categories, parsedWeight)
                            : undefined;
                        return (
                          <label className="competition-option" key={id}>
                            <input
                              type="checkbox"
                              checked={selectedCompetitions.includes(id)}
                              onChange={() => toggleCompetition(id)}
                            />
                            <span>
                              {competition.name}
                              {matchedCat ? (
                                <small style={{ display: "block", color: "var(--accent)" }}>
                                  Provisional category: {matchedCat.name} ({formatWeightRange(matchedCat)})
                                </small>
                              ) : competition.categories?.length ? (
                                <small style={{ display: "block" }}>
                                  Enter weight to preview matching category ({competition.categories.length} weight classes)
                                </small>
                              ) : null}
                            </span>
                            <small>{competition.type}</small>
                          </label>
                        );
                      })}
                      {eventId && !competitions.isLoading && !competitions.data?.length && (
                        <p className="muted">No available competitions for this event.</p>
                      )}
                    </fieldset>
                    <p className="muted" style={{ margin: "0 0 8px" }}>
                      <strong>Weigh-in notice:</strong> Final category will be labeled at the time of weigh-in by
                      organisers.
                    </p>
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
                              <b>{packagePrice ? "Order total (registration + package):" : `Order total (${selectedCompetitions.length} comp):`}</b>{" "}
                              {formatCurrency(estimatedTotal, packagePrice?.currency ?? regPrice?.currency ?? "INR")}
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

                <label>
                  Discount coupon (optional)
                  <input value={couponCode} onChange={(event) => setCouponCode(event.target.value.toUpperCase())} maxLength={40} placeholder="Enter coupon code" autoCapitalize="characters" />
                  <small className="muted">Applied to the amount before GST.</small>
                </label>

                {setupError && (
                  <p className="field-error" role="alert">
                    {errorMessage(setupError, "Unable to create order and start mock checkout.")}
                  </p>
                )}
                {registrationValidationError && (
                  <p className="field-error" role="alert">
                    {registrationValidationError}
                  </p>
                )}

                <Button
                  disabled={
                    isSubmitting ||
                    usernameAvailability === "checking" ||
                    usernameAvailability === "taken" ||
                    !organizations.data?.length ||
                    !eventId ||
                    (!user.email.trim() && !user.phone.trim()) ||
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
                  {activeCheckout.role === "PARTICIPANT" && activeCheckout.competitionEntries?.length ? (
                    <>
                      <b>Competitions &amp; provisional categories</b>
                      {activeCheckout.competitionEntries.map((entry) => {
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
                      <small className="muted">
                        Final category will be labeled at the time of weigh-in by organisers.
                      </small>
                    </>
                  ) : null}
                  {checkoutGst && (
                    <>
                      {(activeCheckout.order.couponCode || couponCode.trim()) && <span>Coupon applied: <b>{activeCheckout.order.couponCode || couponCode.trim().toUpperCase()}</b></span>}
                      <div className="checkout-receipt" aria-label="Payment receipt">
                        <div className="receipt-line"><span>Amount before discount</span><strong>{formatCurrency(checkoutGst.originalSubtotal, activeCheckout.checkout.currency)}</strong></div>
                        {(checkoutGst.discount > 0 || activeCheckout.order.couponCode || couponCode.trim()) && <div className="receipt-line receipt-discount"><span>Coupon discount</span><strong>−{formatCurrency(checkoutGst.discount, activeCheckout.checkout.currency)}</strong></div>}
                        <div className="receipt-line"><span>GST <small>18% on {formatCurrency(checkoutGst.taxableSubtotal, activeCheckout.checkout.currency)}</small></span><strong>{formatCurrency(checkoutGst.gst, activeCheckout.checkout.currency)}</strong></div>
                        <div className="receipt-line receipt-total"><span>Total to pay</span><strong>{formatCurrency(checkoutGst.total, activeCheckout.checkout.currency)}</strong></div>
                      </div>
                      <small className="muted">
                        Checkout session amount: {formatCurrency(activeCheckout.checkout.amount, activeCheckout.checkout.currency)}
                      </small>
                    </>
                  )}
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
                        ? "Payment captured! Order marked PAID, participant registration CONFIRMED, participant QR ticket issued, and commission recorded. Final category will be labeled at the time of weigh-in by organisers."
                        : "Payment captured! Order marked PAID, visitor tickets generated, and visitor commission recorded."}
                    </p>

                    {activeCheckout.role === "PARTICIPANT" && activeCheckout.competitionEntries?.length ? (
                      <div className="price-preview">
                        <b>Registered competitions &amp; provisional categories</b>
                        {activeCheckout.competitionEntries.map((entry) => {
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
                          <div key={idOf(ticket)} className="ticket-result-with-qr">
                          <article className="event-row">
                            <div>
                              <h3>
                                <TicketIcon size={14} style={{ verticalAlign: "text-bottom", marginRight: 6 }} />
                                {ticket.ticketNo ?? idOf(ticket)} ({ticket.ticketType ?? activeCheckout.role})
                              </h3>
                              <p>
                                Holder: {activeCheckout.user.name} (holder can download QR ticket from their portal)
                              </p>
                            </div>
                            <StatusBadge tone={ticket.status === "USED" ? "warning" : "success"}>
                              {ticket.status ?? "VALID"}
                            </StatusBadge>
                          </article>
                          <QrTicketPass ticket={ticket} autoReveal />
                          </div>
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

          <Panel title="Self-registration link & QR" eyebrow="Share with athletes & visitors">
            {invite.isLoading && <p className="muted">Loading invite code…</p>}
            {invite.data && (
              <div className="invite-box">
                <div className="invite-qr-card qr-variant-organization">
                  <div className="invite-qr-brand">
                    <img src={sahakshLogo} alt="" className="invite-qr-logo" aria-hidden="true" />
                    <strong>SAHAKSH <b>LEAGUE</b></strong>
                    <span>Presented by LAKHAN MACHINE TOOLS</span>
                  </div>
                  <div className="invite-qr-wrap">
                    <QrCodeImage value={inviteUrl} size={140} alt={`Registration QR for ${invite.data.name}`} />
                  </div>
                  <div className="invite-qr-org">
                    <b>{invite.data.name}</b>
                    <span>Gym Code: {invite.data.inviteCode}</span>
                  </div>
                </div>
                <div className="invite-meta">
                  <p className="eyebrow">Invite code</p>
                  <h3>{invite.data.inviteCode}</h3>
                  <p className="muted" style={{ wordBreak: "break-all" }}>{inviteUrl}</p>
                  <div className="form-actions">
                    <Button type="button" className="secondary" onClick={handleCopyInvite}>
                      <Copy size={14} aria-hidden="true" /> {copiedInvite ? "Copied!" : "Copy link"}
                    </Button>
                    <Button
                      type="button"
                      className="secondary"
                      onClick={() =>
                        downloadQrPng(inviteUrl, `${invite.data.slug}-join-qr.png`, {
                          variant: "organization",
                          brandText: "SAHAKSH LEAGUE",
                          presentedBy: "PRESENTED BY LAKHAN MACHINE TOOLS",
                          organizationName: invite.data.name,
                          gymCode: invite.data.inviteCode,
                        })
                      }
                    >
                      <Download size={14} aria-hidden="true" /> QR PNG
                    </Button>
                    <a className="button secondary" href={invite.data.invitePath} target="_blank" rel="noreferrer">
                      <ExternalLink size={14} aria-hidden="true" /> Open
                    </a>
                    <Button
                      type="button"
                      className="secondary"
                      disabled={regenerateInvite.isPending}
                      onClick={() => regenerateInvite.mutate(organizationId)}
                    >
                      <RefreshCw size={14} aria-hidden="true" /> Regenerate
                    </Button>
                  </div>
                </div>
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
                      <p>{organization.type} · Name: {organization.slug}</p>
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
        </div>

        <div style={{ marginTop: 18 }}>
        <Panel
          title="Participants & visitors roster"
          eyebrow="Detailed directory & exports"
          className="full-span"
        >
          <div className="roster-toolbar">
            <div className="row-actions">
              {(["ALL", "PARTICIPANT", "VISITOR"] as const).map((tab) => (
                <Button
                  key={tab}
                  type="button"
                  className={rosterFilter === tab ? "" : "secondary"}
                  onClick={() => setRosterFilter(tab)}
                >
                  {tab === "ALL"
                    ? `All (${(roster.data?.participants.length ?? 0) + (roster.data?.visitors.length ?? 0)})`
                    : tab === "PARTICIPANT"
                      ? `Participants (${roster.data?.participants.length ?? 0})`
                      : `Visitors (${roster.data?.visitors.length ?? 0})`}
                </Button>
              ))}
            </div>
            <label className="roster-search-box">
              <Search size={15} aria-hidden="true" />
              <input
                type="search"
                aria-label="Filter participants and visitors roster"
                placeholder="Filter by name, username, category, event, or ticket…"
                value={rosterSearch}
                onChange={(event) => setRosterSearch(event.target.value)}
              />
            </label>
            {rosterCategories.length > 0 && (
              <select
                aria-label="Filter roster by category"
                value={rosterCategoryFilter}
                onChange={(event) => setRosterCategoryFilter(event.target.value)}
                style={{ minHeight: 38, padding: "6px 10px" }}
              >
                <option value="ALL">All categories</option>
                {rosterCategories.map((catName) => (
                  <option key={catName} value={catName}>
                    {catName}
                  </option>
                ))}
                <option value="__UNCATEGORIZED__">Uncategorized</option>
              </select>
            )}
            <div className="row-actions">
              <Button
                type="button"
                className="secondary"
                disabled={!roster.data}
                onClick={() => roster.data && exportRosterToExcel(roster.data)}
              >
                <FileSpreadsheet size={15} aria-hidden="true" /> Excel (.xlsx)
              </Button>
              <Button
                type="button"
                className="secondary"
                disabled={!roster.data}
                onClick={() => roster.data && exportRosterToPdf(roster.data)}
              >
                <FileText size={15} aria-hidden="true" /> PDF (.pdf)
              </Button>
              <Button
                type="button"
                className="secondary"
                disabled={!organizationId || csvDownloading}
                onClick={handleDownloadCsv}
              >
                <Download size={15} aria-hidden="true" /> {csvDownloading ? "Exporting…" : "CSV"}
              </Button>
            </div>
          </div>

          {roster.isLoading ? (
            <p className="muted">Loading roster…</p>
          ) : (
            <div className="table-scroll">
              <table className="roster-table">
                <thead>
                  <tr>
                    <th>Role</th>
                    <th>Name</th>
                    <th>Username</th>
                    <th>Age</th>
                    <th>Weight</th>
                    <th>Contact</th>
                    <th>Event</th>
                    <th>Competitions / Pass</th>
                    <th>Status</th>
                    <th>Payment</th>
                    <th>Ticket</th>
                    <th>QR Pass</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRosterRows.length ? (
                    filteredRosterRows.map((row) => {
                      const rowKey = `${row.type}-${row.id}`;
                      const hasTicket = Boolean(
                        row.ticketNo || (row.type === "VISITOR" && row.tickets?.length),
                      );
                      const isBusy = rosterQrBusyKey === rowKey;
                      return (
                      <tr key={rowKey}>
                        <td>
                          <StatusBadge tone={row.type === "PARTICIPANT" ? "live" : "neutral"}>
                            {row.type}
                          </StatusBadge>
                        </td>
                        <td>
                          <strong>{row.name}</strong>
                        </td>
                        <td>{row.username ? `@${row.username}` : "—"}</td>
                        <td>{row.age ?? "—"}</td>
                        <td>{row.weight !== null && row.weight !== undefined ? `${row.weight} kg` : "—"}</td>
                        <td>{row.email || row.phone || "—"}</td>
                        <td>{row.event?.name ?? "—"}</td>
                        <td>
                          {row.type === "PARTICIPANT" ? (
                            row.competitions.length ? (
                              <div style={{ display: "grid", gap: 6 }}>
                                {row.competitions.map((c) => {
                                  const catName = c.categoryDetails?.name ?? c.category;
                                  const catRange = c.categoryDetails ? formatWeightRange(c.categoryDetails) : "";
                                  const validated = c.weighInStatus === "FINALIZED";
                                  return (
                                    <div key={c.id} style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
                                      <span>{c.name}</span>
                                      <StatusBadge tone={catName ? "info" : "neutral"}>
                                        {catName ? `${catName}${catRange ? ` (${catRange})` : ""}` : "Uncategorized"}
                                      </StatusBadge>
                                      <StatusBadge tone={validated ? "success" : "warning"}>
                                        {weighInStatusLabel(c.weighInStatus)}
                                      </StatusBadge>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              "—"
                            )
                          ) : (
                            "Visitor Entry Pass"
                          )}
                        </td>
                        <td>
                          {row.type === "PARTICIPANT" ? row.registrationStatus : row.membershipStatus}
                        </td>
                        <td>
                          <StatusBadge tone={row.paymentStatus === "PAID" ? "success" : "warning"}>
                            {row.paymentStatus}
                          </StatusBadge>
                        </td>
                        <td>
                          {row.ticketNo ? `${row.ticketNo} (${row.ticketStatus ?? "VALID"})` : "—"}
                        </td>
                        <td>
                          {hasTicket ? (
                            <div className="row-actions" style={{ justifyContent: "flex-start", flexWrap: "nowrap" }}>
                              <Button
                                type="button"
                                className="secondary"
                                style={{ minHeight: 32, padding: "6px 10px", fontSize: 10 }}
                                disabled={isBusy}
                                title="Download member QR pass"
                                onClick={() => void handleRosterQrAction(row, "download")}
                              >
                                <Download size={13} aria-hidden="true" /> QR
                              </Button>
                              <Button
                                type="button"
                                className="secondary"
                                style={{ minHeight: 32, padding: "6px 10px", fontSize: 10 }}
                                disabled={isBusy}
                                title="Share member QR pass"
                                onClick={() => void handleRosterQrAction(row, "share")}
                              >
                                <Share2 size={13} aria-hidden="true" />{" "}
                                {rosterQrSharedKey === rowKey ? "Copied" : "Share"}
                              </Button>
                            </div>
                          ) : (
                            <span className="muted">—</span>
                          )}
                        </td>
                      </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={12} className="muted">
                        No participants or visitors match this filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
        </div>
      </div>
    </SessionShell>
  );
}
