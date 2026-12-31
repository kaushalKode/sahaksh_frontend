import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button, Panel, StatusBadge } from "../../components/ui";
import { useCreateEventPricing, useEventPricing } from "../../features/events/hooks";
import { eventsApi } from "../../services/api/events";
import type { Event, EventPricing, EventPricingInput } from "../../types/api";
import { formatCurrency } from "../../utils/format";

const idOf = (item: { id?: string; _id?: string }) => item.id ?? item._id ?? "";
const standardPrices: Array<{ label: string; detail: string; value: EventPricingInput }> = [
  { label: "Event registration", detail: "First competition included", value: { chargeType: "EVENT_REGISTRATION", amount: 499, currency: "INR" } },
  { label: "Additional competition", detail: "Each competition after the first", value: { chargeType: "COMPETITION_ENTRY", amount: 199, currency: "INR" } },
  { label: "Visitor ticket", detail: "Per visitor", value: { chargeType: "TICKET", amount: 299, currency: "INR" } },
];

export function EventPricingSettings({ events }: { events: Event[] }) {
  const [eventId, setEventId] = useState("");
  const [amounts, setAmounts] = useState<Record<EventPricing["chargeType"], number>>({ EVENT_REGISTRATION: 499, COMPETITION_ENTRY: 199, COMPETITION_PACKAGE: 0, TICKET: 299, OTHER: 0 });
  const [packageCompetitionIds, setPackageCompetitionIds] = useState<string[]>([]);
  const pricing = useEventPricing(eventId); const create = useCreateEventPricing();
  const eventDetails = useQuery({ queryKey: ["events", eventId, "competitions"], queryFn: ({ signal }) => eventsApi.competitions(eventId, signal), enabled: Boolean(eventId) });
  const configured = new Set(pricing.data?.filter((price) => price.status !== "INACTIVE").map((price) => price.chargeType));
  const save = (price: EventPricingInput) => create.mutate({ eventId, payload: { ...price, amount: amounts[price.chargeType] } });

  return <Panel title="Participant & visitor pricing" eyebrow="Owner-only payment configuration" className="event-pricing"><p className="muted">Configure these prices before an Organization Admin can register a participant. The first selected competition uses the event-registration amount; each additional competition uses the competition-entry amount.</p><label>Event<select value={eventId} onChange={(event) => { setEventId(event.target.value); setPackageCompetitionIds([]); }}><option value="">Select event</option>{events.map((event) => <option key={idOf(event)} value={idOf(event)}>{event.name}</option>)}</select></label><div className="pricing-list">{pricing.isLoading && <p className="muted">Loading prices...</p>}{standardPrices.map((price) => { const exists = configured.has(price.value.chargeType); return <div className="pricing-row" key={price.value.chargeType}><div><b>{price.label}</b><small>{price.detail}</small></div><label>Amount (INR)<input type="number" min="0" value={amounts[price.value.chargeType]} onChange={(event) => setAmounts((current) => ({ ...current, [price.value.chargeType]: Number(event.target.value) }))} disabled={exists} /></label><div className="pricing-action">{exists ? <StatusBadge tone="success">Configured</StatusBadge> : <Button disabled={!eventId || create.isPending} onClick={() => save(price.value)}>{create.isPending ? "Saving..." : "Create price"}</Button>}</div></div>; })}</div>
    <section className="package-pricing"><h3>Competition package price</h3><p className="muted">Set one exact total for a specific competition selection. That total is applied across the selected entries.</p>{eventDetails.isLoading && <p className="muted">Loading competitions...</p>}{!eventId && <p className="muted">Select an event to choose competitions.</p>}<div className="package-competition-list">{eventDetails.data?.map((competition) => { const id = idOf(competition); return <label className="package-competition-option" key={id}><input type="checkbox" checked={packageCompetitionIds.includes(id)} onChange={(e) => setPackageCompetitionIds((current) => e.target.checked ? [...current, id] : current.filter((value) => value !== id))} />{competition.name}</label>; })}</div><div className="package-price-actions"><label>Package total (INR)<input type="number" min="0" value={amounts.COMPETITION_PACKAGE} onChange={(event) => setAmounts((current) => ({ ...current, COMPETITION_PACKAGE: Number(event.target.value) }))} /></label><Button disabled={!eventId || packageCompetitionIds.length === 0 || amounts.COMPETITION_PACKAGE < 0 || create.isPending} onClick={() => create.mutate({ eventId, payload: { chargeType: "COMPETITION_PACKAGE", competitionIds: packageCompetitionIds, amount: amounts.COMPETITION_PACKAGE, currency: "INR" } })}>{create.isPending ? "Saving package..." : "Create package price"}</Button></div>{pricing.data?.filter((price) => price.chargeType === "COMPETITION_PACKAGE").map((price) => <div className="package-saved-row" key={idOf(price)}><strong>{formatCurrency(price.amount, price.currency)}</strong><span>{price.competitionIds?.map((id) => eventDetails.data?.find((competition) => idOf(competition) === id)?.name ?? id).join(" + ") || "Competition selection"}</span><StatusBadge tone="success">Configured</StatusBadge></div>)}</section>
    {create.error && <p className="field-error" role="alert">{(create.error as { message?: string }).message ?? "Unable to create this price."}</p>}</Panel>;
}
