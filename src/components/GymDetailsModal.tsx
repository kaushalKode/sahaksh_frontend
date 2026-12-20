import { MapPin } from "lucide-react";
import { Avatar, Modal, StatusBadge } from "./ui";
import { PublicSocialLinks } from "./PublicSocialLinks";

type Gym = { name: string; logoUrl?: string | null };
type Organization = Gym & { contactEmail?: string | null; contactPhone?: string | null; admin?: { name?: string | null; email?: string | null; phone?: string | null } | null; facebookUrl?: string | null; instagramUrl?: string | null; whatsappNumber?: string | null; googleMapsUrl?: string | null; address?: string | null };
type CategoryRanking = { name: string; participants: number; bestRank: number | null; medals: number };

export function GymDetailsModal({ open, onClose, gym, organization, ranking, participants, competitions, medals, gold, silver, bronze, categoryRankings }: { open: boolean; onClose: () => void; gym: Gym | null; organization?: Organization | null; ranking?: number | null; participants?: number; competitions?: number; medals?: number; gold?: number; silver?: number; bronze?: number; categoryRankings?: CategoryRanking[] }) {
  if (!gym) return null;
  const mapUrl = organization?.googleMapsUrl?.includes("/embed") ? organization.googleMapsUrl : organization?.address ? `https://www.google.com/maps?q=${encodeURIComponent(organization.address)}&output=embed` : null;
  return <Modal open={open} onClose={onClose} title="Gym Details" eyebrow="Sahaksh League · Organization profile" size="lg">
    <div className="modal-section-card"><div className="modal-profile-hero"><Avatar src={gym.logoUrl ?? organization?.logoUrl} name={gym.name} size="xl" /><div className="modal-profile-meta"><StatusBadge tone="info">GYM / ORGANIZATION</StatusBadge><h3>{gym.name}</h3><p className="gym-modal-admin">Admin: <strong>{organization?.admin?.name ?? "Not publicly listed"}</strong></p><p className="gym-modal-contact">{organization?.admin?.email ?? organization?.contactEmail ?? organization?.admin?.phone ?? organization?.contactPhone ?? "Contact details not publicly listed"}</p><PublicSocialLinks {...organization} /></div></div></div>
    <div className="detail-kv-grid gym-modal-stat-grid"><div className="detail-kv"><span>Overall ranking</span><strong>#{ranking || "—"}</strong></div><div className="detail-kv"><span>Competitions</span><strong>{competitions ?? "—"}</strong></div><div className="detail-kv"><span>Participants</span><strong>{participants ?? "—"}</strong></div><div className="detail-kv"><span>Total medals</span><strong>{medals ?? "—"}</strong></div><div className="detail-kv"><span>Gold</span><strong>{gold ?? "—"}</strong></div><div className="detail-kv"><span>Silver</span><strong>{silver ?? "—"}</strong></div><div className="detail-kv"><span>Bronze</span><strong>{bronze ?? "—"}</strong></div></div>
    <div className="modal-section-card"><div className="panel-heading"><div><p className="eyebrow">Category-wise performance</p><h4>Rankings</h4></div></div>{categoryRankings?.length ? <div className="gym-category-ranking-list">{categoryRankings.map((category) => <div className="gym-category-ranking" key={category.name}><strong>{category.name}</strong><span>{category.bestRank ? `Best rank #${category.bestRank}` : "Rank pending"} · {category.participants} participant{category.participants === 1 ? "" : "s"}</span><small>{category.medals} medal{category.medals === 1 ? "" : "s"}</small></div>)}</div> : <p className="muted">Category rankings will appear after participants are published.</p>}</div>
    {mapUrl && <div className="gym-modal-map"><iframe src={mapUrl} title={`${gym.name} location`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" /></div>}
    {!mapUrl && organization?.address && <div className="gym-modal-map-fallback"><MapPin size={24} aria-hidden="true" /><p>{organization.address}</p></div>}
  </Modal>;
}
