import api from "./client";
import type {
  Analytics,
  Category,
  CategoryInput,
  Coupon,
  Checkin,
  CheckoutSession,
  CommentItem,
  Commission,
  Competition,
  CompetitionInput,
  CompetitionVotesResponse,
  Event,
  EventInput,
  EventOrganization,
  EventPricing,
  EventPricingInput,
  EventRegistration,
  MediaComment,
  MediaItem,
  MockPaymentResult,
  MyEventsResponse,
  Order,
  OrderItem,
  Organization,
  OrgJoinRegisterResponse,
  Participant,
  ParticipantInput,
  ParticipantStatsResponse,
  Payment,
  PublicCompetitionViewResponse,
  PublicLeaderboardResponse,
  PublicOrganizationJoinResponse,
  PublicParticipantProfileResponse,
  RecordPaymentInput,
  Refund,
  RefundInput,
  RegistrationCompetition,
  RazorpayOrder,
  RazorpayVerificationResult,
  Result,
  ResultInput,
  Ticket,
  TicketQr,
  User,
  VerifiedResultEditInput,
  VoteItem,
} from "../../types/api";

/**
 * The API contract returns collections directly, but some deployments wrap
 * list responses in an object (for example, `{ events: [...] }`). Validate
 * that boundary before exposing the value to components.
 */
export const collectionFrom = <T>(payload: unknown, ...keys: string[]): T[] => {
  if (Array.isArray(payload)) return payload as T[];
  if (!payload || typeof payload !== "object") return [];

  const response = payload as Record<string, unknown>;
  const candidates = [...keys.map((key) => response[key]), response.data, response.items, response.results];
  return (candidates.find(Array.isArray) as T[] | undefined) ?? [];
};

