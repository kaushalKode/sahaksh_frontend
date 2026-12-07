import {
  ArrowRight,
  Award,
  BarChart3,
  Briefcase,
  Building2,
  CheckCircle2,
  Compass,
  DoorOpen,
  Dumbbell,
  Eye,
  Flame,
  Globe2,
  GraduationCap,
  Handshake,
  HeartHandshake,
  Layers,
  Mail,
  MapPinned,
  Network,
  QrCode,
  Rocket,
  ShieldCheck,
  Sparkles,
  Store,
  Target,
  TrendingUp,
  Trophy,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import arenaFloorImg from "../assets/arena-floor.jpg";
import communityCoachingImg from "../assets/community-coaching.jpg";
import { StatusBadge } from "./ui";
import { aboutContent, sahakshBrand, type PillarItem } from "../content/sahakshContent";

const valueIcons = {
  access: DoorOpen,
  community: Users,
  progress: TrendingUp,
  "fair-play": ShieldCheck,
  opportunity: Briefcase,
  "local-roots": MapPinned,
} as const;

const pillarIcons: Record<PillarItem["id"], typeof Trophy> = {
  compete: Trophy,
  connect: Network,
  discover: Compass,
  develop: GraduationCap,
  grow: Rocket,
};

const stakeholderIcons = {
  athletes: Award,
  beginners: Sparkles,
  gyms: Dumbbell,
  coaches: HeartHandshake,
  aspiring: GraduationCap,
  sponsors: Store,
  families: Users,
} as const;

const commitmentIcons = {
  trust: ShieldCheck,
  meaningful: Award,
  "door-open": DoorOpen,
  partners: Handshake,
  measure: BarChart3,
} as const;

export function SahakshBrandSections({ includeEventsLink = true }: { includeEventsLink?: boolean }) {
  return (
    <>
      {/* 1. About Sahaksh League */}
      <section className="content-section" id="about" aria-labelledby="about-heading">
        <div className="section-header-row">
          <div>
            <p className="eyebrow">{aboutContent.about.eyebrow}</p>
            <h2 id="about-heading" className="content-section-title">
              {aboutContent.about.heading}
            </h2>
          </div>
          <span className="tagline-strip">
            <span>{sahakshBrand.tagline}</span>
          </span>
        </div>

        <div className="about-band">
          <div className="about-story-card">
            <Dumbbell className="card-bg-icon" aria-hidden="true" />
            {aboutContent.about.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>

          <figure className="about-photo-frame" style={{ margin: 0 }}>
            <img
              src={communityCoachingImg}
              alt="Coach mentoring an athlete during strength training in a local gym"
              loading="lazy"
            />
            <figcaption className="about-photo-caption">
              <span>Local Community First</span>
              <strong>Gyms, coaches &amp; everyday athletes growing on one floor.</strong>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* 2 & 3. Prominent Vision & Mission */}
      <section className="content-section" id="vision-mission" aria-labelledby="vm-heading">
        <div className="section-header-row">
          <div>
            <p className="eyebrow">02 · Direction &amp; Purpose</p>
            <h2 id="vm-heading" className="content-section-title">
              Vision &amp; Mission
            </h2>
          </div>
        </div>

        <div className="vision-mission-grid">
          <article className="vm-card">
            <Eye className="card-bg-icon" aria-hidden="true" />
            <div className="icon-badge">
              <Eye size={22} aria-hidden="true" />
            </div>
            <p className="eyebrow">{aboutContent.vision.eyebrow}</p>
            <h3>{aboutContent.vision.title}</h3>
            <p>{aboutContent.vision.content}</p>
          </article>

          <article className="vm-card vm-mission">
            <Target className="card-bg-icon" aria-hidden="true" />
            <div className="icon-badge red">
              <Target size={22} aria-hidden="true" />
            </div>
            <p className="eyebrow">{aboutContent.mission.eyebrow}</p>
            <h3>{aboutContent.mission.title}</h3>
            <p>{aboutContent.mission.content}</p>
          </article>
        </div>
      </section>

      {/* 4. Core Purpose — Why We Exist */}
      <section className="content-section" aria-labelledby="purpose-heading">
        <div className="purpose-band">
          <div className="purpose-band-copy">
            <p className="eyebrow">{aboutContent.corePurpose.eyebrow}</p>
            <h3 id="purpose-heading">{aboutContent.corePurpose.heading}</h3>
            <p>{aboutContent.corePurpose.content}</p>
          </div>
          <div className="icon-badge" style={{ width: 58, height: 58 }}>
            <Flame size={28} aria-hidden="true" />
          </div>
        </div>
      </section>

      {/* 5. What We Stand For — Six Value Cards */}
      <section className="content-section" id="values" aria-labelledby="values-heading">
        <div className="section-header-row">
          <div>
            <p className="eyebrow">{aboutContent.values.eyebrow}</p>
            <h2 id="values-heading" className="content-section-title">
              {aboutContent.values.heading}
            </h2>
          </div>
        </div>

        <div className="values-grid">
          {aboutContent.values.items.map((item) => {
            const Icon = valueIcons[item.id as keyof typeof valueIcons] ?? ShieldCheck;
            return (
              <article className="value-card" key={item.id}>
                <Icon className="card-bg-icon" aria-hidden="true" />
                <div className="value-card-top">
                  <div className="icon-badge">
                    <Icon size={20} aria-hidden="true" />
                  </div>
                  <span className="value-num">{item.number}</span>
                </div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            );
          })}
        </div>
      </section>

      {/* 6. Five Pillars of the Sahaksh Platform */}
      <section className="content-section" id="pillars" aria-labelledby="pillars-heading">
        <div className="section-header-row">
          <div>
            <p className="eyebrow">{aboutContent.pillars.eyebrow}</p>
            <h2 id="pillars-heading" className="content-section-title">
              {aboutContent.pillars.heading}
            </h2>
          </div>
          <StatusBadge tone="info">
            <Layers size={12} aria-hidden="true" /> 5 Core Pillars
          </StatusBadge>
        </div>

        <div className="pillars-grid">
          {aboutContent.pillars.items.map((pillar) => {
            const Icon = pillarIcons[pillar.id];
            return (
              <article className="pillar-card" key={pillar.id}>
                <Icon className="card-bg-icon" aria-hidden="true" />
                <div className="icon-badge red">
                  <Icon size={20} aria-hidden="true" />
                </div>
                <h3>{pillar.title}</h3>
                <p>{pillar.description}</p>
              </article>
            );
          })}
        </div>
      </section>

      {/* 7. Our Journey — Local to National */}
      <section className="content-section" id="journey" aria-labelledby="journey-heading">
        <div className="section-header-row">
          <div>
            <p className="eyebrow">{aboutContent.journey.eyebrow}</p>
            <h2 id="journey-heading" className="content-section-title">
              {aboutContent.journey.heading}
            </h2>
            <p className="section-subtitle">{aboutContent.journey.subheading}</p>
          </div>
          <span className="tagline-strip">
            <Globe2 size={14} aria-hidden="true" /> <span>{sahakshBrand.ambitionLine}</span>
          </span>
        </div>

        <div className="journey-grid">
          {aboutContent.journey.stages.map((stage, idx) => {
            const StageIcon = idx === 0 ? MapPinned : idx === 1 ? Building2 : idx === 2 ? Trophy : Globe2;
            const badgeTone = idx === 0 ? "success" : idx === 1 ? "info" : idx === 2 ? "warning" : "live";
            return (
              <article className={`journey-stage stage-${idx} ${stage.current ? "is-current" : ""}`} key={stage.stage}>
                <StageIcon className="card-bg-icon" aria-hidden="true" />
                <div className="journey-node-row">
                  <span className={`journey-node ${stage.current ? "is-current" : ""}`}>{stage.stepNumber}</span>
                  <span className="journey-track-line" aria-hidden="true" />
                  <StatusBadge tone={badgeTone}>{stage.badgeLabel}</StatusBadge>
                </div>
                <span className="journey-stage-code">{stage.subtitle}</span>
                <h3>{stage.title}</h3>
                <p>{stage.story}</p>
                <ul className="journey-details-list">
                  {stage.details.map((detail) => (
                    <li key={detail}>
                      <CheckCircle2 size={14} aria-hidden="true" />
                      <span>{detail}</span>
                    </li>
                  ))}
                </ul>
                <p className="journey-highlight">{stage.highlight}</p>
              </article>
            );
          })}
        </div>

        <p className="journey-public-note" role="note">
          <Sparkles size={14} aria-hidden="true" />
          <span>{aboutContent.journey.disclaimer}</span>
        </p>
      </section>

      {/* 8. Who We Bring Together */}
      <section className="content-section" id="community" aria-labelledby="community-heading">
        <div className="section-header-row">
          <div>
            <p className="eyebrow">{aboutContent.stakeholders.eyebrow}</p>
            <h2 id="community-heading" className="content-section-title">
              {aboutContent.stakeholders.heading}
            </h2>
          </div>
        </div>

        <div className="stakeholders-grid">
          {aboutContent.stakeholders.items.map((group) => {
            const Icon = stakeholderIcons[group.id as keyof typeof stakeholderIcons] ?? Users;
            return (
              <article className="stakeholder-card" key={group.id}>
                <Icon className="card-bg-icon" aria-hidden="true" />
                <div className="icon-badge">
                  <Icon size={20} aria-hidden="true" />
                </div>
                <h3>{group.title}</h3>
                <p>{group.description}</p>
                {group.note && <p className="stakeholder-note">{group.note}</p>}
              </article>
            );
          })}
        </div>
      </section>

      {/* 9. Our Commitments */}
      <section className="content-section" id="commitments" aria-labelledby="commitments-heading">
        <div className="section-header-row">
          <div>
            <p className="eyebrow">{aboutContent.commitments.eyebrow}</p>
            <h2 id="commitments-heading" className="content-section-title">
              {aboutContent.commitments.heading}
            </h2>
          </div>
        </div>

        <div className="commitments-grid">
          {aboutContent.commitments.items.map((commitment, idx) => {
            const Icon = commitmentIcons[commitment.id as keyof typeof commitmentIcons] ?? ShieldCheck;
            return (
              <article className={`commitment-card commitment-${idx}`} key={commitment.id}>
                <Icon className="card-bg-icon" aria-hidden="true" />
                <div className="row-actions" style={{ justifyContent: "flex-start" }}>
                  <Icon className="commitment-lead-icon" size={17} aria-hidden="true" />
                  <h3>{commitment.title}</h3>
                </div>
                <p>{commitment.description}</p>
              </article>
            );
          })}
        </div>
      </section>

      {/* 10. Manifesto & Closing CTA */}
      <section className="manifesto-section" id="manifesto" aria-labelledby="manifesto-heading">
        <img src={arenaFloorImg} alt="" className="manifesto-bg" aria-hidden="true" />
        <div className="manifesto-inner">
          <div className="presenter-lockup">
            <span>Presented by</span>
            <strong>{sahakshBrand.presentedBy}</strong>
          </div>
          <p className="eyebrow">{aboutContent.manifesto.eyebrow}</p>
          <h2 id="manifesto-heading">{aboutContent.manifesto.heading}</h2>
          {aboutContent.manifesto.paragraphs.map((p) => (
            <p key={p}>{p}</p>
          ))}

          <div className="manifesto-actions">
            {includeEventsLink ? (
              <a className="button" href="#events">
                <Trophy size={15} aria-hidden="true" /> Explore Events
              </a>
            ) : (
              <Link className="button" to="/#events">
                <Trophy size={15} aria-hidden="true" /> Explore Events
              </Link>
            )}
            <Link className="button secondary" to="/join">
              <QrCode size={15} aria-hidden="true" /> Join via Gym Code
            </Link>
            <Link className="button secondary" to="/register">
              <Building2 size={15} aria-hidden="true" /> Create Account
            </Link>
            <a className="button secondary" href={`mailto:${sahakshBrand.contactEmail}`}>
              <Mail size={15} aria-hidden="true" /> {sahakshBrand.contactEmail} <ArrowRight size={14} aria-hidden="true" />
            </a>
          </div>

          <div className="legal-inline-links">
            <span>League Policies:</span>
            <Link to="/terms">Terms &amp; Conditions</Link>
            <span aria-hidden="true">·</span>
            <Link to="/privacy">Privacy Policy</Link>
          </div>
        </div>
      </section>
    </>
  );
}
