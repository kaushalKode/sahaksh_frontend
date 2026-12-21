import type { PropsWithChildren } from "react";
import { Link } from "react-router-dom";
import sahakshLogo from "../assets/sahaksh-league-logo.png";
import arenaFloorImg from "../assets/anime-arena-gymwear.jpg";
import { PublicBackdrop } from "../components/PublicBackdrop";
import { ScrollToTop } from "../components/ScrollToTop";

export function AuthShell({ children }: PropsWithChildren) {
  return (
    <div className="auth-page">
      <ScrollToTop />
      <PublicBackdrop />
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <aside className="auth-aside">
        <Link className="public-brand" to="/">
          <img src={sahakshLogo} alt="Sahaksh League" />
          <span>
            SAHAKSH <b>LEAGUE</b>
            <small>Presented by LAKHAN MACHINE TOOLS</small>
          </span>
        </Link>
        <div className="auth-visual-frame">
          <img
            src={arenaFloorImg}
            alt="Illustration of athletes approaching a fitness competition stage"
          />
          <img className="auth-visual-logo" src={sahakshLogo} alt="" aria-hidden="true" />
        </div>
        <div className="auth-points">
          <div className="presenter-lockup">
            <span>Presented by</span>
            <strong>LAKHAN MACHINE TOOLS</strong>
          </div>
          <p className="eyebrow">Show Up · Cheer On · Grow Together</p>
          <h2>Your passion. Your friends. Your local stage.</h2>
          <ul>
            <li>Make time for a friendly local fitness challenge, with room for everyday enthusiasts and first-time competitors.</li>
            <li>Bring your gym friends, cheer for your neighbours and celebrate the effort behind every score.</li>
            <li>Join through your gym&apos;s invite link or code to unlock your official QR entry pass.</li>
          </ul>
          <p className="muted" style={{ marginTop: 14 }}>
            Support: <a className="footer-email" href="mailto:info@sahaksh.com">info@sahaksh.com</a>
          </p>
        </div>
      </aside>
      <main id="main-content" className="auth-stage" tabIndex={-1}>
        <div className="auth-stage-center">{children}</div>
        <footer className="auth-mini-footer">
          <span>© {new Date().getFullYear()} Sahaksh League · Lakhan Machine Tools. All rights reserved.</span>
          <div className="auth-mini-links">
            <Link to="/about">About Us</Link>
            <Link to="/terms">Terms &amp; Conditions</Link>
            <Link to="/privacy">Privacy Policy</Link>
            <a href="mailto:info@sahaksh.com">info@sahaksh.com</a>
          </div>
        </footer>
      </main>
    </div>
  );
}
