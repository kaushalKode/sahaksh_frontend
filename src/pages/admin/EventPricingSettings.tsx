import { useState } from "react";
import { Button, Panel, StatusBadge } from "../../components/ui";
import { useCreateEventPricing, useEventPricing } from "../../features/events/hooks";
import type { Event, EventPricing, EventPricingInput } from "../../types/api";

const idOf = (item: { id?: string; _id?: string }) => item.id ?? item._id ?? "";
const standardPrices: Array<{ label: string; detail: string; value: EventPricingInput }> = [
  { label: "Event registration", detail: "First competition included", value: { chargeType: "EVENT_REGISTRATION", amount: 499, currency: "INR" } },
  { label: "Additional competition", detail: "Each competition after the first", value: { chargeType: "COMPETITION_ENTRY", amount: 199, currency: "INR" } },
  { label: "Visitor ticket", detail: "Per visitor", value: { chargeType: "TICKET", amount: 299, currency: "INR" } },
];

export function EventPricingSettings({ events }: { events: Event[] }) {
  const [eventId, setEventId] = useState("");
  const [amounts, setAmounts] = useState<Record<EventPricing["chargeType"], number>>({ EVENT_REGISTRATION: 499, COMPETITION_ENTRY: 199, TICKET: 299, OTHER: 0 });
  const pricing = useEventPricing(eventId); const create = useCreateEventPricing();
  const configured = new Set(pricing.data?.filter((price) => price.status !== "INACTIVE").map((price) => price.chargeType));
  const save = (price: EventPricingInput) => create.mutate({ eventId, payload: { ...price, amount: amounts[price.chargeType] } });

  return <Panel title="Participant & visitor pricing" eyebrow="Owner-only payment configuration" className="event-pricing"><p className="muted">Configure these prices before an Organization Admin can register a participant. The first selected competition uses the event-registration amount; each additional competition uses the competition-entry amount.</p><label>Event<select value={eventId} onChange={(event) => setEventId(event.target.value)}><option value="">Select event</option>{events.map((event) => <option key={idOf(event)} value={idOf(event)}>{event.name}</option>)}</select></label><div className="pricing-list">{pricing.isLoading && <p className="muted">Loading prices...</p>}{standardPrices.map((price) => { const exists = configured.has(price.value.chargeType); return <div className="pricing-row" key={price.value.chargeType}><div><b>{price.label}</b><small>{price.detail}</small></div><label>Amount (INR)<input type="number" min="0" value={amounts[price.value.chargeType]} onChange={(event) => setAmounts((current) => ({ ...current, [price.value.chargeType]: Number(event.target.value) }))} disabled={exists} /></label><div className="pricing-action">{exists ? <StatusBadge tone="success">Configured</StatusBadge> : <Button disabled={!eventId || create.isPending} onClick={() => save(price.value)}>{create.isPending ? "Saving..." : "Create price"}</Button>}</div></div>; })}</div>{create.error && <p className="field-error" role="alert">{(create.error as { message?: string }).message ?? "Unable to create this price."}</p>}</Panel>;
}
