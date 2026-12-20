import { useState } from "react";
import { Button, Panel, StatusBadge } from "../../components/ui";
import { useCompetitions, useCreateCompetition, useUpdateCompetition } from "../../features/events/hooks";
import type { Competition, CompetitionInput, Event } from "../../types/api";

const blank: CompetitionInput = { name: "", slug: "", type: "FITNESS", status: "DRAFT", votingEnabled: false, liveVoteMin: 0, liveVoteMax: 5 };
const idOf = (item: { id?: string; _id?: string }) => item.id ?? item._id ?? "";
const localTime = (value?: string) => value ? new Date(value).toISOString().slice(0, 16) : "";
export function CompetitionSettings({ events }: { events: Event[] }) {
  const [eventId, setEventId] = useState(""); const [form, setForm] = useState<CompetitionInput>(blank); const [editingId, setEditingId] = useState("");
  const competitions = useCompetitions(eventId); const create = useCreateCompetition(); const update = useUpdateCompetition();
  const edit = (competition: Competition) => { setEditingId(idOf(competition)); setForm({ name: competition.name, slug: competition.slug ?? "", type: competition.type, rules: competition.rules, status: competition.status, votingEnabled: competition.votingEnabled ?? false, preVoteOpenAt: localTime(competition.preVoteOpenAt), preVoteCloseAt: localTime(competition.preVoteCloseAt), liveVoteOpenAt: localTime(competition.liveVoteOpenAt), liveVoteCloseAt: localTime(competition.liveVoteCloseAt), liveVoteMin: competition.liveVoteMin ?? 0, liveVoteMax: competition.liveVoteMax ?? 5 }); };
  const set = <K extends keyof CompetitionInput>(key: K, value: CompetitionInput[K]) => setForm((current) => ({ ...current, [key]: value }));
  const save = (event: React.FormEvent) => { event.preventDefault(); if (editingId) update.mutate({ eventId, competitionId: editingId, payload: form }); else create.mutate({ eventId, payload: form }, { onSuccess: () => setForm(blank) }); };
  return (
    <Panel title="Competition configuration" eyebrow="Owner event operations" className="competition-settings">
      <p className="muted">Configure disciplines, schedules, and separated pre-event support/live audience voting windows.</p>
      <div className="competition-grid">
        <form className="form-grid" onSubmit={save}>
          <label>Event<select value={eventId} onChange={(event) => { setEventId(event.target.value); setEditingId(""); setForm(blank); }} required><option value="">Select event</option>{events.map((event) => <option key={idOf(event)} value={idOf(event)}>{event.name}</option>)}</select></label>
          <label>Competition name<input value={form.name} onChange={(event) => set("name", event.target.value)} required /></label>
          <label>Public name<input value={form.slug ?? ""} onChange={(event) => set("slug", event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} required /></label>
          <label>Type<input value={form.type} onChange={(event) => set("type", event.target.value)} required /></label>
          <label>Status<select value={form.status ?? "DRAFT"} onChange={(event) => set("status", event.target.value)}><option value="DRAFT">Draft</option><option value="OPEN">Open</option><option value="LIVE">Live</option><option value="CLOSED">Closed</option><option value="CANCELLED">Cancelled</option></select></label>
          <label className="checkbox-label"><input type="checkbox" checked={form.votingEnabled ?? false} onChange={(event) => set("votingEnabled", event.target.checked)} /> Enable audience voting</label>
          {form.votingEnabled && <>
            <label>Pre-event support opens<input type="datetime-local" value={form.preVoteOpenAt ?? ""} onChange={(event) => set("preVoteOpenAt", event.target.value)} /></label>
            <label>Pre-event support closes<input type="datetime-local" value={form.preVoteCloseAt ?? ""} onChange={(event) => set("preVoteCloseAt", event.target.value)} /></label>
            <label>Live voting opens<input type="datetime-local" value={form.liveVoteOpenAt ?? ""} onChange={(event) => set("liveVoteOpenAt", event.target.value)} /></label>
            <label>Live voting closes<input type="datetime-local" value={form.liveVoteCloseAt ?? ""} onChange={(event) => set("liveVoteCloseAt", event.target.value)} /></label>
            <label>Live score minimum<input type="number" min="0" max="5" value={form.liveVoteMin ?? 0} onChange={(event) => set("liveVoteMin", Number(event.target.value))} /></label>
            <label>Live score maximum<input type="number" min="0" max="5" value={form.liveVoteMax ?? 5} onChange={(event) => set("liveVoteMax", Number(event.target.value))} /></label>
          </>}
          <label>Rules<textarea value={form.rules ?? ""} onChange={(event) => set("rules", event.target.value)} /></label>
          {(create.error || update.error) && <p className="field-error" role="alert">{((create.error ?? update.error) as { message?: string }).message ?? "Unable to save this competition."}</p>}
          <div className="form-actions">
            <Button disabled={!eventId || create.isPending || update.isPending}>{create.isPending || update.isPending ? "Saving…" : editingId ? "Save competition" : "Create competition"}</Button>
            {editingId && <Button type="button" className="secondary" onClick={() => { setEditingId(""); setForm(blank); }}>Cancel edit</Button>}
          </div>
        </form>
        <div className="competition-list" aria-label="Configured competitions">
          {!eventId && <p className="muted competition-empty">Select an event to inspect or edit its competitions.</p>}
          {competitions.isLoading && <p className="muted">Loading competitions…</p>}
          {competitions.data?.map((competition) => {
            const compId = idOf(competition);
            const active = editingId === compId;
            return (
              <button
                type="button"
                className={`competition-row ${active ? "active" : ""}`.trim()}
                aria-pressed={active}
                key={compId}
                onClick={() => edit(competition)}
              >
                <span>
                  <b>{competition.name}</b>
                  <small>{competition.type} · {competition.votingEnabled ? "Voting enabled" : "Official scoring"}</small>
                </span>
                <StatusBadge tone={competition.status === "LIVE" ? "live" : "neutral"}>{competition.status}</StatusBadge>
              </button>
            );
          })}
          {eventId && !competitions.isLoading && !competitions.data?.length && <p className="muted competition-empty">No competitions configured for this event.</p>}
        </div>
      </div>
    </Panel>
  );
}
