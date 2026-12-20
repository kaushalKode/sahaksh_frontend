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
          <p className="eyebrow">Compete · Improve · Elevate</p>
          <h2>Step onto the floor. Represent your gym.</h2>
          <ul>
            <li>Compete on a fair, high-energy local stage built for everyday athletes and rising talent.</li>
            <li>Represent your gym, earn live fan support, and track every verified score and ranking.</li>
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
