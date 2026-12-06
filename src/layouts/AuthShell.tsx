import type { PropsWithChildren } from "react";
import { Link } from "react-router-dom";
import sahakshLogo from "../assets/sahaksh-league-logo.png";

export function AuthShell({ children }: PropsWithChildren) {
  return (
    <div className="auth-page">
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
        <div className="auth-points">
          <p className="eyebrow">Presented by LAKHAN MACHINE TOOLS · Compete · Improve · Elevate</p>
          <h2>Events, gyms, and athletes on one floor.</h2>
          <ul>
            <li>Owners set the event, the prices, and which gyms can register.</li>
            <li>Event admins run the operations assigned to them.</li>
            <li>Gyms register athletes. Participants and visitors use their own accounts.</li>
          </ul>
          <p className="muted" style={{ marginTop: 14 }}>
            Support: <a className="footer-email" href="mailto:info@sahaksh.com">info@sahaksh.com</a>
          </p>
        </div>
      </aside>
      <main id="main-content" className="auth-stage" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
