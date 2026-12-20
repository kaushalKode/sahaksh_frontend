import { Download, Pencil, Plus, RefreshCw, Trash2, Upload, X } from "lucide-react";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Panel, StatusBadge } from "../../components/ui";
import { useUiStore } from "../../app/store/uiStore";
import { useEvents } from "../../features/events/hooks";
import { isOwner } from "../../features/auth/permissions";
import { useAuth } from "../../features/auth/AuthProvider";
import { eventsApi } from "../../services/api/events";
import { operationsApi, type EventTask, type Sponsor, type Transaction } from "../../services/api/operations";
import { eventDayApi } from "../../services/api/eventDay";
import { asRecord, errorMessage, formatCurrency, formatDateTime, idOf } from "../../utils/format";

type SponsorForm = {
  name: string;
  logoUrl: string;
  contact: string;
  url: string;
  contactPerson: string;
  instagramUrl: string;
  youtubeUrl: string;
  facebookUrl: string;
};

const emptySponsor: SponsorForm = {
  name: "",
  logoUrl: "",
  contact: "",
  url: "",
  contactPerson: "",
  instagramUrl: "",
  youtubeUrl: "",
  facebookUrl: "",
};

const textValue = (value: unknown, fallback = "—"): string => {
  if (value === null || value === undefined || value === "") return fallback;
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return String(value);
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    return textValue(record.name ?? record.displayName ?? record.email ?? record.id ?? record._id, fallback);
  }
  return fallback;
};

const numericValue = (value: unknown): number | undefined => {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
};

const moneyValue = (value: unknown, currency = "INR"): string => {
  const amount = numericValue(value);
  return amount === undefined ? textValue(value) : formatCurrency(amount, currency);
};

const dateValue = (value: unknown): string => typeof value === "string" ? formatDateTime(value) : "—";

const recordList = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value) ? value.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object")) : [];

