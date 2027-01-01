import { Instagram, Linkedin } from "lucide-react";

const links = [
  { label: "Instagram", href: "https://www.instagram.com/sahaksh_league/", icon: Instagram },
  { label: "LinkedIn", href: "https://www.linkedin.com/company/sahaksh-league", icon: Linkedin },
];

export function SahakshSocialLinks() {
  return (
    <nav className="sahaksh-social-links" aria-label="Sahaksh League social media">
      <span>Follow Sahaksh League</span>
      {links.map(({ label, href, icon: Icon }) => (
        <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={`Sahaksh League on ${label}`}>
          <Icon size={16} aria-hidden="true" />
          {label}
        </a>
      ))}
    </nav>
  );
}
