import { useState } from "react";
import { Button, Panel } from "../../components/ui";
import { useUpdateEvent } from "../../features/events/hooks";
import type { Event } from "../../types/api";

const idOf = (event: Event) => event.id ?? event._id ?? "";
const localTime = (value?: string) => value ? new Date(value).toISOString().slice(0, 16) : "";
export function RegistrationWindowSettings({ events }: { events: Event[] }) {
  const update = useUpdateEvent(); const [eventId, setEventId] = useState(""); const [start, setStart] = useState(""); const [end, setEnd] = useState("");
  const select = (id: string) => { setEventId(id); const event = events.find((item) => idOf(item) === id); setStart(localTime(event?.registrationStart)); setEnd(localTime(event?.registrationEnd)); };
  return <Panel title="Participant registration window" eyebrow="Owner enrollment control" className="registration-window"><p className="muted">Organization Admins can register participants only while this window is open and the organization has been approved for the event.</p><form className="form-grid cols-3" onSubmit={(event) => { event.preventDefault(); update.mutate({ eventId, payload: { registrationStart: start, registrationEnd: end } }); }}><label>Event<select value={eventId} onChange={(event) => select(event.target.value)} required><option value="">Select event</option>{events.map((event) => <option key={idOf(event)} value={idOf(event)}>{event.name}</option>)}</select></label><label>Registration opens<input type="datetime-local" value={start} onChange={(event) => setStart(event.target.value)} required /></label><label>Registration closes<input type="datetime-local" value={end} onChange={(event) => setEnd(event.target.value)} required /></label>{update.error && <p className="field-error" role="alert">{(update.error as { message?: string }).message ?? "Unable to update the registration window."}</p>}{update.isSuccess && <p className="success-message" role="status">Registration window saved.</p>}<Button disabled={!eventId || update.isPending}>{update.isPending ? "Saving…" : "Open registration window"}</Button></form></Panel>;
}
