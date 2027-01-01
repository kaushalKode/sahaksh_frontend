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
  username?: string | null;
  email?: string;
  phone?: string;
  age?: number | null;
  weight?: number | null;
  avatarUrl?: string | null;
  bio?: string | null;
  facebookUrl?: string | null;
  instagramUrl?: string | null;
  whatsappNumber?: string | null;
  status?: string;
  referralCode?: string | null;
}

export interface UserReferral {
  id: string;
  name: string;
  username?: string | null;
  roles: Role[];
  registrationSource?: "SELF" | "GYM" | "USER_REFERRAL" | string;
  fitnessIndustryRole?: string | null;
  createdAt: string;
}

export interface UserReferralsResponse {
  referrals: UserReferral[];
  pagination: { limit: number; offset: number; total: number };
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

export interface EventVenue {
  name?: string | null;
  address?: string | null;
  city?: string | null;
}

export interface Event {
  id: string;
  _id?: string;
  name: string;
  slug: string;
  status: "DRAFT" | "PUBLISHED" | "LIVE" | "COMPLETED" | "CANCELLED";
  startAt: string;
  endAt: string;
  venue?: string | EventVenue | null;
  venueName?: string | null;
  venueAddress?: string | null;
  venueCity?: string | null;
  description?: string;
  type?: string;
  registrationStart?: string;
  registrationEnd?: string;
  competitions?: Competition[];
  pricings?: EventPricing[];
  organizations?: Array<{
    eventOrganizationId: string;
    id: string;
    name: string;
    slug: string;
    type: string;
    inviteCode?: string | null;
    logoUrl?: string | null;
    organization?: { logoUrl?: string | null } | null;
  }>;
  _count?: { registrations: number; competitions: number };
}

export type EventInput = Pick<Event, "name" | "slug" | "startAt" | "endAt"> &
  Partial<Pick<Event, "description" | "type" | "registrationStart" | "registrationEnd" | "status">> & {
    venue?: string | EventVenue;
  };

export interface Organization {
  id: string;
  _id?: string;
  name: string;
  slug: string;
  inviteCode?: string | null;
  type: "GYM" | "CLUB" | "ACADEMY" | "TEAM" | "COMMUNITY" | "OTHER";
  logoUrl?: string | null;
  contactEmail?: string;
  contactPhone?: string;
  facebookUrl?: string | null;
  instagramUrl?: string | null;
  whatsappNumber?: string | null;
  googleMapsUrl?: string | null;
  address?: string | null;
  status?: "ACTIVE" | "SUSPENDED";
  ownerName?: string | null;
  owner?: User | null;
  participantCount?: number;
  visitorCount?: number;
  _count?: { participants?: number; visitors?: number; members?: number };
}

export interface OrganizationDirectorySummary {
  organizationId: string;
  name: string;
  owner?: User | null;
  participantCount: number;
  visitorCount: number;
  status?: "ACTIVE" | "SUSPENDED";
}

export type OrganizationInput = Pick<Organization, "name" | "slug" | "type"> & {
  eventId: string;
  orgAdminUserId: string;
  contactEmail?: string;
  contactPhone?: string;
  facebookUrl?: string;
  instagramUrl?: string;
  whatsappNumber?: string;
  googleMapsUrl?: string;
  address?: string;
};

export interface OrganizationMember {
  id?: string;
  _id?: string;
  organizationId?: string;
  userId?: User | string;
  user?: User;
  role?: string;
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
  chargeType: "EVENT_REGISTRATION" | "COMPETITION_ENTRY" | "COMPETITION_PACKAGE" | "TICKET" | "OTHER";
  amount: number;
  currency: string;
  status?: "ACTIVE" | "INACTIVE";
  competitionId?: string | Competition;
  categoryId?: string | Category;
  competitionIds?: string[];
  effectiveFrom?: string;
  effectiveTo?: string;
  createdAt?: string;
}

export type EventPricingInput = Pick<EventPricing, "chargeType" | "amount" | "currency"> & {
  competitionId?: string;
  categoryId?: string;
  competitionIds?: string[];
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
  categories?: Category[];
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
  minWeight?: number | null;
  maxWeight?: number | null;
  rules?: string;
  sortOrder?: number;
}

export type CategoryInput = {
  competitionId: string;
  name: string;
  code: string;
  minWeight?: number | null;
  maxWeight?: number | null;
  rules?: string;
  sortOrder?: number;
};

export interface Participant {
  id?: string;
  _id?: string;
  userId?: string | User;
  user?: User;
  displayName?: string;
  dateOfBirth?: string;
  gender?: "MALE" | "FEMALE" | "OTHER" | "UNDISCLOSED";
  weight?: number | null;
  emergencyContact?: string | Record<string, unknown>;
  profile?: Record<string, unknown>;
}

export type ParticipantInput = {
  userId?: string;
  displayName?: string;
  dateOfBirth?: string;
  gender?: "MALE" | "FEMALE" | "OTHER" | "UNDISCLOSED";
  weight?: number;
  emergencyContact?: string;
};

export interface EventRegistration {
  id?: string;
  _id?: string;
  registrationNo?: string;
  eventId?: string | Event;
  event?: Event;
  participantId?: string | Participant;
  participant?: Participant;
  eventOrganizationId?: string | EventOrganization | null;
  eventOrganization?: EventOrganization | null;
  competitions?: RegistrationCompetition[];
  ticket?: Ticket | null;
  status?: string;
  overrideReason?: string;
  registeredAt?: string;
  createdAt?: string;
}

export interface RegistrationCompetition {
  id?: string;
  _id?: string;
  registrationId?: string | EventRegistration;
  eventRegistrationId?: string | EventRegistration;
  eventRegistration?: EventRegistration;
  competitionId?: string | Competition;
  competition?: Competition;
  categoryId?: string | Category;
  category?: Category | null;
  registeredWeight?: number | null;
  weighInWeight?: number | null;
  weighInStatus?: "PENDING" | "FINALIZED" | string;
  weighedInAt?: string | null;
  weighedInBy?: string | User | null;
  notes?: string | null;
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
    _id: string;
    supports: number;
    participantId?: string;
    participant?: Participant;
    count?: number;
    supportCount?: number;
  }>;
  liveAudienceScores: Array<{ _id: string; average: number | null; total: number; votes: number }>;
  competitionLiveAudienceScore: { average: number | null; total: number; count: number };
}