export const eventsApi = {
  list: (signal?: AbortSignal) =>
    api.get<unknown>("/events", { signal }).then((r) => collectionFrom<Event>(r.data, "events")),
  create: (payload: EventInput) => api.post<Event>("/events", payload).then((r) => r.data),
  update: (eventId: string, payload: Partial<EventInput>) =>
    api.patch<Event>(`/events/${eventId}`, payload).then((r) => r.data),
  get: (eventId: string, signal?: AbortSignal) =>
    api.get<Event>(`/events/${eventId}`, { signal }).then((r) => r.data),
  assignAdmin: (eventId: string, userId: string) =>
    api.post(`/events/${eventId}/admins`, { userId }).then((r) => r.data),
  analytics: (eventId: string, signal?: AbortSignal) =>
    api.get<Analytics>(`/events/${eventId}/analytics`, { signal }).then((r) => r.data),

  // Competitions & Categories
  competitions: (eventId: string, signal?: AbortSignal) =>
    api
      .get<unknown>(`/events/${eventId}/competitions`, { signal })
      .then((r) => collectionFrom<Competition>(r.data, "competitions")),
  getCompetition: (competitionId: string, signal?: AbortSignal) =>
    api.get<Competition>(`/competitions/${competitionId}`, { signal }).then((r) => r.data),
  createCompetition: (eventId: string, payload: CompetitionInput) =>
    api.post<Competition>(`/events/${eventId}/competitions`, payload).then((r) => r.data),
  updateCompetition: (competitionId: string, payload: Partial<CompetitionInput>) =>
    api.patch<Competition>(`/competitions/${competitionId}`, payload).then((r) => r.data),
  deleteCompetition: (competitionId: string) =>
    api.delete(`/competitions/${competitionId}`).then((r) => r.data),
  categories: (eventId: string, signal?: AbortSignal) =>
    api
      .get<unknown>(`/events/${eventId}/categories`, { signal })
      .then((r) => collectionFrom<Category>(r.data, "categories")),
  createCategory: (eventId: string, payload: CategoryInput) =>
    api.post<Category>(`/events/${eventId}/categories`, payload).then((r) => r.data),
  updateCategory: (categoryId: string, payload: Partial<Omit<CategoryInput, "competitionId">>) =>
    api.patch<Category>(`/categories/${categoryId}`, payload).then((r) => r.data),
  deleteCategory: (categoryId: string) =>
    api.delete(`/categories/${categoryId}`).then((r) => r.data),

  // Pricing
  pricing: (eventId: string, signal?: AbortSignal) =>
    api
      .get<unknown>(`/events/${eventId}/pricing`, { signal })
      .then((r) => collectionFrom<EventPricing>(r.data, "pricing", "prices")),
  createPricing: (eventId: string, payload: EventPricingInput) =>
    api.post<EventPricing>(`/events/${eventId}/pricing`, payload).then((r) => r.data),

  // Event Organizations
  organizations: (eventId: string, signal?: AbortSignal) =>
    api
      .get<unknown>(`/events/${eventId}/organizations`, { signal })
      .then((r) => collectionFrom<EventOrganization>(r.data, "organizations", "eventOrganizations")),
  linkOrganization: (eventId: string, payload: { organizationId: string; status?: "PENDING" | "APPROVED" | "SUSPENDED" }) =>
    api.post<EventOrganization>(`/events/${eventId}/organizations`, payload).then((r) => r.data),
  configureOrganizationCommission: (
    eventId: string,
    eventOrganizationId: string,
    payload: { commissionParticipantAmount?: number; commissionVisitorAmount?: number; status?: "PENDING" | "APPROVED" | "SUSPENDED" },
  ) =>
    api
      .patch<EventOrganization>(`/events/${eventId}/organizations/${eventOrganizationId}/commission-config`, payload)
      .then((r) => r.data),

  // Registrations & Participants
  registrations: (eventId: string, signal?: AbortSignal) =>
    api
      .get<unknown>(`/events/${eventId}/registrations`, { signal })
      .then((r) => collectionFrom<EventRegistration>(r.data, "registrations")),
  getRegistration: (eventId: string, registrationId: string, signal?: AbortSignal) =>
    api.get<EventRegistration>(`/events/${eventId}/registrations/${registrationId}`, { signal }).then((r) => r.data),
  updateRegistration: (
    eventId: string,
    registrationId: string,
    payload: { status?: string; eventOrganizationId?: string },
  ) =>
    api
      .patch<EventRegistration>(`/events/${eventId}/registrations/${registrationId}`, payload)
      .then((r) => r.data),
  adminOverrideRegistration: (
    eventId: string,
    payload: { participantId: string; eventOrganizationId: string; overrideReason: string },
  ) =>
    api
      .post<EventRegistration>(`/events/${eventId}/registrations/admin-override`, payload)
      .then((r) => r.data),
  registrationCompetitions: (eventId: string, registrationId: string, signal?: AbortSignal) =>
    api
      .get<unknown>(`/events/${eventId}/registrations/${registrationId}/competitions`, { signal })
      .then((r) => collectionFrom<RegistrationCompetition>(r.data, "competitions", "entries")),
  addRegistrationCompetition: (
    eventId: string,
    registrationId: string,
    payload: { competitionId: string; categoryId?: string; weight?: number },
  ) =>
    api
      .post<RegistrationCompetition>(`/events/${eventId}/registrations/${registrationId}/competitions`, payload)
      .then((r) => r.data),
  weighIns: (
    eventId: string,
    params?: { weighInStatus?: "PENDING" | "FINALIZED" | string; competitionId?: string; categoryId?: string },
    signal?: AbortSignal,
  ) =>
    api
      .get<unknown>(`/events/${eventId}/weigh-ins`, { params, signal })
      .then((r) => collectionFrom<RegistrationCompetition>(r.data, "weighIns", "entries", "competitions")),
  finalizeRegistrationWeighIn: (
    eventId: string,
    registrationId: string,
    payload: {
      weighInWeight: number;
      categoryOverrides?: Record<string, string>;
      overrideCategory?: boolean;
      notes?: string;
    },
  ) =>
    api
      .post<{ registrationId: string; weighInWeight: number; weighInStatus: string; entries: RegistrationCompetition[] }>(
        `/events/${eventId}/registrations/${registrationId}/weigh-in`,
        payload,
      )
      .then((r) => r.data),
  finalizeEntryWeighIn: (
    eventId: string,
    registrationId: string,
    registrationCompetitionId: string,
    payload: {
      weighInWeight: number;
      categoryId?: string;
      overrideCategory?: boolean;
      notes?: string;
    },
  ) =>
    api
      .post<RegistrationCompetition>(
        `/events/${eventId}/registrations/${registrationId}/competitions/${registrationCompetitionId}/weigh-in`,
        payload,
      )
      .then((r) => r.data),
  removeRegistrationCompetition: (
    eventId: string,
    registrationId: string,
    registrationCompetitionId: string,
  ) =>
    api
      .delete(`/events/${eventId}/registrations/${registrationId}/competitions/${registrationCompetitionId}`)
      .then((r) => r.data),

  createParticipant: (payload: ParticipantInput) =>
    api.post<Participant>("/participants", payload).then((r) => r.data),
  getParticipant: (participantId: string, signal?: AbortSignal) =>
    api.get<Participant>(`/participants/${participantId}`, { signal }).then((r) => r.data),
  updateParticipant: (participantId: string, payload: ParticipantInput) =>
    api.patch<Participant>(`/participants/${participantId}`, payload).then((r) => r.data),
  participantEvents: (participantId: string, signal?: AbortSignal) =>
    api
      .get<unknown>(`/participants/${participantId}/events`, { signal })
      .then((r) => collectionFrom<EventRegistration>(r.data, "events", "registrations")),
  participantCompetitions: (participantId: string, signal?: AbortSignal) =>
    api
      .get<unknown>(`/participants/${participantId}/competitions`, { signal })
      .then((r) => collectionFrom<RegistrationCompetition>(r.data, "competitions")),
  participantResults: (participantId: string, signal?: AbortSignal) =>
    api
      .get<unknown>(`/participants/${participantId}/results`, { signal })
      .then((r) => collectionFrom<Result>(r.data, "results")),
  participantStats: (participantId: string, signal?: AbortSignal) =>
    api.get<ParticipantStatsResponse>(`/participants/${participantId}/stats`, { signal }).then((r) => r.data),
  myEvents: (signal?: AbortSignal) =>
    api.get<MyEventsResponse>("/users/me/events", { signal }).then((r) => r.data),

  // Competition Scoring, Results, Leaderboard, Votes & Comments
  competitionRegistrations: (
    competitionId: string,
    signalOrParams?: AbortSignal | { categoryId?: string; weighInStatus?: string },
    signal?: AbortSignal,
  ) => {
    const isSignal = signalOrParams instanceof AbortSignal;
    const params = isSignal ? undefined : signalOrParams;
    const resolvedSignal = isSignal ? signalOrParams : signal;
    return api
      .get<unknown>(`/competitions/${competitionId}/registrations`, { params, signal: resolvedSignal })
      .then((r) => collectionFrom<RegistrationCompetition>(r.data, "registrations", "entries"));
  },
  competitionResults: (competitionId: string, signal?: AbortSignal) =>
    api
      .get<unknown>(`/competitions/${competitionId}/results`, { signal })
      .then((r) => collectionFrom<Result>(r.data, "results")),
  competitionLeaderboard: (competitionId: string, signal?: AbortSignal) =>
    api
      .get<unknown>(`/competitions/${competitionId}/leaderboard`, { signal })
      .then((r) => collectionFrom<Result>(r.data, "leaderboard", "results")),
  competitionVotes: (competitionId: string, signal?: AbortSignal) =>
    api.get<CompetitionVotesResponse>(`/competitions/${competitionId}/votes`, { signal }).then((r) => r.data),
  supportVote: (eventId: string, competitionId: string, participantId: string) =>
    api
      .post<VoteItem>(`/events/${eventId}/competitions/${competitionId}/support`, { participantId })
      .then((r) => r.data),
  liveVote: (eventId: string, competitionId: string, participantId: string, voteValue: number) =>
    api
      .post<VoteItem>(`/events/${eventId}/competitions/${competitionId}/live-vote`, { participantId, voteValue })
      .then((r) => r.data),
  competitionComments: (eventId: string, competitionId: string, participantId?: string, signal?: AbortSignal) =>
    api
      .get<CommentItem[]>(`/events/${eventId}/competitions/${competitionId}/comments`, {
        params: participantId ? { participantId } : undefined,
        signal,
      })
      .then((r) => r.data),
  postComment: (eventId: string, competitionId: string, payload: { participantId: string; body: string }) =>
    api
      .post<CommentItem>(`/events/${eventId}/competitions/${competitionId}/comments`, payload)
      .then((r) => r.data),
  myVotes: (signal?: AbortSignal) =>
    api.get<VoteItem[]>("/votes/me", { signal }).then((r) => r.data),
  myComments: (signal?: AbortSignal) =>
    api.get<CommentItem[]>("/comments/me", { signal }).then((r) => r.data),
  createResult: (payload: ResultInput) =>
    api.post<Result>("/results", payload).then((r) => r.data),
  verifyResult: (resultId: string) =>
    api.post<Result>(`/results/${resultId}/verify`, {}).then((r) => r.data),
  verifiedEditResult: (resultId: string, payload: VerifiedResultEditInput) =>
    api.patch<Result>(`/results/${resultId}/verified-edit`, payload).then((r) => r.data),

  // Public Discovery & Organization Self-Registration
  publicEvents: (signal?: AbortSignal) =>
    api.get<unknown>("/public/events", { signal }).then((r) => collectionFrom<Event>(r.data, "events")),
  publicEvent: (slug: string, signal?: AbortSignal) =>
    api.get<Event>(`/public/events/${slug}`, { signal }).then((r) => r.data),
  publicLeaderboard: (
    slug: string,
    signalOrParams?: AbortSignal | { categoryId?: string; competitionId?: string },
    signal?: AbortSignal,
  ) => {
    const isSignal = signalOrParams instanceof AbortSignal;
    const params = isSignal ? undefined : signalOrParams;
    const resolvedSignal = isSignal ? signalOrParams : signal;
    return api
      .get<PublicLeaderboardResponse>(`/public/events/${slug}/leaderboard`, { params, signal: resolvedSignal })
      .then((r) => r.data);
  },
  publicCompetition: (
    slug: string,
    competitionId: string,
    signalOrCategory?: AbortSignal | string,
    signal?: AbortSignal,
  ) => {
    const isSignal = signalOrCategory instanceof AbortSignal;
    const categoryId = isSignal ? undefined : signalOrCategory;
    const resolvedSignal = isSignal ? signalOrCategory : signal;
    return api
      .get<PublicCompetitionViewResponse>(`/public/events/${slug}/competitions/${competitionId}`, {
        params: categoryId ? { categoryId } : undefined,
        signal: resolvedSignal,
      })
      .then((r) => r.data);
  },
  publicParticipant: (participantId: string, signal?: AbortSignal) =>
    api.get<PublicParticipantProfileResponse>(`/public/participants/${participantId}`, { signal }).then((r) => r.data),
  publicOrganization: (codeOrSlug: string, signal?: AbortSignal) =>
    api
      .get<PublicOrganizationJoinResponse>(`/public/organizations/${encodeURIComponent(codeOrSlug)}`, { signal })
      .then((r) => r.data),
  publicOrganizationRegister: (
    codeOrSlug: string,
    payload: {
      role: "PARTICIPANT" | "VISITOR";
      name: string;
      username: string;
      email?: string;
      emailVerificationId?: string;
      phone?: string;
      password: string;
      age: number;
      weight: number;
      avatarUrl?: string;
      bio?: string;
      eventId: string;
      competitionIds?: string[];
      quantity?: number;
    },
  ) =>
    api
      .post<OrgJoinRegisterResponse>(`/public/organizations/${encodeURIComponent(codeOrSlug)}/register`, payload)
      .then((r) => r.data),
  publicRegistration: (payload: {
    role: "PARTICIPANT" | "VISITOR";
    name: string;
    username: string;
    email?: string;
    emailVerificationId?: string;
    phone?: string;
    password: string;
    age: number;
    weight: number;
    bio?: string;
    eventId: string;
    registrationSource: "SELF" | "GYM" | "USER_REFERRAL";
    gymCode?: string;
    referralCode?: string;
    fitnessIndustryRelated?: boolean;
    fitnessIndustryRole?: "GYM_OWNER" | "TRAINER" | "COACH" | "OTHER";
    competitionIds?: string[];
    quantity?: number;
    couponCode?: string;
  }) => api.post<OrgJoinRegisterResponse>("/public/registrations", payload).then((r) => r.data),
  validatePublicCoupon: (payload: {
    couponCode: string;
    registrationSource: "SELF" | "GYM" | "USER_REFERRAL";
    gymCode?: string;
    currency?: string;
    subtotal?: number;
  }) => api.post<{ valid: true; couponCode: string }>("/public/coupons/validate", payload).then((r) => r.data),

  coupons: (signal?: AbortSignal) => api.get<unknown>("/coupons", { signal }).then((r) => collectionFrom<Coupon>(r.data, "coupons")),
  createCoupon: (payload: Pick<Coupon, "code" | "type" | "value" | "startsAt" | "endsAt"> & { organizationId?: string }) =>
    api.post<Coupon>("/coupons", payload).then((r) => r.data),
  updateCoupon: (couponId: string, payload: Partial<Pick<Coupon, "code" | "type" | "value" | "startsAt" | "endsAt">>) =>
    api.patch<Coupon>(`/coupons/${couponId}`, payload).then((r) => r.data),
  setCouponActive: (couponId: string, isActive: boolean) =>
    api.patch<Coupon>(`/coupons/${couponId}`, { isActive }).then((r) => r.data),

  // Commerce: Orders, Payments, Commissions, Refunds
  orders: (eventId: string, signal?: AbortSignal) =>
    api
      .get<unknown>(`/events/${eventId}/orders`, { signal })
      .then((r) => collectionFrom<Order>(r.data, "orders")),
  myOrders: (signal?: AbortSignal) =>
    api
      .get<unknown>("/orders/me", { signal })
      .then((r) => collectionFrom<Order>(r.data, "orders")),
  getOrder: (orderId: string, signal?: AbortSignal) =>
    api.get<Order>(`/orders/${orderId}`, { signal }).then((r) => r.data),
  createOrder: (payload: { eventId: string; registrationCompetitionIds: string[]; currency?: string; couponCode?: string }) =>
    api.post<{ order: Order; items: OrderItem[] }>("/orders", payload).then((r) => r.data),
  createTicketOrder: (payload: {
    eventId: string;
    quantity?: number;
    eventOrganizationId?: string;
    visitorUserId?: string;
    couponCode?: string;
  }) => api.post<{ order: Order; items: OrderItem[] }>("/orders/tickets", payload).then((r) => r.data),
  payments: (eventId: string, signal?: AbortSignal) =>
    api
      .get<unknown>(`/events/${eventId}/payments`, { signal })
      .then((r) => collectionFrom<Payment>(r.data, "payments")),
  createPaymentCheckout: (orderId: string) =>
    api
      .post<{ payment: Payment; checkout: CheckoutSession }>("/payments/checkout", { orderId })
      .then((r) => r.data),
  createRazorpayOrder: (orderId: string, authToken?: string) =>
    api.post<RazorpayOrder>("/payments/razorpay/create-order", { orderId }, authToken ? { headers: { Authorization: `Bearer ${authToken}` } } : undefined).then((r) => r.data),
  verifyRazorpayPayment: (payload: {
    orderId: string;
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
    authToken?: string;
  }) => {
    const { authToken, ...verification } = payload;
    return api.post<RazorpayVerificationResult>("/payments/razorpay/verify-payment", verification, authToken ? { headers: { Authorization: `Bearer ${authToken}` } } : undefined).then((r) => r.data);
  },
  simulateMockPayment: (payload: {
    orderId?: string;
    providerPaymentId?: string;
    outcome?: "CAPTURED" | "FAILED";
    failureReason?: string;
  }) => api.post<MockPaymentResult>("/payments/mock/simulate", payload).then((r) => r.data),
  recordPayment: (payload: RecordPaymentInput) =>
    api.post<Payment>("/payments/record", payload).then((r) => r.data),
  mockPayment: (
    orderId: string,
    options?: { outcome?: "CAPTURED" | "FAILED"; providerPaymentId?: string; failureReason?: string },
  ) =>
    api.post<MockPaymentResult>("/payments/mock", { orderId, ...options }).then((r) => r.data),
  refunds: (eventId: string, signal?: AbortSignal) =>
    api
      .get<unknown>(`/events/${eventId}/refunds`, { signal })
      .then((r) => collectionFrom<Refund>(r.data, "refunds")),
  createRefund: (payload: RefundInput) =>
    api.post<Refund>("/refunds", payload).then((r) => r.data),
  processRefund: (refundId: string, providerRef?: string) =>
    api.post<Refund>(`/refunds/${refundId}/process`, providerRef ? { providerRef } : {}).then((r) => r.data),
  commissions: (eventId: string, signal?: AbortSignal) =>
    api
      .get<unknown>(`/events/${eventId}/commissions`, { signal })
      .then((r) => collectionFrom<Commission>(r.data, "commissions")),

  // Tickets & Check-ins
  tickets: (eventId: string, signal?: AbortSignal) =>
    api
      .get<unknown>(`/events/${eventId}/tickets`, { signal })
      .then((r) => collectionFrom<Ticket>(r.data, "tickets")),
  myTickets: (signal?: AbortSignal) =>
    api
      .get<unknown>("/tickets/me", { signal })
      .then((r) => collectionFrom<Ticket>(r.data, "tickets")),
  issueTicket: (orderItemId: string) =>
    api.post<Ticket>("/tickets", { orderItemId }).then((r) => r.data),
  getTicket: (ticketId: string, signal?: AbortSignal) =>
    api.get<Ticket>(`/tickets/${ticketId}`, { signal }).then((r) => r.data),
  getTicketQr: (ticketId: string, signal?: AbortSignal) =>
    api.get<TicketQr>(`/tickets/${ticketId}/qr`, { signal }).then((r) => r.data),
  checkinTicket: (ticketId: string, metadata?: Record<string, unknown>) =>
    api.post<Checkin>(`/tickets/${ticketId}/checkin`, metadata ? { metadata } : {}).then((r) => r.data),
  checkins: (eventId: string, signal?: AbortSignal) =>
    api
      .get<unknown>(`/events/${eventId}/checkins`, { signal })
      .then((r) => collectionFrom<Checkin>(r.data, "checkins")),
  createCheckin: (eventId: string, ticketId: string, metadata?: Record<string, unknown>) =>
    api
      .post<Checkin>(`/events/${eventId}/checkins`, metadata ? { ticketId, metadata } : { ticketId })
      .then((r) => r.data),
  scanCheckin: (eventId: string, qrToken: string, metadata?: Record<string, unknown>) =>
    api
      .post<Checkin>(`/events/${eventId}/checkins/scan`, metadata ? { qrToken, metadata } : { qrToken })
      .then((r) => r.data),

  // Media
  media: (eventId: string, signal?: AbortSignal) =>
    api
      .get<unknown>(`/events/${eventId}/media`, { signal })
      .then((r) => collectionFrom<MediaItem>(r.data, "media")),
  manageMedia: (eventId: string, signal?: AbortSignal) =>
    api
      .get<unknown>(`/events/${eventId}/media/manage`, { signal })
      .then((r) => collectionFrom<MediaItem>(r.data, "media")),
  uploadEventMedia: (eventId: string, file: File, fields?: { title?: string; caption?: string; tags?: string[]; visibility?: "PUBLIC" | "PRIVATE" }) => {
    const body = new FormData();
    body.append("file", file);
    if (fields?.title) body.append("title", fields.title);
    if (fields?.caption) body.append("caption", fields.caption);
    if (fields?.tags?.length) body.append("tags", fields.tags.join(","));
    if (fields?.visibility) body.append("visibility", fields.visibility);
    return api.post<{ media?: MediaItem } | MediaItem>(`/events/${eventId}/media/upload`, body).then((r) => {
      const data = r.data;
      return ("media" in data ? data.media : data) as MediaItem;
    });
  },
  uploadAvatar: (file: File) => {
    const body = new FormData();
    body.append("file", file);
    return api.post<{ status: string; avatarUrl: string }>("/users/me/avatar", body).then((r) => r.data);
  },
  uploadOrganizationLogo: (organizationId: string, file: File) => {
    const body = new FormData();
    body.append("file", file);
    return api.post<{ organization?: Organization } | Organization>(`/organizations/${organizationId}/logo`, body).then((r) => ("organization" in r.data ? r.data.organization : r.data) as Organization);
  },
  myMedia: (signal?: AbortSignal) => api.get<unknown>("/users/me/media", { signal }).then((r) => collectionFrom<MediaItem>(r.data, "media")),
  setMediaLike: (mediaId: string, liked: boolean) =>
    (liked ? api.delete<{ liked?: boolean; likeCount?: number }>(`/media/${mediaId}/like`) : api.post<{ liked?: boolean; likeCount?: number }>(`/media/${mediaId}/like`)).then((r) => r.data),
  mediaComments: (mediaId: string, signal?: AbortSignal) => api.get<MediaComment[]>(`/media/${mediaId}/comments`, { signal }).then((r) => r.data),
  createMediaComment: (mediaId: string, body: string) => api.post<MediaComment>(`/media/${mediaId}/comments`, { body }).then((r) => r.data),
  moderateMedia: (mediaId: string, status: "PENDING" | "APPROVED" | "REJECTED", note?: string) =>
    api.patch<MediaItem>(`/media/${mediaId}/moderation`, { status, note }).then((r) => r.data),
};
