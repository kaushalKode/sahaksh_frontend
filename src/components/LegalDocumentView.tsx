import { ArrowLeft, ChevronRight, FileText, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import type { LegalDocumentData } from "../content/legalContent";
import { PublicLayout } from "./PublicLayout";
import { StatusBadge } from "./ui";

export function LegalDocumentView({
  doc,
  variant,
}: {
  doc: LegalDocumentData;
  variant: "terms" | "privacy";
}) {
  const Icon = variant === "terms" ? FileText : ShieldCheck;
  const siblingTo = variant === "terms" ? "/privacy" : "/terms";
  const siblingLabel = variant === "terms" ? "Privacy Policy" : "Terms & Conditions";

  return (
    <PublicLayout>
      <div className="legal-page">
        <nav className="breadcrumb-nav" aria-label="Breadcrumb">
          <Link to="/">
            <ArrowLeft size={14} aria-hidden="true" /> Home
          </Link>
          <ChevronRight size={14} aria-hidden="true" />
          <Link to="/about">About Us</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <span>{doc.title}</span>
        </nav>

        <header className="legal-hero">
          <div className="legal-hero-copy">
            <div className="row-actions" style={{ justifyContent: "flex-start" }}>
              <div className={`icon-badge ${variant === "terms" ? "red" : ""}`}>
                <Icon size={20} aria-hidden="true" />
              </div>
              <StatusBadge tone="warning">Effective: {doc.effectiveDate}</StatusBadge>
              <StatusBadge tone="info">Last Updated: {doc.lastUpdated}</StatusBadge>
            </div>
            <p className="eyebrow">{doc.eyebrow}</p>
            <h1>{doc.title}</h1>
            <div className="legal-intro">
              {doc.introParagraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </div>

          <aside className="legal-toc" aria-label="Document navigation">
            <p className="eyebrow">Quick Navigation</p>
            <div className="legal-toc-list">
              {doc.sections.map((section) => (
                <a key={section.id} href={`#${section.id}`}>
                  {section.title}
                </a>
              ))}
            </div>
            <div className="legal-toc-switch">
              <Link className="button secondary" to={siblingTo}>
                Read {siblingLabel}
              </Link>
            </div>
          </aside>
        </header>

        <div className="legal-sections">
          {doc.sections.map((section) => (
            <section className="legal-section-card" id={section.id} key={section.id} aria-labelledby={`${section.id}-title`}>
              <h2 id={`${section.id}-title`}>{section.title}</h2>

              {section.paragraphs?.map((p) => (
                <p key={p}>{p}</p>
              ))}

              {section.orderedItems?.length ? (
                <ol className="legal-ordered">
                  {section.orderedItems.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ol>
              ) : null}

              {section.bullets?.length ? (
                <ul className="legal-bullets">
                  {section.bullets.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : null}

              {section.subsections?.length ? (
                <div className="legal-subsections">
                  {section.subsections.map((sub) => (
                    <div className="legal-subsection" key={sub.title}>
                      <h3>{sub.title}</h3>
                      {sub.paragraphs?.map((p) => (
                        <p key={p}>{p}</p>
                      ))}
                      {sub.bullets?.length ? (
                        <ul className="legal-bullets">
                          {sub.bullets.map((b) => (
                            <li key={b}>{b}</li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : null}

              {section.detailsList?.length ? (
                <dl className="legal-details-grid">
                  {section.detailsList.map((entry) => (
                    <div className="detail-kv" key={entry.label}>
                      <dt>{entry.label}</dt>
                      <dd>
                        {entry.href ? (
                          <a
                            href={entry.href}
                            target={entry.href.startsWith("http") ? "_blank" : undefined}
                            rel={entry.href.startsWith("http") ? "noreferrer" : undefined}
                          >
                            {entry.value}
                          </a>
                        ) : (
                          entry.value
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : null}

              {section.callout ? (
                <div className="legal-callout" role="note">
                  {section.callout}
                </div>
              ) : null}
            </section>
          ))}
        </div>
      </div>
    </PublicLayout>
  );
}
