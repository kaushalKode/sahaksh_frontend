import type { PropsWithChildren } from "react";
import { Link, NavLink } from "react-router-dom";
import sahakshLogo from "../assets/sahaksh-league-logo.png";
import { useAuth } from "../features/auth/AuthProvider";
import { hasAssignedRole, hasRole, isOwner } from "../features/auth/permissions";

export function SessionShell({ children }: PropsWithChildren) {
  const { session } = useAuth();
  const showAdmin = Boolean(session && hasRole(session, "EVENT_ADMIN"));
  const showOrganization = Boolean(
    session && (isOwner(session) || hasAssignedRole(session, "ORG_ADMIN")),
  );

  return (
    <div className="session-shell">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <header className="session-bar">
        <Link className="public-brand" to="/">
          <img src={sahakshLogo} alt="Sahaksh League" />
          <span>
            SAHAKSH <b>LEAGUE</b>
          </span>
        </Link>
        <nav aria-label="Workspace navigation">
          {showAdmin && <NavLink to="/admin">Command center</NavLink>}
          {showOrganization && <NavLink to="/organization">Organization</NavLink>}
          <NavLink to="/account">Account</NavLink>
        </nav>
      </header>
      <main id="main-content" className="session-main" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
