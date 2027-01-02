import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button, Panel, StatusBadge } from "../../components/ui";
import { eventsApi } from "../../services/api/events";
import { organizationsApi } from "../../services/api/organizations";
import type { Coupon } from "../../types/api";
import { errorMessage, formatCurrency, formatDateTime, idOf } from "../../utils/format";

const localDateTime = (date: Date) => {
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};

export default function CouponsPage() {
  const queryClient = useQueryClient();
  const coupons = useQuery({ queryKey: ["coupons"], queryFn: ({ signal }) => eventsApi.coupons(signal) });
  const organizations = useQuery({ queryKey: ["organizations"], queryFn: ({ signal }) => organizationsApi.list(signal) });
  const [code, setCode] = useState("");
  const [type, setType] = useState<Coupon["type"]>("PERCENT");
  const [value, setValue] = useState(10);
  const [organizationId, setOrganizationId] = useState("");
  const [startsAt, setStartsAt] = useState(() => localDateTime(new Date()));
  const [endsAt, setEndsAt] = useState(() => localDateTime(new Date(Date.now() + 7 * 86_400_000)));
  const [editingId, setEditingId] = useState("");
  const resetForm = () => {
    setEditingId(""); setCode(""); setType("PERCENT"); setValue(10); setOrganizationId("");
    setStartsAt(localDateTime(new Date())); setEndsAt(localDateTime(new Date(Date.now() + 7 * 86_400_000)));
  };
  const create = useMutation({
    mutationFn: () => eventsApi.createCoupon({ code: code.trim().toUpperCase(), type, value,
      startsAt: new Date(startsAt).toISOString(), endsAt: new Date(endsAt).toISOString(), organizationId: organizationId || undefined }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["coupons"] }); resetForm(); },
  });
  const update = useMutation({
    mutationFn: () => eventsApi.updateCoupon(editingId, { code: code.trim().toUpperCase(), type, value,
      startsAt: new Date(startsAt).toISOString(), endsAt: new Date(endsAt).toISOString() }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["coupons"] }); resetForm(); },
  });
  const toggle = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => eventsApi.setCouponActive(id, isActive),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["coupons"] }),
  });

  return <div className="page">
    <header className="workspace-header"><p className="eyebrow">Owner tools</p><h1>Discount coupons</h1><p>Create checkout coupons and automatic gym referral offers. Discounts reduce the pre-GST amount; GST is calculated on the reduced subtotal.</p></header>
    <Panel title={editingId ? "Edit coupon" : "Create coupon"} eyebrow={organizationId ? "Automatic gym referral offer" : "Checkout discount"}>
      <form className="form-grid cols-3" onSubmit={(event) => { event.preventDefault(); editingId ? update.mutate() : create.mutate(); }}>
        <label>Coupon code<input value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} required maxLength={40} placeholder="WELCOME10" /></label>
        <label>Discount type<select value={type} onChange={(event) => setType(event.target.value as Coupon["type"])}><option value="PERCENT">Percentage (%)</option><option value="FLAT">Flat amount (INR)</option></select></label>
        <label>{type === "PERCENT" ? "Percentage" : "Amount (INR)"}<input type="number" min="0.01" max={type === "PERCENT" ? 100 : undefined} step="0.01" value={value} onChange={(event) => setValue(Number(event.target.value))} required /></label>
        {!editingId && <label>Coupon availability<select value={organizationId} onChange={(event) => setOrganizationId(event.target.value)}><option value="">All registration sources</option>{(organizations.data ?? []).filter((organization) => organization.type === "GYM").map((organization) => <option key={organization.id} value={organization.id}>{organization.name} only (automatic gym offer)</option>)}</select><small className="muted">Regular coupons are available to everyone. A gym offer is limited to registrations using that gym’s invite code.</small></label>}
        <label>Starts at<input type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} required /></label>
        <label>Ends at<input type="datetime-local" value={endsAt} onChange={(event) => setEndsAt(event.target.value)} required /></label>
        {(create.error || update.error) && <p className="field-error full-span" role="alert">{errorMessage(create.error ?? update.error, "Unable to save coupon.")}</p>}
        <Button disabled={create.isPending || update.isPending || !code.trim() || !startsAt || !endsAt || new Date(endsAt) <= new Date(startsAt)}>{create.isPending || update.isPending ? "Saving…" : editingId ? "Save changes" : "Create coupon"}</Button>
        {editingId && <Button type="button" className="secondary" onClick={resetForm}>Cancel edit</Button>}
      </form>
    </Panel>
    <Panel title="Coupons" eyebrow="Manage offers">
      {coupons.isLoading && <p className="muted">Loading coupons…</p>}
      {coupons.error && <p className="field-error" role="alert">{errorMessage(coupons.error, "Unable to load coupons.")}</p>}
      {toggle.error && <p className="field-error" role="alert">{errorMessage(toggle.error, "Unable to update coupon.")}</p>}
      {coupons.data?.length ? <div className="event-list">{coupons.data.map((coupon) => {
        const id = idOf(coupon);
        const organization = coupon.organization ?? organizations.data?.find((item) => item.id === coupon.organizationId);
        const couponScope = coupon.organizationId
          ? `Gym-only offer · ${organization?.name ?? `organization ${coupon.organizationId}`}`
          : "Regular coupon · available to all registration sources";
        return <article className="event-row" key={id || coupon.code}>
          <div><p className="eyebrow">{couponScope} · {coupon.type === "PERCENT" ? "Percentage discount" : "Flat discount"}</p><h3>{coupon.code}</h3><p className="muted">{coupon.type === "PERCENT" ? `${coupon.value}%` : formatCurrency(coupon.value, "INR")} · {formatDateTime(coupon.startsAt)} – {formatDateTime(coupon.endsAt)}</p></div>
          <StatusBadge tone={coupon.isActive ? "success" : "warning"}>{coupon.isActive ? "Active" : "Disabled"}</StatusBadge>
          <Button className="secondary" disabled={!id} onClick={() => { setEditingId(id); setCode(coupon.code); setType(coupon.type); setValue(coupon.value); setStartsAt(localDateTime(new Date(coupon.startsAt))); setEndsAt(localDateTime(new Date(coupon.endsAt))); }}>{"Edit"}</Button>
          <Button className="secondary" disabled={!id || toggle.isPending} onClick={() => toggle.mutate({ id, isActive: !coupon.isActive })}>{coupon.isActive ? "Disable" : "Enable"}</Button>
        </article>;
      })}</div> : !coupons.isLoading && !coupons.error && <p className="muted">No coupons created yet.</p>}
    </Panel>
  </div>;
}
