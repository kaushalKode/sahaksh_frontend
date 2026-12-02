import type { Organization } from "../types/api";

export const idOf = (value: unknown): string => {
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object") return "";
  const record = value as { id?: unknown; _id?: unknown };
  if (typeof record.id === "string") return record.id;
  if (typeof record._id === "string") return record._id;
  return "";
};

export const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" ? (value as Record<string, unknown>) : {};

export const formatCurrency = (amount: number, currency = "INR") =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);

export const formatDateTime = (value?: string) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const toLocalDateTimeInput = (value?: string) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 16);
};

export const displayName = (value: unknown, fallback = "Unknown") => {
  const record = asRecord(value);
  if (typeof record.name === "string" && record.name) return record.name;
  if (typeof record.displayName === "string" && record.displayName) return record.displayName;
  const nestedUser = asRecord(record.userId ?? record.user);
  if (typeof nestedUser.name === "string" && nestedUser.name) return nestedUser.name;
  return fallback;
};

/**
 * Resolves an organization name from an EventOrganization, populated Organization,
 * or organization ID matched against the loaded organizations list.
 */
export const organizationName = (
  value: unknown,
  organizations?: readonly Organization[],
  fallback = "Unknown",
): string => {
  const record = asRecord(value);
  if (typeof record.organizationName === "string" && record.organizationName) {
    return record.organizationName;
  }
  const candidate = record.organization ?? record.organizationId ?? value;
  const candidateRecord = asRecord(candidate);
  if (typeof candidateRecord.name === "string" && candidateRecord.name) {
    return candidateRecord.name;
  }
  const orgId = idOf(candidate);
  if (orgId && organizations?.length) {
    const matched = organizations.find((org) => idOf(org) === orgId);
    if (matched?.name) return matched.name;
  }
  return fallback;
};

export const participantLabel = (registrationOrEntry: unknown, fallback = "Participant") => {
  const record = asRecord(registrationOrEntry);
  const reg = asRecord(record.registrationId ?? record.eventRegistrationId ?? record);
  const participant = asRecord(reg.participantId ?? reg.participant ?? record.participantId ?? record.participant);
  if (typeof participant.displayName === "string" && participant.displayName) {
    return participant.displayName;
  }
  const user = asRecord(participant.userId ?? participant.user);
  if (typeof user.name === "string" && user.name) return user.name;
  if (typeof record.displayName === "string" && record.displayName) return record.displayName;
  return fallback;
};

export const errorMessage = (error: unknown, fallback = "Unable to complete this request.") =>
  (error as { message?: string } | null)?.message ?? fallback;
