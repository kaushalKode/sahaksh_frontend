import type { PropsWithChildren } from "react";
import { Mail, Menu, X } from "lucide-react";
import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import sahakshLogo from "../assets/sahaksh-league-logo.png";
import { useAuth } from "../features/auth/AuthProvider";
import { PublicBackdrop } from "./PublicBackdrop";
import { SahakshSocialLinks } from "./SahakshSocialLinks";
import { ScrollToTop } from "./ScrollToTop";

export function PublicLayout({ children }: PropsWithChildren) {
  const { session } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <div className="public-page">
      <ScrollToTop />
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
        <button className="mobile-nav-toggle" type="button" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
        <nav className={menuOpen ? "mobile-nav-open" : ""} aria-label="Primary navigation" onClick={() => setMenuOpen(false)}>
          <NavLink to="/" end className={({ isActive }) => (isActive ? "nav-active" : undefined)}>
            Home &amp; Events
          </NavLink>
          <NavLink to="/about" className={({ isActive }) => (isActive ? "nav-active" : undefined)}>
            About Us
          </NavLink>
          <Link className="button" to="/register">
            Join the event
          </Link>
          {session ? (
            <Link className="button secondary" to="/home">
              My Portal
            </Link>
          ) : (
            <NavLink to="/login" className={({ isActive }) => (isActive ? "nav-active" : undefined)}>
              Sign in
            </NavLink>
          )}
        </nav>
      </header>
      <main id="main-content" className="public-main" tabIndex={-1}>
        {children}
      </main>
      <SahakshSocialLinks />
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
          <Link to="/register">Join the event</Link>
          <Link to="/login">Sign in</Link>
        </div>
      </footer>
    </div>
  );
}
