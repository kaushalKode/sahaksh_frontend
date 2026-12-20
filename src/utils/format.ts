import type { Category, Organization } from "../types/api";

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

export const formatScore = (value: number | null | undefined): string | null => {
  if (value === null || value === undefined || !Number.isFinite(value)) return null;
  return Number(value.toFixed(1)).toString();
};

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
  // Prefer populated objects over their ID fields. The API commonly returns
  // participantId as a string alongside participant as the populated profile.
  const registration = asRecord(
    record.registration ?? record.registrationId ?? record.eventRegistration ?? record.eventRegistrationId,
  );
  const participant = asRecord(
    record.participant ?? registration.participant ?? record.participantId ?? registration.participantId,
  );
  if (typeof participant.displayName === "string" && participant.displayName) {
    return participant.displayName;
  }
  const user = asRecord(participant.user ?? participant.userId);
  if (typeof user.name === "string" && user.name) return user.name;
  if (typeof user.displayName === "string" && user.displayName) return user.displayName;
  if (typeof record.displayName === "string" && record.displayName) return record.displayName;
  return fallback;
};

export const colorToken = (value: unknown, prefix = "entity-color") => {
  const text = String(value ?? "").trim().toLowerCase();
  let hash = 0;
  for (let index = 0; index < text.length; index += 1) hash = (hash * 31 + text.charCodeAt(index)) | 0;
  return `${prefix}-${Math.abs(hash) % 6}`;
};

export const duplicateFieldLabel = (error: unknown): "mobile number" | "email" | "username" | null => {
  const value = error as { message?: unknown; status?: number; details?: Record<string, unknown> } | null;
  const message = typeof value?.message === "string" ? value.message : "";
  const duplicateText = `${message} ${JSON.stringify(value?.details ?? {})}`.toLowerCase();
  if (duplicateText.includes("email")) return "email";
  if (duplicateText.includes("phone") || duplicateText.includes("mobile") || duplicateText.includes("contact")) {
    return "mobile number";
  }
  if (duplicateText.includes("username") || duplicateText.includes("user name")) return "username";
  return null;
};

export const errorMessage = (error: unknown, fallback = "Unable to complete this request.") => {
  const value = error as { message?: unknown; status?: number; details?: Record<string, unknown> } | null;
  const message = typeof value?.message === "string" ? value.message : "";
  const duplicateText = `${message} ${JSON.stringify(value?.details ?? {})}`.toLowerCase();
  if (value?.status === 409 || duplicateText.includes("duplicate")) {
    const field = duplicateFieldLabel(error);
    return field
      ? `Duplicate ${field}. Please use a different value or sign in with the existing account.`
      : "Duplicate mobile number, email, or username. Please use a different value or sign in with the existing account.";
  }
  return message || fallback;
};

export const formatWeightRange = (
  category?: { minWeight?: number | null; maxWeight?: number | null } | null,
): string => {
  if (!category) return "Open weight";
  const min = category.minWeight;
  const max = category.maxWeight;
  const hasMin = min !== null && min !== undefined;
  const hasMax = max !== null && max !== undefined;
  if (hasMin && hasMax) return `${min}–${max} kg`;
  if (hasMin) return `${min}+ kg`;
  if (hasMax) return `≤ ${max} kg`;
  return "Open weight";
};

export const matchCategoryForWeight = (
  categories?: readonly Category[],
  weight?: number | null,
): Category | undefined => {
  if (!categories?.length || weight === null || weight === undefined || !Number.isFinite(weight)) {
    return undefined;
  }
  const weighted = categories.filter(
    (c) => (c.minWeight !== null && c.minWeight !== undefined) || (c.maxWeight !== null && c.maxWeight !== undefined),
  );
  return weighted.find((cat) => {
    const minOk = cat.minWeight === null || cat.minWeight === undefined || weight >= cat.minWeight;
    const maxOk = cat.maxWeight === null || cat.maxWeight === undefined || weight <= cat.maxWeight;
    return minOk && maxOk;
  });
};

export const weighInStatusLabel = (status?: string | null): string =>
  status === "FINALIZED" ? "Category Validated" : "Pending Weigh-in";
