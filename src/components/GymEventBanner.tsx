import { ArrowRight } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { sahakshBrand } from "../content/sahakshContent";
import sahakshLogo from "../assets/sahaksh-league-logo.png";
import type { Event } from "../types/api";
import { Modal } from "./ui";

export interface GymEventRequest {
  eventId: string;
  eventName: string;
  gymName: string;
  contactName: string;
  phone: string;
  email: string;
  location: string;
  participants: number;
  visitors: number;
  notes: string;
}

export function GymEventBanner({ events, isLoading, isError, open, onOpenChange }: { events: Event[]; isLoading: boolean; isError: boolean; open: boolean; onOpenChange: (open: boolean) => void }) {
  const [message, setMessage] = useState("");
  const availableEvents = events.filter((event) => event.status === "PUBLISHED" || event.status === "LIVE");

  useEffect(() => {
    if (open) setMessage("");
  }, [open]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const selected = availableEvents.find((item) => item.id === data.get("eventId"));
    if (!selected) return;
    const request: GymEventRequest = {
        eventId: selected.id, eventName: selected.name,
        gymName: String(data.get("gymName")).trim(), contactName: String(data.get("contactName")).trim(),
        phone: String(data.get("phone")).trim(), email: String(data.get("email")).trim(),
        location: String(data.get("location")).trim(), participants: Number(data.get("participants")),
        visitors: Number(data.get("visitors")), notes: String(data.get("notes")).trim(),
    };
    const subject = `Gym registration request: ${request.gymName} - ${request.eventName}`;
    const body = [
      `Event: ${request.eventName}`,
      `Gym: ${request.gymName}`,
      `Contact person: ${request.contactName}`,
      `Phone: ${request.phone}`,
      `Email: ${request.email}`,
      `Gym location: ${request.location}`,
      `Estimated participants: ${request.participants}`,
      `Estimated visitors: ${request.visitors}`,
      `Additional details: ${request.notes || "None"}`,
    ].join("\n");
    window.location.href = `mailto:${sahakshBrand.contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setMessage("Your email app should open with your request. Please send the email to complete your request.");
    onOpenChange(false);
  }

  return <>
    <section className="gym-invite-banner" aria-labelledby="gym-invite-title">
      <div className="gym-invite-content">
        <div className="gym-invite-brand"><img src={sahakshLogo} alt="" /><span>SAHAKSH <b>LEAGUE</b><small>FOR GYM OWNERS &amp; ADMINS</small></span></div>
        <h2 id="gym-invite-title">Your gym friends. <em>A local stage.</em></h2>
        <p>Give your members a shared day to look forward to: friendly competition, cheers from friends and connections with nearby gyms.</p>
        <button type="button" className="gym-invite-cta" onClick={() => onOpenChange(true)}>Bring your gym to the event <ArrowRight size={18} aria-hidden="true" /></button>
        <span className="gym-invite-note">Send a request &bull; Our event team will guide you through registration</span>
        {message && <p role="status" className="gym-request-message">{message}</p>}
      </div>
      <div className="gym-exercise-grid" aria-label="Featured competitions">
        <div className="gym-exercise gym-exercise-bench"><span>Bench press</span></div>
        <div className="gym-exercise gym-exercise-deadlift"><span>Deadlift</span></div>
        <div className="gym-exercise gym-exercise-pullups"><span>Pull-ups</span></div>
        <div className="gym-exercise gym-exercise-pushups"><span>Push-ups</span></div>
      </div>
    </section>
    <Modal open={open} onClose={() => onOpenChange(false)} title="Bring your gym to the event" eyebrow="Gym partnership request" size="lg">
      <p className="gym-request-intro">Tell us about your gym and the team you expect to bring. We'll prepare an email for you to send to our event team.</p>
      {isLoading ? <p className="gym-request-help">Loading events...</p> : isError ? <p className="gym-request-help">Events could not be loaded. Please try again later or contact info@sahaksh.com.</p> : availableEvents.length ? <form className="form-grid gym-request-form" onSubmit={submit}>
        <label>Event<select name="eventId" required defaultValue={availableEvents.length === 1 ? availableEvents[0].id : ""}><option value="" disabled>Select an event</option>{availableEvents.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label>Gym name<input name="gymName" required maxLength={120} placeholder="Your gym or club" /></label>
        <label>Contact person<input name="contactName" required maxLength={100} autoComplete="name" placeholder="Your name" /></label>
        <label>Phone number<input name="phone" type="tel" required maxLength={25} autoComplete="tel" placeholder="Phone or WhatsApp number" /></label>
        <label>Email address<input name="email" type="email" required maxLength={254} autoComplete="email" placeholder="you@example.com" /></label>
        <label>Gym location<input name="location" required maxLength={200} placeholder="Area and city" /></label>
        <label>Estimated participants<input name="participants" type="number" min="0" max="100000" step="1" required placeholder="0" /></label>
        <label>Estimated visitors<input name="visitors" type="number" min="0" max="100000" step="1" required placeholder="0" /></label>
        <label>Anything else? <span className="gym-request-optional">Optional</span><textarea name="notes" maxLength={1000} placeholder="Share any questions or details for the event team" /></label>
        <p className="gym-request-help">These are estimates, not final registrations. Fields are required unless marked optional.</p>
        <button type="submit" className="button">Prepare request email <ArrowRight size={16} aria-hidden="true" /></button>
      </form> : <p className="gym-request-help">There are no open events to request right now. Please check back later or contact info@sahaksh.com.</p>}
    </Modal>
  </>;
}
