import { lazy, Suspense } from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";
import { AdminLayout } from "../layouts/AdminLayout";
import { LoadingState } from "../components/ui";
import {
  PublicOnly,
  RequireAdmin,
  RequireOrganizationAdmin,
  RequireOwner,
  RequireParticipant,
  RequireSession,
  RequireVisitor,
  RoleHome,
} from "../features/auth/RouteGuards";

const CommandCenter = lazy(() => import("../pages/admin/CommandCenter"));
const EventsPage = lazy(() => import("../pages/admin/EventsPage"));
const PricingTicketsPage = lazy(() => import("../pages/admin/PricingTicketsPage"));
const CouponsPage = lazy(() => import("../pages/admin/CouponsPage"));
const CompetitionsPage = lazy(() => import("../pages/admin/CompetitionsPage"));
const ResultsPage = lazy(() => import("../pages/admin/ResultsPage"));
const ParticipantsPage = lazy(() => import("../pages/admin/ParticipantsPage"));
const OrganizationsPage = lazy(() => import("../pages/admin/OrganizationsPage"));
const CommercePage = lazy(() => import("../pages/admin/CommercePage"));
const OperationsPage = lazy(() => import("../pages/admin/OperationsPage"));
const OwnerUsersPage = lazy(() => import("../pages/admin/OwnerUsersPage"));
const EventWorkspacePage = lazy(() => import("../pages/admin/EventWorkspacePage"));
const EventDayPage = lazy(() => import("../pages/public/EventDayPage"));
const LoginPage = lazy(() => import("../pages/auth/LoginPage"));
const RegisterPage = lazy(() => import("../pages/auth/RegisterPage"));
const AccountPage = lazy(() => import("../pages/auth/AccountPage"));
const RecoveryPage = lazy(() => import("../pages/auth/RecoveryPage"));
const UnauthorizedPage = lazy(() => import("../pages/auth/UnauthorizedPage"));
const PublicHomePage = lazy(() => import("../pages/public/PublicHomePage"));
const PublicAboutPage = lazy(() => import("../pages/public/PublicAboutPage"));
const TermsPage = lazy(() => import("../pages/public/TermsPage"));
const PrivacyPolicyPage = lazy(() => import("../pages/public/PrivacyPolicyPage"));
const PublicEventPage = lazy(() => import("../pages/public/PublicEventPage"));
const PublicCompetitionPage = lazy(() => import("../pages/public/PublicCompetitionPage"));
const PublicParticipantPage = lazy(() => import("../pages/public/PublicParticipantPage"));
const JoinOrganizationPage = lazy(() => import("../pages/public/JoinOrganizationPage"));
const OrganizationPortalPage = lazy(() => import("../pages/organization/OrganizationPortalPage"));
const ParticipantPortalPage = lazy(() => import("../pages/participant/ParticipantPortalPage"));
const VisitorPortalPage = lazy(() => import("../pages/visitor/VisitorPortalPage"));

const load = (node: React.ReactNode) => (
  <Suspense fallback={<LoadingState />}>{node}</Suspense>
);

export const router = createBrowserRouter([
  { path: "/", element: load(<PublicHomePage />) },
  { path: "/about", element: load(<PublicAboutPage />) },
  { path: "/terms", element: load(<TermsPage />) },
  { path: "/terms-and-conditions", element: load(<TermsPage />) },
  { path: "/privacy", element: load(<PrivacyPolicyPage />) },
  { path: "/privacy-policy", element: load(<PrivacyPolicyPage />) },
  { path: "/events/:slug", element: load(<PublicEventPage />) },
  { path: "/events/:slug/event-day", element: load(<EventDayPage />) },
  { path: "/events/:slug/competitions/:competitionId", element: load(<PublicCompetitionPage />) },
  { path: "/athletes/:participantId", element: load(<PublicParticipantPage />) },
  { path: "/join", element: load(<JoinOrganizationPage />) },
  { path: "/join/:codeOrSlug", element: load(<JoinOrganizationPage />) },
  { path: "/login", element: <PublicOnly>{load(<LoginPage />)}</PublicOnly> },
  { path: "/register", element: <PublicOnly>{load(<RegisterPage />)}</PublicOnly> },
  { path: "/forgot-password", element: <PublicOnly>{load(<RecoveryPage />)}</PublicOnly> },
  { path: "/reset-password", element: <PublicOnly>{load(<RecoveryPage />)}</PublicOnly> },
  { path: "/account", element: <RequireSession>{load(<AccountPage />)}</RequireSession> },
  { path: "/profile", element: <Navigate to="/account" replace /> },
  { path: "/unauthorized", element: load(<UnauthorizedPage />) },
  { path: "/home", element: <RoleHome /> },
  { path: "/organization", element: <RequireOrganizationAdmin>{load(<OrganizationPortalPage />)}</RequireOrganizationAdmin> },
  { path: "/participant", element: <RequireParticipant>{load(<ParticipantPortalPage />)}</RequireParticipant> },
  { path: "/visitor", element: <RequireVisitor>{load(<VisitorPortalPage />)}</RequireVisitor> },
  {
    path: "/admin",
    element: <RequireAdmin><AdminLayout /></RequireAdmin>,
    children: [
      { index: true, element: load(<CommandCenter />) },
      { path: "events", element: load(<EventsPage />) },
      { path: "pricing", element: load(<PricingTicketsPage />) },
      { path: "coupons", element: <RequireOwner>{load(<CouponsPage />)}</RequireOwner> },
      { path: "checkins", element: load(<PricingTicketsPage />) },
      { path: "competitions", element: load(<CompetitionsPage />) },
      { path: "results", element: load(<ResultsPage />) },
      { path: "participants", element: load(<ParticipantsPage />) },
      { path: "organizations", element: load(<OrganizationsPage />) },
      { path: "commerce", element: load(<CommercePage />) },
      { path: "operations", element: load(<OperationsPage />) },
      { path: "workspace", element: load(<EventWorkspacePage />) },
      { path: "users", element: <RequireOwner>{load(<OwnerUsersPage />)}</RequireOwner> },
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
]);