export interface PublicLeaderboardResponse {
  participantLeaderboard?: Array<Record<string, unknown>>;
  gymLeaderboard?: Array<{
    groupType?: "GYM" | "USER_REFERRAL" | string;
    organizationId?: string;
    referrerUserId?: string;
    name: string;
    slug?: string;
    logoUrl?: string | null;
    score?: number;
    points?: number;
    votes?: number;
    participants: number;
    gold?: number;
    silver?: number;
    bronze?: number;
  }>;
  results?: Result[];
  entries?: RegistrationCompetition[];
  categoryLeaderboards?: Array<{
    competition?: Competition;
    category?: Category | null;
    results?: Result[];
    categories?: Array<{
      category: Category | null;
      entries: RegistrationCompetition[];
      results: Result[];
    }>;
    uncategorizedEntries?: RegistrationCompetition[];
  }>;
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
  discountAmount?: number;
  couponCode?: string | null;
  coupon?: { code?: string; type?: "PERCENT" | "FLAT"; value?: number } | null;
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

export interface Coupon {
  id?: string;
  _id?: string;
  code: string;
  type: "PERCENT" | "FLAT";
  value: number;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  organizationId?: string | null;
  organization?: Organization | null;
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

export interface RazorpayOrder {
  order_id: string;
  amount: number;
  currency: string;
  key_id: string;
}

export interface RazorpayVerificationResult {
  verified: boolean;
  payment: Payment;
  tickets?: Ticket[];
  token?: string;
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

export interface TicketCompetitionInfo {
  id: string;
  name?: string;
  type?: string;
  status?: string;
  registeredWeight?: number | null;
  weighInWeight?: number | null;
  weighInStatus?: "PENDING" | "FINALIZED" | string;
  category?: { id: string; name: string; code: string; minWeight?: number | null; maxWeight?: number | null } | null;
}

export interface TicketHolderInfo {
  id: string;
  name: string;
  username?: string | null;
  age?: number | null;
  weight?: number | null;
  avatarUrl?: string | null;
}

export interface Ticket {
  id?: string;
  _id?: string;
  ticketNo?: string;
  ticketType?: "VISITOR" | "PARTICIPANT" | string;
  orderItemId?: string | OrderItem;
  eventRegistrationId?: string | null;
  eventId?: string | Event;
  event?: Event;
  userId?: string | User;
  holder?: TicketHolderInfo;
  organization?: { id: string; name: string; slug: string };
  registrationNo?: string;
  competitions?: TicketCompetitionInfo[];
  status?: "VALID" | "USED" | "CANCELLED" | "REFUNDED" | string;
  issuedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface TicketQr {
  ticketId: string;
  ticketNo?: string;
  ticketType?: "VISITOR" | "PARTICIPANT" | string;
  qrToken: string;
  status?: string;
  holder?: TicketHolderInfo;
  event?: Event;
  organization?: { id: string; name: string; slug: string };
  registrationNo?: string;
  competitions?: TicketCompetitionInfo[];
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
  moderationStatus?: "PENDING" | "APPROVED" | "REJECTED";
  moderatedAt?: string | null;
  moderationNote?: string | null;
  metadata?: Record<string, unknown>;
  createdAt?: string;
  uploaderUserId?: string;
  uploader?: { id?: string; name?: string; username?: string | null; avatarUrl?: string | null };
  caption?: string;
  tags?: string[];
  likeCount?: number;
  commentCount?: number;
  likedByMe?: boolean;
}

export type MediaInput = {
  type: "IMAGE" | "VIDEO" | "HIGHLIGHT";
  url: string;
  title?: string;
  visibility?: "PUBLIC" | "PRIVATE";
  storageKey?: string;
};

export interface MediaComment {
  id: string;
  mediaId: string;
  body: string;
  createdAt: string;
  author?: {
    id: string;
    name: string;
    username?: string | null;
    avatarUrl?: string | null;
    organizationMembers?: Array<{ organization?: { id?: string; name?: string | null; slug?: string } | null }>;
  };
}

export interface OrganizationInvite {
  organizationId: string;
  name: string;
  slug: string;
  inviteCode: string;
  invitePath: string;
}

export interface RosterParticipantRow {
  id: string;
  type: "PARTICIPANT";
  registrationNo: string;
  registrationStatus: string;
  registeredAt: string;
  userId: string;
  participantId: string;
  name: string;
  username?: string | null;
  age?: number | null;
  weight?: number | null;
  email?: string | null;
  phone?: string | null;
  event?: { id: string; name: string; slug: string; startAt?: string } | null;
  competitions: Array<{
    id: string;
    competitionId: string;
    name: string;
    type: string;
    category?: string | null;
    categoryId?: string | null;
    categoryDetails?: Category | null;
    registeredWeight?: number | null;
    weighInWeight?: number | null;
    weighInStatus?: "PENDING" | "FINALIZED" | string;
    status: string;
    entryFee: number;
    currency: string;
  }>;
  paymentStatus: string;
  orderNo?: string | null;
  ticketNo?: string | null;
  ticketStatus?: string | null;
}

export interface RosterVisitorRow {
  id: string;
  type: "VISITOR";
  membershipStatus: string;
  joinedAt: string;
  userId: string;
  name: string;
  username?: string | null;
  age?: number | null;
  weight?: number | null;
  email?: string | null;
  phone?: string | null;
  event?: { id: string; name: string; slug: string; startAt?: string } | null;
  paymentStatus: string;
  orderNo?: string | null;
  tickets: Array<{ id: string; ticketNo: string; status: string }>;
  ticketNo?: string | null;
  ticketStatus?: string | null;
}

export interface OrganizationRosterResponse {
  organization: { id: string; name: string; slug: string };
  participants: RosterParticipantRow[];
  visitors: RosterVisitorRow[];
}

export interface PublicOrganizationJoinResponse {
  organization: {
    id: string;
    name: string;
    slug: string;
    type: string;
    inviteCode?: string | null;
    logoUrl?: string | null;
    contactEmail?: string | null;
    contactPhone?: string | null;
    facebookUrl?: string | null;
    instagramUrl?: string | null;
    whatsappNumber?: string | null;
    googleMapsUrl?: string | null;
    address?: string | null;
    admin?: { name?: string | null; email?: string | null; phone?: string | null } | null;
  };
  events: Array<{
    eventOrganizationId: string;
    event: Event;
  }>;
}

export interface OrgJoinRegisterResponse {
  user: User;
  /** Short-lived checkout token. This is not an authenticated account token. */
  registrationToken: string;
  token?: string;
  membership: OrganizationMember | null;
  participant: Participant | null;
  organization: { id: string; name: string; slug: string; inviteCode?: string | null } | null;
  eventOrganization: EventOrganization | null;
  registration: EventRegistration | null;
  competitionEntries: RegistrationCompetition[];
  order: Order;
  items: OrderItem[];
}

export interface CommentItem {
  id: string;
  authorUserId: string;
  eventId: string;
  competitionId?: string | null;
  participantId: string;
  body: string;
  createdAt: string;
  author?: {
    id: string;
    name: string;
    username?: string | null;
    avatarUrl?: string | null;
    organizationMembers?: Array<{ organization?: { id?: string; name?: string | null; slug?: string } | null }>;
  };
  participant?: {
    id: string;
    displayName?: string | null;
    user?: { id: string; name: string; username?: string | null };
  };
  event?: { id: string; name: string; slug: string; status?: string; startAt?: string };
  competition?: { id: string; name: string; slug?: string; type?: string };
}

export interface VoteItem {
  id: string;
  voterUserId: string;
  eventId: string;
  competitionId: string;
  participantId?: string | null;
  voteType: "PRE_EVENT_SUPPORT" | "LIVE_SCORE" | string;
  voteValue: number;
  createdAt: string;
  event?: { id: string; name: string; slug: string; status?: string; startAt?: string };
  competition?: { id: string; name: string; slug?: string; type?: string };
  participant?: {
    id: string;
    displayName?: string | null;
    user?: { id: string; name: string; username?: string | null; avatarUrl?: string | null };
  } | null;
}

export interface PublicCompetitionParticipant {
  entryId: string;
  entryStatus: string;
  participantId: string;
  displayName: string;
  username?: string | null;
  age?: number | null;
  weight?: number | null;
  registeredWeight?: number | null;
  weighInWeight?: number | null;
  weighInStatus?: "PENDING" | "FINALIZED" | string;
  avatarUrl?: string | null;
  bio?: string | null;
  facebookUrl?: string | null;
  instagramUrl?: string | null;
  whatsappNumber?: string | null;
  organization?: { id: string; name: string; slug: string; type?: string; inviteCode?: string | null; logoUrl?: string | null } | null;
  category?: {
    id: string;
    name: string;
    code: string;
    minWeight?: number | null;
    maxWeight?: number | null;
  } | null;
  supportCount: number;
  result?: Result | null;
}

export interface PublicCompetitionViewResponse {
  event: Event;
  competition: Competition;
  participants: PublicCompetitionParticipant[];
  categoryGroups?: Array<{
    category: Category | null;
    participants: PublicCompetitionParticipant[];
  }>;
  uncategorizedParticipants?: PublicCompetitionParticipant[];
  liveAudienceScores: { average: number | null; count: number };
  comments: CommentItem[];
}

export interface PublicParticipantProfileResponse {
  participant: {
    id: string;
    displayName: string;
    username?: string | null;
    age?: number | null;
    weight?: number | null;
    avatarUrl?: string | null;
    bio?: string | null;
    facebookUrl?: string | null;
    instagramUrl?: string | null;
    whatsappNumber?: string | null;
  };
  stats: {
    totalEvents: number;
    totalCompetitions: number;
    totalVotesReceived: number;
    totalComments: number;
  };
  registrations: Array<{
    id: string;
    status: string;
    event: Event;
    organization?: { id: string; name: string; slug: string } | null;
    competitions: Array<{
      id: string;
      status: string;
      registeredWeight?: number | null;
      weighInWeight?: number | null;
      weighInStatus?: "PENDING" | "FINALIZED" | string;
      competition: Competition;
      category?: Category | null;
      result?: Result | null;
    }>;
  }>;
  comments: CommentItem[];
}

export interface ParticipantStatsResponse {
  participant: Participant & { user: User };
  stats: {
    totalEvents: number;
    totalCompetitions: number;
    totalVotesReceived: number;
    totalComments: number;
    verifiedResultsCount: number;
  };
  comments: CommentItem[];
}

export interface MyEventsResponse {
  visiting: Array<{
    ticketId: string;
    ticketNo: string;
    ticketStatus: string;
    visitState: "VISITED" | "REGISTERED_TO_VISIT";
    checkedInAt?: string | null;
    event: Event;
  }>;
  participating: EventRegistration[];
}

export interface ApiError {
  message: string;
  details?: Record<string, unknown>;
  status?: number;
}
