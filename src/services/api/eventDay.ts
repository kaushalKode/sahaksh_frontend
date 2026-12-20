import api from "./client";

export const duties = ["CHECK_IN", "PHOTO_VERIFICATION", "JUDGE", "ORGANIZATION_REGISTRATION", "PARTICIPANT_CREATION", "VISITOR_CREATION", "EVENT_OPERATIONS"] as const;
export type Duty = typeof duties[number];
export type EventAdmin = { assignmentId: string; user: { id: string; name: string; email: string | null; phone: string | null; status: string }; duties: Duty[] };
export type DisplaySettings = { eventId: string; enabled: boolean; showParticipants: boolean; showCompetitions: boolean; showScores: boolean; showActivities: boolean };
type Competition = { id: string; name: string; status: string; categories?: { id: string; name: string; code: string }[] };
export type EventDay = {
  event: { name: string; slug: string; status: string; venueName?: string | null; venueCity?: string | null };
  settings: DisplaySettings;
  generatedAt: string;
  competitions?: Competition[];
  entries?: Array<{ entryId: string; competition: Competition; category: { id: string; name: string } | null; participant: { id: string; displayName: string | null; user: { name: string; avatarUrl: string | null } }; organization: { id: string; name: string }; liveAudienceScore?: { average: number | null; total: number; count: number }; supportCount?: number; judgeResult?: { score: number | null; rank: number | null; points: number | null; status: string } | null }>;
  activities?: Array<{ id: string; url: string; type: string; title: string | null; caption: string | null }>;
};

export const eventDayApi = {
  admins: (eventId: string, signal?: AbortSignal) => api.get<EventAdmin[]>(`/events/${eventId}/admins`, { signal }).then(r => r.data),
  assign: (eventId: string, userId: string) => api.post(`/events/${eventId}/admins`, { userId }),
  duties: (eventId: string, userId: string, selected: Duty[]) => api.put(`/events/${eventId}/admins/${userId}/duties`, { duties: selected }),
  revoke: (eventId: string, userId: string) => api.delete(`/events/${eventId}/admins/${userId}`),
  display: (eventId: string, signal?: AbortSignal) => api.get<DisplaySettings>(`/events/${eventId}/display`, { signal }).then(r => r.data),
  saveDisplay: (eventId: string, settings: Omit<DisplaySettings, "eventId">) => api.patch<DisplaySettings>(`/events/${eventId}/display`, settings).then(r => r.data),
  publicDisplay: (slug: string, signal?: AbortSignal) => api.get<EventDay>(`/public/events/${encodeURIComponent(slug)}/event-day`, { signal }).then(r => r.data),
  attendee: (eventId: string, payload: { role: "PARTICIPANT" | "VISITOR"; organizationId: string; name: string; password: string; email?: string; phone?: string; username?: string }) => api.post(`/events/${eventId}/attendees`, payload),
};
