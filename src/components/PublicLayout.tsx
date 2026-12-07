import type { PropsWithChildren } from "react";
import { Mail } from "lucide-react";
import { Link, NavLink } from "react-router-dom";
import sahakshLogo from "../assets/sahaksh-league-logo.png";
import { useAuth } from "../features/auth/AuthProvider";
import { PublicBackdrop } from "./PublicBackdrop";

export function PublicLayout({ children }: PropsWithChildren) {
  const { session } = useAuth();
  return (
    <div className="public-page">
      <PublicBackdrop />
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <header className="public-header">
        <Link className="public-brand" to="/">
          <img src={sahakshLogo} alt="Sahaksh League" />
          <span>
            SAHAKSH <b>LEAGUE</b>
            <small>Presented by LAKHAN MACHINE TOOLS</small>
          </span>
        </Link>
        <nav aria-label="Primary navigation">
          <NavLink to="/" end className={({ isActive }) => (isActive ? "nav-active" : undefined)}>
            Home &amp; Events
          </NavLink>
          <NavLink to="/about" className={({ isActive }) => (isActive ? "nav-active" : undefined)}>
            About Us
          </NavLink>
          <NavLink to="/join" className={({ isActive }) => (isActive ? "nav-active" : undefined)}>
            Join via Gym Code
          </NavLink>
          {session ? (
            <Link className="button" to="/home">
              My Portal
            </Link>
          ) : (
            <>
              <NavLink to="/login" className={({ isActive }) => (isActive ? "nav-active" : undefined)}>
                Sign in
              </NavLink>
              <Link className="button" to="/register">
                Join the league
              </Link>
            </>
          )}
        </nav>
      </header>
      <main id="main-content" className="public-main" tabIndex={-1}>
        {children}
      </main>
      <footer className="public-footer">
        <div className="footer-brand">
          <span>Sahaksh League · Compete · Improve · Elevate</span>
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
          <Link to="/join">Org Join</Link>
          <Link to="/register">Register</Link>
          <Link to="/login">Sign in</Link>
        </div>
      </footer>
    </div>
  );
}
