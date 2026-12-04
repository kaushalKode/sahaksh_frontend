export type Role =
  | "OWNER"
  | "EVENT_ADMIN"
  | "ORG_ADMIN"
  | "PARTICIPANT"
  | "VISITOR";

export interface User {
  id: string;
  _id?: string;
  name: string;
  email?: string;
  phone?: string;
}

export interface SessionRole {
  code: Role;
  scopeType: "GLOBAL" | "EVENT" | "ORGANIZATION";
  scopeId?: string;
}

export interface AuthSession {
  user: User;
  roles: SessionRole[];
  organizations: Array<{ organizationId?: string; id?: string }>;
  assignedEventIds: string[];
  participant?: { id: string; _id?: string };
  token?: string;
}

export interface Event {
  id: string;
  _id?: string;
  name: string;
  slug: string;
  status: "DRAFT" | "PUBLISHED" | "LIVE" | "COMPLETED" | "CANCELLED";
  startAt: string;
  endAt: string;
  venue?: string;
  description?: string;
  type?: string;
  registrationStart?: string;
  registrationEnd?: string;
}

export type EventInput = Pick<Event, "name" | "slug" | "startAt" | "endAt"> &
  Partial<Pick<Event, "description" | "type" | "venue" | "registrationStart" | "registrationEnd" | "status">>;

export interface Organization {
  id: string;
  _id?: string;
  name: string;
  slug: string;
  type: "GYM" | "CLUB" | "ACADEMY" | "TEAM" | "COMMUNITY" | "OTHER";
  contactEmail?: string;
  contactPhone?: string;
  status?: "ACTIVE" | "SUSPENDED";
}

export type OrganizationInput = Pick<Organization, "name" | "slug" | "type"> & {
  eventId: string;
  orgAdminUserId: string;
  contactEmail?: string;
  contactPhone?: string;
};

export interface OrganizationMember {
  id?: string;
  _id?: string;
  organizationId?: string;
  userId?: User | string;
  user?: User;
  status?: "ACTIVE" | "SUSPENDED" | "PENDING" | string;
  createdAt?: string;
}

export interface OrganizationAnalytics {
  participants: number;
  competitionEntries: number;
  commission: number;
  settledCommission: number;
}

export interface EventOrganization {
  id: string;
  _id?: string;
  eventId: Event | string;
  organizationId: Organization | string;
  organization?: Organization;
  organizationName?: string;
  status: "PENDING" | "APPROVED" | "SUSPENDED";
  commissionParticipantAmount?: number;
  commissionVisitorAmount?: number;
}

export interface EventPricing {
  id: string;
  _id?: string;
  chargeType: "EVENT_REGISTRATION" | "COMPETITION_ENTRY" | "TICKET" | "OTHER";
  amount: number;
  currency: string;
  status?: "ACTIVE" | "INACTIVE";
  competitionId?: string | Competition;
  categoryId?: string | Category;
  effectiveFrom?: string;
  effectiveTo?: string;
  createdAt?: string;
}

export type EventPricingInput = Pick<EventPricing, "chargeType" | "amount" | "currency"> & {
  competitionId?: string;
  categoryId?: string;
  effectiveFrom?: string;
  effectiveTo?: string;
};

export interface Analytics {
  organizations: number;
  registrations: number;
  competitions: number;
  paidOrders: number;
  revenue: number;
  refunds: number;
  preEventSupports: number;
  liveVotes: number;
}

export interface Competition {
  id: string;
  _id?: string;
  eventId?: string;
  name: string;
  type: string;
  slug?: string;
  rules?: string;
  status: string;
  votingEnabled?: boolean;
  preVoteOpenAt?: string;
  preVoteCloseAt?: string;
  liveVoteOpenAt?: string;
  liveVoteCloseAt?: string;
  liveVoteMin?: number;
  liveVoteMax?: number;
}

export type CompetitionInput = Pick<Competition, "name" | "slug" | "type"> &
  Partial<
    Pick<
      Competition,
      | "rules"
      | "status"
      | "votingEnabled"
      | "preVoteOpenAt"
      | "preVoteCloseAt"
      | "liveVoteOpenAt"
      | "liveVoteCloseAt"
      | "liveVoteMin"
      | "liveVoteMax"
    >
  >;

export interface Category {
  id?: string;
  _id?: string;
  competitionId: string | Competition;
  name: string;
  code: string;
  rules?: string;
  sortOrder?: number;
}

export type CategoryInput = {
  competitionId: string;
  name: string;
  code: string;
  rules?: string;
  sortOrder?: number;
};

export interface Participant {
  id?: string;
  _id?: string;
  userId?: string | User;
  displayName?: string;
  dateOfBirth?: string;
  gender?: "MALE" | "FEMALE" | "OTHER" | "UNDISCLOSED";
  emergencyContact?: string | Record<string, unknown>;
  profile?: Record<string, unknown>;
}

export type ParticipantInput = {
  userId?: string;
  displayName?: string;
  dateOfBirth?: string;
  gender?: "MALE" | "FEMALE" | "OTHER" | "UNDISCLOSED";
  emergencyContact?: string;
};

export interface EventRegistration {
  id?: string;
  _id?: string;
  eventId?: string | Event;
  participantId?: string | Participant;
  participant?: Participant;
  eventOrganizationId?: string | EventOrganization;
  status?: string;
  overrideReason?: string;
  createdAt?: string;
}