export default function OperationsPage() {
  const { session } = useAuth();
  const owner = isOwner(session ?? undefined);
  const { activeEventId } = useUiStore();
  const events = useEvents();
  const eventId = activeEventId ?? idOf(events.data?.[0]);
  const queryClient = useQueryClient();

  const [task, setTask] = useState("");
  const [assignee, setAssignee] = useState("");
  const [user, setUser] = useState({ name: "", email: "", phone: "", password: "", roleCode: "EVENT_ADMIN" });
  const [sponsor, setSponsor] = useState<SponsorForm>(emptySponsor);
  const [editingSponsorId, setEditingSponsorId] = useState("");
  const [sponsorFile, setSponsorFile] = useState<File | null>(null);
  const [sponsorFileInputKey, setSponsorFileInputKey] = useState(0);

  const tasks = useQuery({ queryKey: ["tasks", eventId], queryFn: ({ signal }) => operationsApi.tasks(eventId!, undefined, signal), enabled: Boolean(eventId) });
  const admins = useQuery({ queryKey: ["event-admins", eventId, session?.user.id], queryFn: ({ signal }) => eventDayApi.admins(eventId!, signal), enabled: owner && Boolean(eventId) });
  const transactions = useQuery({ queryKey: ["transactions"], queryFn: ({ signal }) => operationsApi.transactions(undefined, signal), enabled: owner });
  const sponsors = useQuery({ queryKey: ["sponsors"], queryFn: ({ signal }) => operationsApi.sponsors(signal), enabled: owner });

  const addTask = useMutation({
    mutationFn: () => operationsApi.createTask(eventId!, { title: task, assignedTo: assignee || undefined }),
    onSuccess: () => { setTask(""); setAssignee(""); queryClient.invalidateQueries({ queryKey: ["tasks", eventId] }); },
  });
  const updateTask = useMutation({
    mutationFn: ({ id, status }: { id: string; status: EventTask["status"] }) => operationsApi.updateTask(id, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["tasks", eventId] }),
  });
  const saveSponsor = useMutation({
    mutationFn: async () => {
      let logoUrl = sponsor.logoUrl.trim() || undefined;
      if (sponsorFile) {
        if (!eventId) throw new Error("Select an active event before uploading a sponsor image.");
        const uploaded = await eventsApi.uploadEventMedia(eventId, sponsorFile, { title: `Sponsor logo - ${sponsor.name.trim()}`, visibility: "PRIVATE" });
        logoUrl = uploaded.url;
      }
      const payload: Omit<Sponsor, "id" | "_id"> = { ...sponsor, name: sponsor.name.trim(), logoUrl };
      return editingSponsorId ? operationsApi.updateSponsor(editingSponsorId, payload) : operationsApi.createSponsor(payload);
    },
    onSuccess: () => {
      setSponsor(emptySponsor);
      setEditingSponsorId("");
      setSponsorFile(null);
      setSponsorFileInputKey((value) => value + 1);
      queryClient.invalidateQueries({ queryKey: ["sponsors"] });
    },
  });
  const deleteSponsor = useMutation({
    mutationFn: (id: string) => operationsApi.deleteSponsor(id),
    onSuccess: (_data, id) => {
      if (editingSponsorId === id) {
        setSponsor(emptySponsor);
        setEditingSponsorId("");
        setSponsorFile(null);
        setSponsorFileInputKey((value) => value + 1);
      }
      queryClient.invalidateQueries({ queryKey: ["sponsors"] });
    },
  });
  const createUser = useMutation({
    mutationFn: () => operationsApi.createUser({ ...user, scopeType: user.roleCode === "EVENT_ADMIN" ? "EVENT" : "GLOBAL", scopeId: user.roleCode === "EVENT_ADMIN" ? eventId : undefined }),
    onSuccess: () => setUser({ name: "", email: "", phone: "", password: "", roleCode: "EVENT_ADMIN" }),
  });

  const resetSponsorForm = () => {
    setSponsor(emptySponsor);
    setEditingSponsorId("");
    setSponsorFile(null);
    setSponsorFileInputKey((value) => value + 1);
  };
  const editSponsor = (item: Sponsor) => {
    setEditingSponsorId(idOf(item));
    setSponsor({ name: item.name ?? "", logoUrl: item.logoUrl ?? "", contact: item.contact ?? "", url: item.url ?? "", contactPerson: item.contactPerson ?? "", instagramUrl: item.instagramUrl ?? "", youtubeUrl: item.youtubeUrl ?? "", facebookUrl: item.facebookUrl ?? "" });
    setSponsorFile(null);
    setSponsorFileInputKey((value) => value + 1);
  };
  const deleteSponsorWithConfirmation = (item: Sponsor) => {
    const id = idOf(item);
    if (id && window.confirm(`Delete sponsor “${item.name}”?`)) deleteSponsor.mutate(id);
  };
  const download = async (format: "csv" | "pdf") => {
    if (!eventId) return;
    const blob = await operationsApi.attendeesExport(eventId, format);
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `sahaksh-attendees.${format}`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="admin-page">
      <div className="page-heading"><div><p className="eyebrow">Operations &amp; governance</p><h1>Owner control room</h1><p>Tasks, attendee exports, sponsors, transactions and scoped access.</p></div></div>
      <section className="dashboard-grid">
        <Panel title="Common task list" eyebrow="Owner + every assigned event admin">
          <p className="muted">Tasks do not grant duties. Staff see tasks assigned to them.</p>
          {owner && <form className="form-grid" onSubmit={(event) => { event.preventDefault(); if (task.trim()) addTask.mutate(); }}><label>Task<input value={task} onChange={(event) => setTask(event.target.value)} placeholder="Add an operational task" /></label><label>Assign to<select value={assignee} onChange={event => setAssignee(event.target.value)}><option value="">Unassigned</option><option value={session?.user.id}>Me (Owner)</option>{admins.data?.map(admin => <option key={admin.assignmentId} value={admin.user.id}>{admin.user.name}</option>)}</select></label><Button disabled={addTask.isPending}><Plus size={15} /> Add task</Button>{admins.error && <p className="field-error">{errorMessage(admins.error)}</p>}</form>}
          {(tasks.error || addTask.error || updateTask.error) && <p className="field-error" role="alert">{errorMessage(tasks.error || addTask.error || updateTask.error)}</p>}
          {tasks.isLoading && <p>Loading tasks…</p>}{tasks.data?.length === 0 && <p>No tasks available.</p>}
          <div className="event-list">{tasks.data?.map((item) => <article className="event-row" key={item.id ?? item._id}><div><h3>{item.title}</h3><small>{item.createdAt ? formatDateTime(item.createdAt) : "Timestamp pending"}</small></div><select value={item.status} onChange={(event) => updateTask.mutate({ id: String(item.id ?? item._id), status: event.target.value as EventTask["status"] })}><option value="NEED_TO_DO">Need to do</option><option value="DONE">Done</option><option value="CANCELLED">Cancelled</option></select></article>)}</div>
        </Panel>

        {owner && <Panel title="Branded attendee roster" eyebrow="Image, name, ticket and contact details"><p className="muted">Download the current event&apos;s complete participant and visitor table.</p><div className="row-actions"><Button onClick={() => download("csv")}><Download size={15} /> CSV</Button><Button className="secondary" onClick={() => download("pdf")}><Download size={15} /> Branded PDF</Button></div></Panel>}

        {owner && <Panel title="Transaction ledger" eyebrow="Complete order, payment, refund and customer details" className="full-span">
          {transactions.isLoading && <p className="muted">Loading transactions…</p>}
          {transactions.error && <p className="field-error" role="alert">{errorMessage(transactions.error)}</p>}
          {transactions.data?.length ? <div className="event-list">{transactions.data.map((item, index) => {
            const order = asRecord(item.order);
            const customer = asRecord(order.user ?? order.customer ?? order.userId);
            const items = recordList(order.items);
            const entries = recordList(item.transactions);
            const currency = textValue(order.currency, "INR");
            const orderId = textValue(order.orderNo ?? order.orderNumber ?? order.id ?? order._id, `Order ${index + 1}`);
            const orderStatus = textValue(order.status, "UNKNOWN");
            return <article className="event-row transaction-ledger-entry" key={`${orderId}-${index}`}>
              <div>
                <h3>{orderId}</h3>
                <p>Customer: <strong>{textValue(customer.name ?? customer.displayName, "Unknown customer")}</strong>{customer.email ? ` · ${textValue(customer.email)}` : ""}{customer.phone ? ` · ${textValue(customer.phone)}` : ""}</p>
                <div className="transaction-summary-row">
                  <span><b>Order ID</b>{textValue(order.id ?? order._id)}</span>
                  <span><b>Created</b>{dateValue(order.createdAt)}</span>
                  <span><b>Order status</b>{orderStatus}</span>
                  {Boolean(order.eventId) && <span><b>Event</b>{textValue(order.eventId)}</span>}
                </div>
                {(items.length > 0 || entries.length > 0) && <div className="transaction-subsections">
                  {items.length > 0 && <div className="transaction-detail-block"><strong>Order items</strong><div className="transaction-detail-row">{items.map((orderItem, itemIndex) => <span className="transaction-detail-chip" key={String(orderItem.id ?? orderItem._id ?? itemIndex)}><b>{textValue(orderItem.itemType ?? orderItem.chargeType ?? orderItem.description, "Item")}</b>{orderItem.quantity ? ` · Qty ${textValue(orderItem.quantity)}` : ""}{orderItem.registrationCompetitionId ? ` · Entry ${textValue(orderItem.registrationCompetitionId)}` : ""}{` · ${moneyValue(orderItem.totalAmount ?? orderItem.amount ?? orderItem.price, textValue(orderItem.currency, currency))}`}</span>)}</div></div>}
                  {entries.length > 0 && <div className="transaction-detail-block"><strong>Transaction activity</strong><div className="transaction-detail-row">{entries.map((entry, entryIndex) => <span className="transaction-detail-chip" key={String(entry.id ?? entry.refundNo ?? entry.providerPaymentId ?? entryIndex)}><StatusBadge tone={entry.type === "REFUND" ? "warning" : "success"}>{textValue(entry.type, "TRANSACTION")}</StatusBadge>{" "}{textValue(entry.status, "UNKNOWN")} · {moneyValue(entry.amount, textValue(entry.currency, currency))} · ID: {textValue(entry.id)}{entry.provider ? ` · Provider: ${textValue(entry.provider)}` : ""}{entry.providerPaymentId ? ` · Payment ref: ${textValue(entry.providerPaymentId)}` : ""}{entry.refundNo ? ` · Refund ref: ${textValue(entry.refundNo)}` : ""}{` · ${dateValue(entry.createdAt)}`}</span>)}</div></div>}
                </div>}
              </div>
              <div className="row-meta-end"><strong>{moneyValue(order.total ?? order.totalAmount ?? order.amount, currency)}</strong><StatusBadge tone={orderStatus === "PAID" ? "success" : "warning"}>{orderStatus}</StatusBadge><small>{entries.length} transaction record{entries.length === 1 ? "" : "s"}</small></div>
            </article>;
          })}</div> : !transactions.isLoading && !transactions.error ? <p className="muted">No transactions available for your scope.</p> : null}
        </Panel>}

        {owner && <Panel title="Home-banner sponsors" eyebrow="Owner only" className="full-span">
          <p className="muted">Enter a hosted logo URL or upload an image. Uploaded sponsor images are stored privately and used as the sponsor&apos;s logo URL.</p>
          <form className="form-grid" onSubmit={(event) => { event.preventDefault(); if (sponsor.name.trim()) saveSponsor.mutate(); }}>
            <label>Sponsor name<input placeholder="Sponsor name" value={sponsor.name} onChange={(event) => setSponsor({ ...sponsor, name: event.target.value })} required /></label>
            <label>Logo URL (optional)<input placeholder="https://…" value={sponsor.logoUrl} onChange={(event) => setSponsor({ ...sponsor, logoUrl: event.target.value })} /></label>
            <label>Upload logo image (optional)<input key={sponsorFileInputKey} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => setSponsorFile(event.target.files?.[0] ?? null)} /><small className="muted">If both are provided, the uploaded image is used.</small></label>
            <label>Website URL<input placeholder="Website URL" value={sponsor.url} onChange={(event) => setSponsor({ ...sponsor, url: event.target.value })} /></label>
            <label>Contact person<input placeholder="Contact person" value={sponsor.contactPerson} onChange={(event) => setSponsor({ ...sponsor, contactPerson: event.target.value })} /></label>
            <label>Contact<input placeholder="Contact" value={sponsor.contact} onChange={(event) => setSponsor({ ...sponsor, contact: event.target.value })} /></label>
            <label>Instagram link<input placeholder="Instagram link" value={sponsor.instagramUrl} onChange={(event) => setSponsor({ ...sponsor, instagramUrl: event.target.value })} /></label>
            <label>YouTube link<input placeholder="YouTube link" value={sponsor.youtubeUrl} onChange={(event) => setSponsor({ ...sponsor, youtubeUrl: event.target.value })} /></label>
            <label>Facebook link<input placeholder="Facebook link" value={sponsor.facebookUrl} onChange={(event) => setSponsor({ ...sponsor, facebookUrl: event.target.value })} /></label>
            {saveSponsor.error && <p className="field-error" role="alert">{errorMessage(saveSponsor.error)}</p>}
            {deleteSponsor.error && <p className="field-error" role="alert">{errorMessage(deleteSponsor.error)}</p>}
            <div className="row-actions"><Button disabled={saveSponsor.isPending || !sponsor.name.trim()}>{sponsorFile ? <Upload size={15} /> : <Pencil size={15} />}{saveSponsor.isPending ? "Saving…" : editingSponsorId ? "Update sponsor" : "Save sponsor"}</Button>{editingSponsorId && <Button type="button" className="secondary" onClick={resetSponsorForm} disabled={saveSponsor.isPending}><X size={15} /> Cancel edit</Button>}</div>
          </form>
          <div className="event-list">{sponsors.data?.map((item) => { const sponsorId = idOf(item); return <article className="event-row" key={sponsorId || item.name}><div className="participant-row-content">{item.logoUrl && <img src={item.logoUrl} alt={`${item.name} logo`} className="sponsor-logo" />}<div><h3>{item.name}</h3><p>{item.contactPerson || item.contact || "No contact supplied"} · {item.url || "No website"}</p><small>{[item.instagramUrl && "Instagram", item.youtubeUrl && "YouTube", item.facebookUrl && "Facebook"].filter(Boolean).join(" · ") || "No social links"}</small></div></div><div className="row-actions"><Button type="button" className="secondary" onClick={() => editSponsor(item)} disabled={saveSponsor.isPending || deleteSponsor.isPending}><Pencil size={14} /> Edit</Button><Button type="button" className="secondary" onClick={() => deleteSponsorWithConfirmation(item)} disabled={saveSponsor.isPending || deleteSponsor.isPending}><Trash2 size={14} /> Delete</Button></div></article>; })}{!sponsors.data?.length && <p className="muted">No sponsors configured yet.</p>}</div>
        </Panel>}

        {owner && <Panel title="Create users & scoped roles" eyebrow="Owner-only access control"><form className="form-grid" onSubmit={(event) => { event.preventDefault(); createUser.mutate(); }}><input placeholder="Full name" value={user.name} onChange={(event) => setUser({ ...user, name: event.target.value })} required /><input type="email" placeholder="Email" value={user.email} onChange={(event) => setUser({ ...user, email: event.target.value })} /><input placeholder="Phone" value={user.phone} onChange={(event) => setUser({ ...user, phone: event.target.value })} /><input type="password" placeholder="Temporary password" value={user.password} onChange={(event) => setUser({ ...user, password: event.target.value })} required minLength={8} /><select value={user.roleCode} onChange={(event) => setUser({ ...user, roleCode: event.target.value })}><option value="EVENT_ADMIN">Event admin (active event)</option><option value="PARTICIPANT">Participant</option><option value="VISITOR">Visitor</option><option value="ORG_ADMIN">Organization admin</option></select><Button disabled={createUser.isPending}>Create and assign role</Button></form></Panel>}
      </section>
      <p className="muted"><RefreshCw size={14} /> Access is enforced by the API for OWNER, EVENT_ADMIN and ORG_ADMIN scopes.</p>
    </div>
  );
}
