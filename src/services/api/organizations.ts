import type {
  Commission,
  Competition,
  EventOrganization,
  EventPricing,
  EventRegistration,
  Organization,
  OrganizationDirectorySummary,
  OrganizationAnalytics,
  OrganizationInput,
  OrganizationInvite,
  OrganizationMember,
  OrganizationRosterResponse,
  Participant,
  RegistrationCompetition,
  User,
} from "../../types/api";
import api from "./client";
import { collectionFrom } from "./events";

export const organizationsApi = {
  create: (payload: OrganizationInput) =>
    api.post<{ organization: Organization; eventOrganization: EventOrganization; orgAdminAssignment: unknown; membership: OrganizationMember }>("/organizations", payload).then((response) => response.data),
  list: (signal?: AbortSignal) =>
    api.get<unknown>("/organizations", { signal }).then((response) => collectionFrom<Organization>(response.data, "organizations")),
  directorySummary: (signal?: AbortSignal) =>
    api.get<unknown>("/organizations/directory-summary", { signal }).then((response) => collectionFrom<OrganizationDirectorySummary>(response.data, "organizations")),
  get: (organizationId: string, signal?: AbortSignal) =>
    api.get<Organization>(`/organizations/${organizationId}`, { signal }).then((response) => response.data),
  update: (
    organizationId: string,
    payload: Partial<Pick<Organization, "name" | "slug" | "type" | "contactEmail" | "contactPhone" | "facebookUrl" | "instagramUrl" | "whatsappNumber" | "googleMapsUrl" | "address" | "status">>,
  ) =>
    api.patch<Organization>(`/organizations/${organizationId}`, payload).then((response) => response.data),
  createUser: (
    organizationId: string,
    payload: {
      name: string;
      username?: string;
      age?: number;
      weight?: number;
      avatarUrl?: string;
      bio?: string;
      facebookUrl?: string;
      instagramUrl?: string;
      whatsappNumber?: string;
      email?: string;
      phone?: string;
      password: string;
      role: "PARTICIPANT" | "VISITOR";
    },
  ) =>
    api
      .post<{ user: User; membership: OrganizationMember; participant: Participant | null }>(
        `/organizations/${organizationId}/users`,
        payload,
      )
      .then((response) => response.data),
  addMember: (organizationId: string, userId: string) =>
    api.post<OrganizationMember>(`/organizations/${organizationId}/members`, { userId }).then((response) => response.data),
  updateMember: (organizationId: string, memberId: string, status: string) =>
    api
      .patch<OrganizationMember>(`/organizations/${organizationId}/members/${memberId}`, { status })
      .then((response) => response.data),
  events: (organizationId: string, signal?: AbortSignal) =>
    api
      .get<unknown>(`/organizations/${organizationId}/events`, { signal })
      .then((response) => collectionFrom<EventOrganization>(response.data, "events", "eventOrganizations")),
  members: (organizationId: string, signal?: AbortSignal) =>
    api
      .get<unknown>(`/organizations/${organizationId}/members`, { signal })
      .then((response) => collectionFrom<OrganizationMember>(response.data, "members")),
  participants: (organizationId: string, signal?: AbortSignal) =>
    api
      .get<unknown>(`/organizations/${organizationId}/participants`, { signal })
      .then((response) => collectionFrom<EventRegistration>(response.data, "participants", "registrations")),
  commissions: (organizationId: string, signal?: AbortSignal) =>
    api
      .get<unknown>(`/organizations/${organizationId}/commissions`, { signal })
      .then((response) => collectionFrom<Commission>(response.data, "commissions")),
  analytics: (organizationId: string, signal?: AbortSignal) =>
    api.get<OrganizationAnalytics>(`/organizations/${organizationId}/analytics`, { signal }).then((response) => response.data),
  competitions: (organizationId: string, eventId: string, signal?: AbortSignal) =>
    api
      .get<unknown>(`/organizations/${organizationId}/events/${eventId}/competitions`, { signal })
      .then((response) => collectionFrom<Competition>(response.data, "competitions")),
  pricing: (eventId: string, signal?: AbortSignal) =>
    api
      .get<unknown>(`/events/${eventId}/pricing`, { signal })
      .then((response) => collectionFrom<EventPricing>(response.data, "pricing", "prices")),
  registerParticipant: (
    organizationId: string,
    payload: {
      eventId: string;
      participantId: string;
      weight?: number;
      competitionEntries: Array<{ competitionId: string; categoryId?: string }>;
    },
  ) =>
    api
      .post<{ registration: EventRegistration; competitionEntries: RegistrationCompetition[] }>(
        `/organizations/${organizationId}/event-registrations`,
        payload,
      )
      .then((response) => response.data),
  invite: (organizationId: string, signal?: AbortSignal) =>
    api
      .get<OrganizationInvite>(`/organizations/${organizationId}/invite`, { signal })
      .then((response) => response.data),
  regenerateInvite: (organizationId: string) =>
    api
      .post<OrganizationInvite>(`/organizations/${organizationId}/invite/regenerate`)
      .then((response) => response.data),
  roster: (organizationId: string, signal?: AbortSignal) =>
    api
      .get<OrganizationRosterResponse>(`/organizations/${organizationId}/roster`, { signal })
      .then((response) => response.data),
  exportRosterCsv: (organizationId: string) =>
    api
      .get<Blob>(`/organizations/${organizationId}/roster/export`, { responseType: "blob" })
      .then((response) => response.data),
};
