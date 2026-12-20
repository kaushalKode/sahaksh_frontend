import { Facebook, Instagram, MapPin, MessageCircle } from "lucide-react";

type SocialLinksProps = {
  facebookUrl?: string | null;
  instagramUrl?: string | null;
  whatsappNumber?: string | null;
  googleMapsUrl?: string | null;
  address?: string | null;
};

export function PublicSocialLinks({ facebookUrl, instagramUrl, whatsappNumber, googleMapsUrl, address }: SocialLinksProps) {
  const whatsappHref = whatsappNumber ? `https://wa.me/${whatsappNumber.replace(/[^\d]/g, "")}` : "";
  const links = [
    facebookUrl && { href: facebookUrl, label: "Facebook", icon: <Facebook size={16} aria-hidden="true" /> },
    instagramUrl && { href: instagramUrl, label: "Instagram", icon: <Instagram size={16} aria-hidden="true" /> },
    whatsappHref && { href: whatsappHref, label: "WhatsApp", icon: <MessageCircle size={16} aria-hidden="true" /> },
    googleMapsUrl && { href: googleMapsUrl, label: "Google Maps", icon: <MapPin size={16} aria-hidden="true" /> },
  ].filter(Boolean) as Array<{ href: string; label: string; icon: React.ReactNode }>;
  if (!links.length && !address) return null;
  return <div className="public-social-links" aria-label="Public contact links">
    {links.map((link) => <a key={link.label} className="public-social-link" href={link.href} target="_blank" rel="noreferrer" aria-label={link.label} title={link.label}>{link.icon}<span>{link.label}</span></a>)}
    {address && <span className="public-social-address"><MapPin size={16} aria-hidden="true" />{address}</span>}
  </div>;
}
