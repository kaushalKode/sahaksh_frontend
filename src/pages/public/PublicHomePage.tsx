import { ArrowRight, CalendarDays, Trophy, Users } from "lucide-react";
import { Link } from "react-router-dom";
import sahakshLogo from "../../assets/sahaksh-league-logo.png";

const paths = [
  { code: "01 · ATHLETE", title: "Participant", detail: "Create an account, then compete through the gym that registers you for an event." },
  { code: "02 · SPECTATOR", title: "Visitor", detail: "Join as a visitor to follow the league and use the access your event assigns." },
  { code: "03 · AFFILIATE", title: "Organization", detail: "Gym admins register athletes once the event approves the gym and prices are set." },
  { code: "04 · STAFF", title: "Event operations", detail: "Owners and event admins configure the schedule, competitions, pricing, and floor." },
];

export default function PublicHomePage() {
  return (
    <div className="public-page">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <header className="public-header">
        <Link className="public-brand" to="/">
          <img src={sahakshLogo} alt="Sahaksh League" />
          <span>SAHAKSH <b>LEAGUE</b></span>
        </Link>
        <nav aria-label="Primary navigation">
          <a href="#paths">How it works</a>
          <Link to="/login">Sign in</Link>
          <Link className="button" to="/register">Join the league</Link>
        </nav>
      </header>
      <main id="main-content" className="public-main" tabIndex={-1}>
        <section className="public-hero">
          <div className="public-hero-copy">
            <p className="eyebrow">Competitive fitness, connected</p>
            <h1>COMPETE.<br /><em>IMPROVE.</em><br />ELEVATE.</h1>
            <p>Discover fitness events, follow athletes and live results, and support your community with Sahaksh League.</p>
            <div className="hero-actions">
              <Link className="button" to="/register">
                Create a participant account <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link className="button secondary" to="/home">Open my account</Link>
            </div>
          </div>
          <aside className="hero-board" aria-label="League workflow overview">
            <p className="eyebrow">League floor</p>
            <strong>One event. Clear roles.</strong>
            <ol>
              <li><span aria-hidden="true">01</span> Publish the event and its competitions.</li>
              <li><span aria-hidden="true">02</span> Approve gyms and set registration prices.</li>
              <li><span aria-hidden="true">03</span> Register athletes, then run check-in, voting, and results.</li>
            </ol>
          </aside>
        </section>
        <section className="public-pillars" aria-label="Core capabilities">
          <article>
            <div className="pillar-icon" aria-hidden="true"><CalendarDays size={20} /></div>
            <h2>Events</h2>
            <p>Explore published Sahaksh League competitions and event schedules.</p>
          </article>
          <article>
            <div className="pillar-icon" aria-hidden="true"><Users size={20} /></div>
            <h2>Community</h2>
            <p>Represent your gym, support athletes, and build your fitness network.</p>
          </article>
          <article>
            <div className="pillar-icon" aria-hidden="true"><Trophy size={20} /></div>
            <h2>Results</h2>
            <p>Follow competition performance and verified leaderboards.</p>
          </article>
        </section>
        <section className="public-paths" id="paths" aria-labelledby="paths-heading">
          <div className="section-heading">
            <p className="eyebrow">Access</p>
            <h2 id="paths-heading">Built around the people who run a league.</h2>
          </div>
          <div className="path-grid">
            {paths.map((path) => (
              <article key={path.title}>
                <span className="eyebrow">{path.code}</span>
                <h3>{path.title}</h3>
                <p>{path.detail}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
      <footer className="public-footer">
        <span>Sahaksh League · Compete · Improve · Elevate</span>
        <div className="footer-links">
          <Link to="/register">Join</Link>
          <Link to="/login">Sign in</Link>
        </div>
      </footer>
    </div>
  );
}
