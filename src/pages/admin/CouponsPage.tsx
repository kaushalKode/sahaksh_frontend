import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button, Panel, StatusBadge } from "../../components/ui";
import { eventsApi } from "../../services/api/events";
import type { Coupon } from "../../types/api";
import { errorMessage, formatCurrency, formatDateTime, idOf } from "../../utils/format";

const localDateTime = (date: Date) => {
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};

export default function CouponsPage() {
  const queryClient = useQueryClient();
  const coupons = useQuery({ queryKey: ["coupons"], queryFn: ({ signal }) => eventsApi.coupons(signal) });
  const [code, setCode] = useState("");
  const [type, setType] = useState<Coupon["type"]>("PERCENT");
  const [value, setValue] = useState(10);
  const [startsAt, setStartsAt] = useState(() => localDateTime(new Date()));
  const [endsAt, setEndsAt] = useState(() => localDateTime(new Date(Date.now() + 7 * 86_400_000)));
  const create = useMutation({
    mutationFn: () => eventsApi.createCoupon({
      code: code.trim().toUpperCase(), type, value,
      startsAt: new Date(startsAt).toISOString(), endsAt: new Date(endsAt).toISOString(),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["coupons"] });
      setCode("");
    },
  });
  const toggle = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => eventsApi.setCouponActive(id, isActive),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["coupons"] }),
  });

  return <div className="page">
    <header className="workspace-header"><p className="eyebrow">Owner tools</p><h1>Discount coupons</h1><p>Create percentage or flat discounts. Coupons reduce the pre-GST amount; GST is then calculated on the discounted subtotal.</p></header>
    <Panel title="Create coupon" eyebrow="Checkout discount">
      <form className="form-grid cols-3" onSubmit={(event) => { event.preventDefault(); create.mutate(); }}>
        <label>Coupon code<input value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} required maxLength={40} placeholder="WELCOME10" /></label>
        <label>Discount type<select value={type} onChange={(event) => setType(event.target.value as Coupon["type"])}><option value="PERCENT">Percentage (%)</option><option value="FLAT">Flat amount (INR)</option></select></label>
        <label>{type === "PERCENT" ? "Percentage" : "Amount (INR)"}<input type="number" min="0.01" max={type === "PERCENT" ? 100 : undefined} step="0.01" value={value} onChange={(event) => setValue(Number(event.target.value))} required /></label>
        <label>Starts at<input type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} required /></label>
        <label>Ends at<input type="datetime-local" value={endsAt} onChange={(event) => setEndsAt(event.target.value)} required /></label>
        {create.error && <p className="field-error full-span" role="alert">{errorMessage(create.error, "Unable to create coupon.")}</p>}
        {create.isSuccess && <p className="success-message full-span" role="status">Coupon created.</p>}
        <Button disabled={create.isPending || !code.trim() || !startsAt || !endsAt || new Date(endsAt) <= new Date(startsAt)}>{create.isPending ? "Creating…" : "Create coupon"}</Button>
      </form>
    </Panel>
    <Panel title="Coupons" eyebrow="Manage availability">
      {coupons.isLoading && <p className="muted">Loading coupons…</p>}
      {coupons.error && <p className="field-error" role="alert">{errorMessage(coupons.error, "Unable to load coupons.")}</p>}
      {toggle.error && <p className="field-error" role="alert">{errorMessage(toggle.error, "Unable to update coupon.")}</p>}
      {coupons.data?.length ? <div className="event-list">{coupons.data.map((coupon) => {
        const id = idOf(coupon);
        return <article className="event-row" key={id || coupon.code}>
          <div><p className="eyebrow">{coupon.type === "PERCENT" ? "Percentage discount" : "Flat discount"}</p><h3>{coupon.code}</h3><p className="muted">{coupon.type === "PERCENT" ? `${coupon.value}%` : formatCurrency(coupon.value, "INR")} · {formatDateTime(coupon.startsAt)} – {formatDateTime(coupon.endsAt)}</p></div>
          <StatusBadge tone={coupon.isActive ? "success" : "warning"}>{coupon.isActive ? "Active" : "Disabled"}</StatusBadge>
          <Button className="secondary" disabled={!id || toggle.isPending} onClick={() => toggle.mutate({ id, isActive: !coupon.isActive })}>{coupon.isActive ? "Disable" : "Enable"}</Button>
        </article>;
      })}</div> : !coupons.isLoading && !coupons.error && <p className="muted">No coupons created yet.</p>}
    </Panel>
  </div>;
}
