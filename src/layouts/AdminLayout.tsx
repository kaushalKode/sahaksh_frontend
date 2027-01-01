import {
  Bell,
  CalendarDays,
  ChevronDown,
  CircleDollarSign,
  Percent,
  ClipboardList,
  Gauge,
  LayoutDashboard,
  Menu,
  Medal,
  Search,
  Settings2,
  Ticket,
  Trophy,
  Users,
  UsersRound,
  X,
  ListTodo,
} from "../components/LeagueIcons";
import { useEffect } from "react";
import { Link, NavLink, Outlet, Navigate, useLocation } from "react-router-dom";
import { useUiStore } from "../app/store/uiStore";
import sahakshLogo from "../assets/sahaksh-league-logo.png";
import { useAuth } from "../features/auth/AuthProvider";
import { isOwner } from "../features/auth/permissions";
import { useEvents } from "../features/events/hooks";
import { ScrollToTop } from "../components/ScrollToTop";

const nav = [
  { label: "Command Center", icon: LayoutDashboard, to: "/admin", ownerOnly: true },
  { label: "Event workspace", icon: ListTodo, to: "/admin/workspace" },
  { label: "Event Management", icon: CalendarDays, to: "/admin/events" },
  { label: "Pricing & Tickets", icon: Ticket, to: "/admin/pricing", ownerOnly: true },
  { label: "Discount Coupons", icon: Percent, to: "/admin/coupons", ownerOnly: true },
  { label: "Check-in", icon: Ticket, to: "/admin/checkins" },
  { label: "Competitions & Scoring", icon: Medal, to: "/admin/competitions" },
  { label: "Leaderboard & Results", icon: Trophy, to: "/admin/results" },
  { label: "Participants & Rosters", icon: Users, to: "/admin/participants", ownerOnly: true },
  { label: "Organizations & Gyms", icon: ClipboardList, to: "/admin/organizations" },
  { label: "Tasks & Operations", icon: ListTodo, to: "/admin/operations" },
  { label: "User Data Cleanup", icon: UsersRound, to: "/admin/users", ownerOnly: true },
  {
    label: "Financials & Commerce",
    icon: CircleDollarSign,
    to: "/admin/commerce",
    ownerOnly: true,
  },
];

export function AdminLayout() {
  const { navigationOpen, setNavigationOpen, activeEventId, setActiveEventId } = useUiStore();
  const { session } = useAuth();
  const location = useLocation();
  const { data: events } = useEvents();
  const roleLabel = isOwner(session ?? undefined) ? "OWNER" : "EVENT ADMIN";
  const owner = isOwner(session ?? undefined);

  useEffect(() => {
    if (events?.length && !events.some(event => (event.id ?? event._id) === activeEventId)) {
      const firstId = events[0].id ?? events[0]._id;
      if (firstId) setActiveEventId(firstId);
    }
  }, [activeEventId, events, setActiveEventId]);

  useEffect(() => {
    if (!navigationOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setNavigationOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [navigationOpen, setNavigationOpen]);

  return (
    <div className="app-shell">
      <ScrollToTop />
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <aside
        id="admin-sidebar"
        className={`sidebar ${navigationOpen ? "open" : ""}`}
        aria-label="Primary navigation"
      >
        <div className="brand">
          <img src={sahakshLogo} alt="Sahaksh League" />
          <div>
            SAHAKSH <b>LEAGUE</b>
            <small>PRESENTED BY LAKHAN MACHINE TOOLS</small>
          </div>
          <button
            type="button"
            className="icon-button close-nav"
            aria-label="Close navigation menu"
            onClick={() => setNavigationOpen(false)}
          >
            <X aria-hidden="true" />
          </button>
        </div>
        <div className="sync">
          <span>
            <i aria-hidden="true" /> NETWORK SYNC
          </span>
          <strong>LIVE</strong>
        </div>
        <p className="nav-title">Operations &amp; telemetry</p>
        <nav aria-label="Admin sections">
          {nav.filter((item) => !item.ownerOnly || owner).map(({ label, icon: Icon, to }) => (
            <NavLink
              end={to === "/admin"}
              to={to}
              key={to}
              onClick={() => setNavigationOpen(false)}
            >
              <Icon aria-hidden="true" />
              <span>{label}</span>
              {to === "/admin" && <em>LIVE</em>}
            </NavLink>
          ))}
        </nav>
        <div className="rail-footer">
          <div>
            PRESENTED BY LAKHAN MACHINE TOOLS
            <strong>info@sahaksh.com</strong>
          </div>
          <Gauge aria-hidden="true" />
        </div>
      </aside>
      <div className="content">
        <header className="topbar">
          <button
            type="button"
            className="icon-button menu"
            aria-label="Open navigation menu"
            aria-expanded={navigationOpen}
            aria-controls="admin-sidebar"
            onClick={() => setNavigationOpen(true)}
          >
            <Menu aria-hidden="true" />
          </button>
          <label className="event-context">
            <i aria-hidden="true" />
            <span className="event-context-copy">
              <span className="event-context-label">ACTIVE EVENT</span>
              <select
                aria-label="Active event context"
                value={activeEventId ?? ""}
                onChange={(event) => setActiveEventId(event.target.value || undefined)}
                disabled={!events?.length}
              >
                {!events?.length && <option value="">No events available</option>}
                {events?.map((item) => {
                  const id = item.id ?? item._id ?? "";
                  return (
                    <option key={id} value={id}>
                      {item.name}
                    </option>
                  );
                })}
              </select>
            </span>
            <ChevronDown aria-hidden="true" />
          </label>
          <label className="search">
            <Search aria-hidden="true" />
            <input
              type="search"
              aria-label="Search athletes, heats, orders"
              placeholder="Search athletes, heats, orders…"
            />
          </label>
          <div className="topbar-actions">
            <button className="icon-button" type="button" aria-label="Notifications">
              <Bell aria-hidden="true" />
            </button>
            <Link className="icon-button" to="/account" aria-label="Account settings">
              <Settings2 aria-hidden="true" />
            </Link>
            <div className="operator">
              <span>SIGNED IN</span>
              <b>{roleLabel}</b>
            </div>
          </div>
        </header>
        <main id="main-content" tabIndex={-1}>
          {!owner && location.pathname === "/admin" ? <Navigate to="/admin/workspace" replace /> : <Outlet />}
        </main>
      </div>
      <div
        aria-hidden="true"
        className={`scrim ${navigationOpen ? "show" : ""}`}
        onClick={() => setNavigationOpen(false)}
      />
    </div>
  );
}
