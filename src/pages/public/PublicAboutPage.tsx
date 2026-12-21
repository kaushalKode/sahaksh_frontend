import { ArrowRight, QrCode, Trophy } from "../../components/LeagueIcons";
import { Link } from "react-router-dom";
import heroAthletesImg from "../../assets/anime-athletes-gymwear.jpg";
import sahakshLogo from "../../assets/sahaksh-league-logo.png";
import { PublicLayout } from "../../components/PublicLayout";
import { SahakshBrandSections } from "../../components/SahakshBrandSections";
import { aboutContent, sahakshBrand } from "../../content/sahakshContent";

export default function PublicAboutPage() {
  return (
    <PublicLayout>
      <section className="hero-showcase" aria-labelledby="about-hero-heading">
        <img src={heroAthletesImg} alt="" className="hero-showcase-bg" aria-hidden="true" />
        <div className="public-hero">
          <div className="public-hero-copy">
            <div className="presenter-lockup">
              <span>Presented by</span>
              <strong>{sahakshBrand.presentedBy}</strong>
            </div>
            <p className="eyebrow">{aboutContent.hero.eyebrow}</p>
            <h1 id="about-hero-heading">{aboutContent.hero.heading}</h1>
            <p>{aboutContent.hero.subheading}</p>
            <div className="hero-ambition-line">
              <span>{sahakshBrand.taglineSlash}</span>
              <span aria-hidden="true">·</span>
              <strong>{sahakshBrand.ambitionLine}</strong>
            </div>
            <div className="hero-actions">
              <Link className="button" to="/">
                <Trophy size={16} aria-hidden="true" /> Find Local Fitness Events
              </Link>
              <Link className="button secondary" to="/join">
                <QrCode size={16} aria-hidden="true" /> Join with Your Gym Code <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <aside className="hero-board" aria-label="Brand positioning">
            <p className="eyebrow">Everyday passion, shared locally</p>
            <div className="event-link-title">
              <strong>{sahakshBrand.taglineSlash}</strong>
              <Link className="event-link-logo" to="/" aria-label="Sahaksh League home">
                <img src={sahakshLogo} alt="Sahaksh League" />
              </Link>
            </div>
            <p className="muted" style={{ marginBottom: 16 }}>
              {sahakshBrand.positioning}
            </p>
            <div className="hero-actions" style={{ marginTop: 0 }}>
              <a className="button secondary" href="#vision-mission">
                Vision &amp; Mission
              </a>
              <a className="button secondary" href="#journey">
                Our Local Focus
              </a>
            </div>
            <div className="legal-inline-links" style={{ marginTop: 14 }}>
              <Link to="/terms">Terms &amp; Conditions</Link>
              <span aria-hidden="true">·</span>
              <Link to="/privacy">Privacy Policy</Link>
            </div>
          </aside>
        </div>
      </section>

      <SahakshBrandSections includeEventsLink={false} />
    </PublicLayout>
  );
}
