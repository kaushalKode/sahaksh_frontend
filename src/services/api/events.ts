import api from "./client";
import type {
  Analytics,
  Category,
  CategoryInput,
  Checkin,
  CheckoutSession,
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
  MediaInput,
  MediaItem,
  MockPaymentResult,
  Order,
  OrderItem,
  Participant,
  ParticipantInput,
  Payment,
  PublicLeaderboardResponse,
  RecordPaymentInput,
  Refund,
  RefundInput,
  RegistrationCompetition,
  Result,
  ResultInput,
  Ticket,
  TicketQr,
  VerifiedResultEditInput,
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
    payload: { competitionId: string; categoryId?: string },
  ) =>
    api
      .post<RegistrationCompetition>(`/events/${eventId}/registrations/${registrationId}/competitions`, payload)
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

  // Competition Scoring, Results, Leaderboard & Votes
  competitionRegistrations: (competitionId: string, signal?: AbortSignal) =>
    api
      .get<unknown>(`/competitions/${competitionId}/registrations`, { signal })
      .then((r) => collectionFrom<RegistrationCompetition>(r.data, "registrations", "entries")),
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
  createResult: (payload: ResultInput) =>
    api.post<Result>("/results", payload).then((r) => r.data),
  verifyResult: (resultId: string) =>
    api.post<Result>(`/results/${resultId}/verify`, {}).then((r) => r.data),
  verifiedEditResult: (resultId: string, payload: VerifiedResultEditInput) =>
    api.patch<Result>(`/results/${resultId}/verified-edit`, payload).then((r) => r.data),
  publicLeaderboard: (slug: string, signal?: AbortSignal) =>
    api.get<PublicLeaderboardResponse>(`/public/events/${slug}/leaderboard`, { signal }).then((r) => r.data),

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
  createOrder: (payload: { eventId: string; registrationCompetitionIds: string[]; currency?: string }) =>
    api.post<{ order: Order; items: OrderItem[] }>("/orders", payload).then((r) => r.data),
  createTicketOrder: (payload: {
    eventId: string;
    quantity?: number;
    eventOrganizationId?: string;
    visitorUserId?: string;
  }) => api.post<{ order: Order; items: OrderItem[] }>("/orders/tickets", payload).then((r) => r.data),
  payments: (eventId: string, signal?: AbortSignal) =>
    api
      .get<unknown>(`/events/${eventId}/payments`, { signal })
      .then((r) => collectionFrom<Payment>(r.data, "payments")),
  createPaymentCheckout: (orderId: string) =>
    api
      .post<{ payment: Payment; checkout: CheckoutSession }>("/payments/checkout", { orderId })
      .then((r) => r.data),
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
  createMedia: (eventId: string, payload: MediaInput) =>
    api.post<MediaItem>(`/events/${eventId}/media`, payload).then((r) => r.data),
  updateMedia: (mediaId: string, payload: Partial<MediaInput>) =>
    api.patch<MediaItem>(`/media/${mediaId}`, payload).then((r) => r.data),
  deleteMedia: (mediaId: string) =>
    api.delete(`/media/${mediaId}`).then((r) => r.data),
};
