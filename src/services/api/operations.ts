import api from "./client";
import { collectionFrom } from "./events";

export type Sponsor = { id?: string; _id?: string; name: string; logoUrl?: string; contact?: string; url?: string; contactPerson?: string; instagramUrl?: string; youtubeUrl?: string; facebookUrl?: string; sortOrder?: number; isActive?: boolean };
export type EventTask = { id?: string; _id?: string; title: string; description?: string; status: "NEED_TO_DO" | "DONE" | "CANCELLED"; assignedTo?: { id?: string; name?: string } | string; createdBy?: { name?: string }; dueAt?: string; createdAt?: string; updatedAt?: string };
export type Transaction = Record<string, unknown> & { order?: Record<string, unknown>; transactions?: Array<Record<string, unknown>> };
export type SiteSettings = { facebookUrl: string | null; instagramUrl: string | null; youtubeUrl: string | null };
export type OwnerUser = {
  id: string;
  name: string;
  username?: string | null;
  email?: string | null;
  phone?: string | null;
  age?: number | null;
  weight?: number | null;
  avatarUrl?: string | null;
  bio?: string | null;
  status?: string | null;
  createdAt?: string;
  updatedAt?: string;
  roles?: Array<{
    id: string;
    code: string;
    name: string;
    scopeType: string;
    scopeId?: string | null;
    createdAt?: string;
  }>;
  participant?: { id: string; displayName?: string | null; createdAt?: string; updatedAt?: string } | null;
  organizationMemberships?: Array<{
    id: string;
    organizationId: string;
    status: string;
    joinedAt?: string;
    organization?: { id: string; name: string; slug: string } | null;
  }>;
};

export const operationsApi = {
  users: (signal?: AbortSignal) => api.get<{ total: number; users: OwnerUser[] }>("/users", { signal }).then((r) => r.data),
  updateUser: (userId: string, payload: Partial<Pick<OwnerUser, "name" | "email" | "phone" | "username" | "age" | "weight" | "avatarUrl" | "bio" | "status">>) =>
    api.patch<OwnerUser>(`/users/${userId}`, payload).then((r) => r.data),
  deleteUser: (userId: string) => api.delete(`/users/${userId}`),
  sponsors: (signal?: AbortSignal) => api.get<unknown>("/sponsors", { signal }).then((r) => collectionFrom<Sponsor>(r.data, "sponsors")),
  publicSponsors: (signal?: AbortSignal) => api.get<unknown>("/public/sponsors", { signal }).then((r) => collectionFrom<Sponsor>(r.data, "sponsors")),
  publicSiteSettings: (signal?: AbortSignal) => api.get<SiteSettings>("/public/site-settings", { signal }).then((r) => r.data),
  siteSettings: (signal?: AbortSignal) => api.get<SiteSettings>("/settings", { signal }).then((r) => r.data),
  updateSiteSettings: (payload: Partial<SiteSettings>) => api.patch<SiteSettings>("/settings", payload).then((r) => r.data),
  createSponsor: (payload: Omit<Sponsor, "id" | "_id">) => api.post<Sponsor>("/sponsors", payload).then((r) => r.data),
  updateSponsor: (id: string, payload: Partial<Sponsor>) => api.patch<Sponsor>(`/sponsors/${id}`, payload).then((r) => r.data),
  deleteSponsor: (id: string) => api.delete(`/sponsors/${id}`),
  tasks: (eventId: string, params?: { filter?: "all" | "mine" | "assigned"; status?: EventTask["status"] }, signal?: AbortSignal) => api.get<unknown>(`/events/${eventId}/tasks`, { params, signal }).then((r) => collectionFrom<EventTask>(r.data, "tasks")),
  createTask: (eventId: string, payload: { title: string; description?: string; assignedTo?: string; dueAt?: string }) => api.post<EventTask>(`/events/${eventId}/tasks`, payload).then((r) => r.data),
  updateTask: (id: string, payload: Partial<Pick<EventTask, "title" | "description" | "status" | "dueAt">> & { assignedTo?: string }) => api.patch<EventTask>(`/tasks/${id}`, payload).then((r) => r.data),
  transactions: (params?: { eventId?: string; organizationId?: string }, signal?: AbortSignal) => api.get<unknown>("/transactions", { params, signal }).then((r) => collectionFrom<Transaction>(r.data, "transactions")),
  attendeesExport: (eventId: string, format: "csv" | "pdf") => api.get(`/events/${eventId}/attendees/export`, { params: { format }, responseType: "blob" }).then((r) => r.data as Blob),
  createUser: (payload: { name: string; password: string; email?: string; phone?: string; roleCode: string; scopeType: "GLOBAL" | "EVENT" | "ORGANIZATION"; scopeId?: string }) => api.post("/users", payload).then((r) => r.data),
  assignRole: (userId: string, payload: { roleCode: string; scopeType: "GLOBAL" | "EVENT" | "ORGANIZATION"; scopeId?: string }) => api.post(`/users/${userId}/roles`, payload).then((r) => r.data),
};
