import type { AuthSession, Role } from "../../types/api";
export const hasAssignedRole = (session: AuthSession | undefined, role: Role) =>
  Boolean(session?.roles.some(({ code }) => code === role));
export const hasRole = (session: AuthSession | undefined, role: Role) =>
  isOwner(session) || hasAssignedRole(session, role);
export const isOwner = (session: AuthSession | undefined) =>
  hasAssignedRole(session, "OWNER");
export const isEventAdmin = (
  session: AuthSession | undefined,
  eventId: string,
) =>
  isOwner(session) ||
  Boolean(
    session?.roles.some(({ code, scopeType, scopeId }) =>
      code === "EVENT_ADMIN" && scopeType === "EVENT" && scopeId === eventId,
    ) &&
    session.assignedEventIds.includes(eventId),
  );
export const isOrgAdmin = (
  session: AuthSession | undefined,
  organizationId: string,
) =>
  isOwner(session) ||
  Boolean(
    session?.roles.some(({ code, scopeType, scopeId }) =>
      code === "ORG_ADMIN" && scopeType === "ORGANIZATION" && scopeId === organizationId,
    ) &&
    session.organizations.some(
      (o) => (o.organizationId ?? o.id) === organizationId,
    ),
  );
export const canManageEvent = isEventAdmin;
export const canEditVerifiedResult = (
  session: AuthSession | undefined,
  eventId: string,
) =>
  Boolean(
    session?.roles.some(({ code, scopeType, scopeId }) =>
      code === "EVENT_ADMIN" && scopeType === "EVENT" && scopeId === eventId,
    ) &&
    session.assignedEventIds.includes(eventId),
  );
export const canPerformLateRegistration = canEditVerifiedResult;
