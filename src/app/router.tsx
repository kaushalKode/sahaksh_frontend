import { lazy, Suspense } from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";
import { AdminLayout } from "../layouts/AdminLayout";
import { LoadingState } from "../components/ui";
import { PublicOnly, RequireAdmin, RequireOrganizationAdmin, RequireSession, RoleHome } from "../features/auth/RouteGuards";

const CommandCenter = lazy(() => import("../pages/admin/CommandCenter"));
const EventsPage = lazy(() => import("../pages/admin/EventsPage"));
const PricingTicketsPage = lazy(() => import("../pages/admin/PricingTicketsPage"));
const CompetitionsPage = lazy(() => import("../pages/admin/CompetitionsPage"));
const ResultsPage = lazy(() => import("../pages/admin/ResultsPage"));
const ParticipantsPage = lazy(() => import("../pages/admin/ParticipantsPage"));
const OrganizationsPage = lazy(() => import("../pages/admin/OrganizationsPage"));
const CommercePage = lazy(() => import("../pages/admin/CommercePage"));
const LoginPage = lazy(() => import("../pages/auth/LoginPage"));
const RegisterPage = lazy(() => import("../pages/auth/RegisterPage"));
const AccountPage = lazy(() => import("../pages/auth/AccountPage"));
const RecoveryPage = lazy(() => import("../pages/auth/RecoveryPage"));
const UnauthorizedPage = lazy(() => import("../pages/auth/UnauthorizedPage"));
const PublicHomePage = lazy(() => import("../pages/public/PublicHomePage"));
const OrganizationPortalPage = lazy(() => import("../pages/organization/OrganizationPortalPage"));

const load = (node: React.ReactNode) => (
  <Suspense fallback={<LoadingState />}>{node}</Suspense>
);

export const router = createBrowserRouter([
  { path: "/", element: load(<PublicHomePage />) },
  { path: "/login", element: <PublicOnly>{load(<LoginPage />)}</PublicOnly> },
  { path: "/register", element: <PublicOnly>{load(<RegisterPage />)}</PublicOnly> },
  { path: "/forgot-password", element: <PublicOnly>{load(<RecoveryPage />)}</PublicOnly> },
  { path: "/reset-password", element: <PublicOnly>{load(<RecoveryPage />)}</PublicOnly> },
  { path: "/account", element: <RequireSession>{load(<AccountPage />)}</RequireSession> },
  { path: "/profile", element: <Navigate to="/account" replace /> },
  { path: "/unauthorized", element: load(<UnauthorizedPage />) },
  { path: "/home", element: <RoleHome /> },
  { path: "/organization", element: <RequireOrganizationAdmin>{load(<OrganizationPortalPage />)}</RequireOrganizationAdmin> },
  {
    path: "/admin",
    element: <RequireAdmin><AdminLayout /></RequireAdmin>,
    children: [
      { index: true, element: load(<CommandCenter />) },
      { path: "events", element: load(<EventsPage />) },
      { path: "pricing", element: load(<PricingTicketsPage />) },
      { path: "checkins", element: load(<PricingTicketsPage />) },
      { path: "competitions", element: load(<CompetitionsPage />) },
      { path: "results", element: load(<ResultsPage />) },
      { path: "participants", element: load(<ParticipantsPage />) },
      { path: "organizations", element: load(<OrganizationsPage />) },
      { path: "commerce", element: load(<CommercePage />) },
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
]);
