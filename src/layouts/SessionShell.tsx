import type { PropsWithChildren } from "react";
import { Mail } from "lucide-react";
import { Link, NavLink } from "react-router-dom";
import sahakshLogo from "../assets/sahaksh-league-logo.png";
import { useAuth } from "../features/auth/AuthProvider";
import { hasAssignedRole, hasRole, isOwner } from "../features/auth/permissions";
import { ScrollToTop } from "../components/ScrollToTop";

export function SessionShell({ children }: PropsWithChildren) {
  const { session } = useAuth();
  const showAdmin = Boolean(session && hasRole(session, "EVENT_ADMIN"));
  const showOrganization = Boolean(
    session && (isOwner(session) || hasAssignedRole(session, "ORG_ADMIN")),
  );
  const showParticipant = Boolean(
    session && (isOwner(session) || hasAssignedRole(session, "PARTICIPANT")),
  );
  const showVisitor = Boolean(
    session && (isOwner(session) || hasAssignedRole(session, "VISITOR")),
  );

  return (
    <div className="session-shell">
      <ScrollToTop />
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <header className="session-bar">
        <Link className="public-brand" to="/">
          <img src={sahakshLogo} alt="Sahaksh League" />
          <span>
            SAHAKSH <b>LEAGUE</b>
            <small>Presented by LAKHAN MACHINE TOOLS</small>
          </span>
        </Link>
        <nav aria-label="Workspace navigation">
          <NavLink to="/" end>Events</NavLink>
          {showAdmin && <NavLink to="/admin">Command center</NavLink>}
          {showOrganization && <NavLink to="/organization">Organization</NavLink>}
          {showParticipant && <NavLink to="/participant">Participant</NavLink>}
          {showVisitor && <NavLink to="/visitor">Visitor</NavLink>}
          <NavLink to="/account">Account</NavLink>
        </nav>
      </header>
      <main id="main-content" className="session-main" tabIndex={-1}>
        {children}
      </main>
      <footer className="public-footer">
        <div className="footer-brand">
          <span>Sahaksh League · Show Up · Cheer On · Grow Together</span>
          <span className="footer-presenter">Presented by LAKHAN MACHINE TOOLS</span>
          <span className="footer-copyright">
            © {new Date().getFullYear()} Sahaksh League · Lakhan Machine Tools. All rights reserved.
          </span>
        </div>
        <div className="footer-links">
          <a className="footer-email" href="mailto:info@sahaksh.com">
            <Mail size={13} aria-hidden="true" /> info@sahaksh.com
          </a>
          <Link to="/">Events</Link>
          <Link to="/about">About Us</Link>
          <Link to="/terms">Terms &amp; Conditions</Link>
          <Link to="/privacy">Privacy Policy</Link>
          <Link to="/account">Account</Link>
        </div>
      </footer>
    </div>
  );
}