export interface RegistrationCompetition {
  id?: string;
  _id?: string;
  registrationId?: string | EventRegistration;
  eventRegistrationId?: string | EventRegistration;
  competitionId?: string | Competition;
  categoryId?: string | Category;
  entryFee?: number;
  currency?: string;
  status?: string;
}

export interface Result {
  id?: string;
  _id?: string;
  registrationCompetitionId: string | RegistrationCompetition;
  score?: number;
  rank?: number;
  points?: number;
  performance?: string;
  status: "LIVE" | "VERIFIED" | "VOID" | string;
  verifiedAt?: string;
  verifiedBy?: string | User;
}

export type ResultInput = {
  registrationCompetitionId: string;
  score?: number;
  rank?: number;
  points?: number;
  performance?: string;
  status?: "LIVE" | "VERIFIED" | "VOID";
};

export type VerifiedResultEditInput = {
  reason: string;
  score?: number;
  rank?: number;
  points?: number;
  performance?: string;
};

export interface CompetitionVotesResponse {
  supports: Array<{
    participantId?: string;
    participant?: Participant;
    count?: number;
    supportCount?: number;
  }>;
  liveAudienceScores: {
    average?: number | null;
    avg?: number | null;
    count?: number;
    total?: number;
  };
}

export interface PublicLeaderboardResponse {
  results: Result[];
  entries: RegistrationCompetition[];
  preEventSupports: unknown[];
  liveAudienceScores: unknown[];
}

export interface OrderItem {
  id?: string;
  _id?: string;
  orderId?: string;
  type?: "EVENT_REGISTRATION" | "COMPETITION_ENTRY" | "TICKET" | string;
  itemType?: "EVENT_REGISTRATION" | "COMPETITION_ENTRY" | "TICKET" | string;
  chargeType?: string;
  description?: string;
  registrationCompetitionId?: string;
  amount?: number;
  totalAmount?: number;
  unitAmount?: number;
  quantity?: number;
  currency?: string;
  status?: string;
  ticket?: Ticket | null;
}

export interface Order {
  id?: string;
  _id?: string;
  orderNo?: string;
  eventId?: string | Event;
  userId?: string | User;
  subtotal?: number;
  total?: number;
  totalAmount?: number;
  amount?: number;
  currency?: string;
  status?: "PENDING" | "PAID" | "CANCELLED" | "REFUNDED" | "PARTIALLY_REFUNDED" | string;
  metadata?: Record<string, unknown>;
  items?: OrderItem[];
  payments?: Payment[];
  createdAt?: string;
}

export interface CheckoutSession {
  provider: string;
  providerOrderId: string;
  providerPaymentId: string;
  amount: number;
  currency: string;
  checkoutUrl: string | null;
  mode: string;
}

export interface MockPaymentResult {
  payment: Payment;
  tickets?: Ticket[];
  orderStatus?: string;
  mode: string;
}

export interface Payment {
  id?: string;
  _id?: string;
  orderId: string | Order;
  provider: string;
  providerPaymentId: string;
  amount: number;
  currency?: string;
  status?: string;
  verifiedAt?: string;
  metadata?: Record<string, unknown>;
  createdAt?: string;
}

export type RecordPaymentInput = {
  orderId: string;
  provider: string;
  providerPaymentId: string;
  amount: number;
  currency?: string;
  metadata?: Record<string, unknown>;
};

export interface Commission {
  id?: string;
  _id?: string;
  eventOrganizationId: string | EventOrganization;
  orderId: string | Order;
  participantId?: string | Participant;
  grossAmount: number;
  commissionType: "PARTICIPANT" | "VISITOR" | "OTHER" | string;
  commissionUnitAmount: number;
  commissionAmount: number;
  netAmount: number;
  status?: "PENDING" | "SETTLED" | "REVERSED" | string;
  settledAt?: string;
  createdAt?: string;
}

export interface Refund {
  id?: string;
  _id?: string;
  orderId: string | Order;
  orderItemId: string | OrderItem;
  refundType: string;
  reason: string;
  amount: number;
  status?: string;
  providerRef?: string;
  createdAt?: string;
}

export type RefundInput = {
  orderId: string;
  orderItemId: string;
  refundType: string;
  reason: string;
  amount: number;
};

export interface Ticket {
  id?: string;
  _id?: string;
  ticketNo?: string;
  orderItemId?: string | OrderItem;
  eventId?: string | Event;
  event?: Event;
  userId?: string | User;
  status?: "VALID" | "USED" | "CANCELLED" | "REFUNDED" | string;
  issuedAt?: string;
  createdAt?: string;
}

export interface TicketQr {
  ticketId: string;
  ticketNo?: string;
  qrToken: string;
  status?: string;
}

export interface Checkin {
  id?: string;
  _id?: string;
  ticketId?: string | Ticket;
  eventId?: string | Event;
  checkedInBy?: string | User;
  staffId?: string | User;
  checkedInAt?: string;
  createdAt?: string;
  metadata?: Record<string, unknown>;
}

export interface MediaItem {
  id?: string;
  _id?: string;
  eventId?: string;
  type: "IMAGE" | "VIDEO" | "HIGHLIGHT";
  url: string;
  storageKey?: string;
  title?: string;
  visibility?: "PUBLIC" | "PRIVATE";
  metadata?: Record<string, unknown>;
  createdAt?: string;
}

export type MediaInput = {
  type: "IMAGE" | "VIDEO" | "HIGHLIGHT";
  url: string;
  title?: string;
  visibility?: "PUBLIC" | "PRIVATE";
  storageKey?: string;
};

export interface ApiError {
  message: string;
  details?: Record<string, unknown>;
}
