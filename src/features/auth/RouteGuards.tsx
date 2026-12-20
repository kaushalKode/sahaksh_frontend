import type { PropsWithChildren } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { LoadingState } from "../../components/ui";
import { hasAssignedRole, hasRole, isOwner } from "./permissions";
import { useAuth } from "./AuthProvider";

export function RequireSession({ children }: PropsWithChildren) {
  const { session, isRestoring } = useAuth();
  const location = useLocation();
  if (isRestoring) return <LoadingState />;
  if (!session)
    return <Navigate to="/login" replace state={{ from: location }} />;
  return <>{children}</>;
}

export function RequireAdmin({ children }: PropsWithChildren) {
  const { session, isRestoring } = useAuth();
  if (isRestoring) return <LoadingState />;
  if (!session) return <Navigate to="/login" replace />;
  if (!hasRole(session, "EVENT_ADMIN"))
    return <Navigate to="/unauthorized" replace />;
  return <>{children}</>;
}

export function RequireOwner({ children }: PropsWithChildren) {
  const { session, isRestoring } = useAuth();
  if (isRestoring) return <LoadingState />;
  if (!session) return <Navigate to="/login" replace />;
  if (!isOwner(session)) return <Navigate to="/unauthorized" replace />;
  return <>{children}</>;
}

export function RequireOrganizationAdmin({ children }: PropsWithChildren) {
  const { session, isRestoring } = useAuth();
  if (isRestoring) return <LoadingState />;
  if (!session) return <Navigate to="/login" replace />;
  if (!isOwner(session) && !hasAssignedRole(session, "ORG_ADMIN")) return <Navigate to="/unauthorized" replace />;
  return <>{children}</>;
}

export function RequireParticipant({ children }: PropsWithChildren) {
  const { session, isRestoring } = useAuth();
  if (isRestoring) return <LoadingState />;
  if (!session) return <Navigate to="/login" replace />;
  if (!isOwner(session) && !hasAssignedRole(session, "PARTICIPANT")) return <Navigate to="/unauthorized" replace />;
  return <>{children}</>;
}

export function RequireVisitor({ children }: PropsWithChildren) {
  const { session, isRestoring } = useAuth();
  if (isRestoring) return <LoadingState />;
  if (!session) return <Navigate to="/login" replace />;
  if (!isOwner(session) && !hasAssignedRole(session, "VISITOR")) return <Navigate to="/unauthorized" replace />;
  return <>{children}</>;
}

export function PublicOnly({ children }: PropsWithChildren) {
  const { session, isRestoring } = useAuth();
  if (isRestoring) return <LoadingState />;
  if (session) return <Navigate to="/home" replace />;
  return <>{children}</>;
}

export function RoleHome() {
  const { session, isRestoring } = useAuth();
  if (isRestoring) return <LoadingState />;
  if (!session) return <Navigate to="/login" replace />;
  if (isOwner(session)) return <Navigate to="/admin" replace />;
  if (hasAssignedRole(session, "EVENT_ADMIN"))
    return <Navigate to="/admin" replace />;
  if (hasAssignedRole(session, "ORG_ADMIN"))
    return <Navigate to="/organization" replace />;
  if (hasAssignedRole(session, "PARTICIPANT"))
    return <Navigate to="/participant" replace />;
  if (hasAssignedRole(session, "VISITOR"))
    return <Navigate to="/visitor" replace />;
  return <Navigate to="/unauthorized" replace />;
}
