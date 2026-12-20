import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CreditCard, RefreshCw, RotateCcw, Sparkles } from "lucide-react";
import { Button, ErrorState, LoadingState, Panel, StatCard, StatusBadge } from "../../components/ui";
import { useUiStore } from "../../app/store/uiStore";
import { useAuth } from "../../features/auth/AuthProvider";
import { isOwner } from "../../features/auth/permissions";
import {
  useAnalytics,
  useCommissions,
  useCreateOrder,
  useCreateRefund,
  useEvents,
  useMockPayment,
  useOrders,
  usePayments,
  useProcessRefund,
  useRecordPayment,
  useRefunds,
} from "../../features/events/hooks";
import type { Order, User } from "../../types/api";
import { operationsApi, type OwnerUser } from "../../services/api/operations";
import { errorMessage, formatCurrency, formatDateTime, idOf } from "../../utils/format";

export default function CommercePage() {
  const { session } = useAuth();
  const owner = isOwner(session ?? undefined);
  const { activeEventId, setActiveEventId } = useUiStore();
  const events = useEvents();

  const eventId = useMemo(
    () =>
      events.data?.find((e) => idOf(e) === activeEventId)
        ? (activeEventId ?? "")
        : idOf(events.data?.[0]),
    [activeEventId, events.data],
  );

  useEffect(() => {
    if (eventId && activeEventId !== eventId) setActiveEventId(eventId);
  }, [activeEventId, eventId, setActiveEventId]);

  const analytics = useAnalytics(eventId);
  const orders = useOrders(eventId);
  const payments = usePayments(eventId);
  const commissions = useCommissions(eventId);
  const refunds = useRefunds(eventId);

  const createOrder = useCreateOrder();
  const recordPayment = useRecordPayment();
  const mockPayment = useMockPayment();
  const createRefund = useCreateRefund();
  const processRefund = useProcessRefund();

  const [paymentForm, setPaymentForm] = useState({
    orderId: "",
    provider: "DUMMY_TEST_GATEWAY",
    providerPaymentId: "",
    amount: 0,
    currency: "INR",
  });
  const [testEntryIds, setTestEntryIds] = useState("");
  const [refundForm, setRefundForm] = useState({
    orderId: "",
    orderItemId: "",
    refundType: "COMPETITION_ENTRY",
    reason: "",
    amount: 0,
  });
  const [providerRef, setProviderRef] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  const [ledgerSearch, setLedgerSearch] = useState("");
  const [expandedOrderIds, setExpandedOrderIds] = useState<Set<string>>(new Set());
  const [expandedPaymentIds, setExpandedPaymentIds] = useState<Set<string>>(new Set());
  const [expandedCommissionIds, setExpandedCommissionIds] = useState<Set<string>>(new Set());

  const selectedRefundOrder = useMemo(
    () => (orders.data ?? []).find((o) => idOf(o) === refundForm.orderId),
    [orders.data, refundForm.orderId],
  );

  const ownerUsers = useQuery({
    queryKey: ["owner", "users"],
    queryFn: ({ signal }) => operationsApi.users(signal),
    enabled: owner,
  });
  const usersById = useMemo(
    () => new Map((ownerUsers.data?.users ?? []).map((user) => [idOf(user), user])),
    [ownerUsers.data?.users],
  );
  const ordersById = useMemo(
    () => new Map((orders.data ?? []).map((order) => [idOf(order), order])),
    [orders.data],
  );
  const userForOrder = (order?: Order) => {
    const value = order?.userId;
    if (value && typeof value === "object") return value;
    return usersById.get(typeof value === "string" ? value : "");
  };
  const userIdForOrder = (order?: Order) => {
    const value = order?.userId;
    return typeof value === "string" ? value : idOf(value);
  };
  const userIdentity = (user?: User | OwnerUser, userId = "") => [
    user?.name ?? (userId ? `User ${userId.slice(-8)}` : "Customer"),
    user?.username ? `@${user.username}` : "No username",
  ].join(" · ");
  const userContact = (user?: User | OwnerUser) => [
    user?.email ?? "No email",
    user?.phone ?? "No mobile",
  ].join(" · ");

  const filteredOrders = useMemo(() => {
    const needle = orderSearch.trim().toLowerCase();
    if (!needle) return orders.data ?? [];
    return (orders.data ?? []).filter((order) => [
      idOf(order),
      order.orderNo,
      order.status,
      idOf(order.userId),
      userForOrder(order)?.name,
      userForOrder(order)?.username,
      userForOrder(order)?.email,
      userForOrder(order)?.phone,
      ...(order.items ?? []).flatMap((item) => [item.type, item.itemType, item.chargeType, item.description, idOf(item)]),
    ].filter(Boolean).some((value) => String(value).toLowerCase().includes(needle)));
  }, [orderSearch, orders.data, usersById]);

  const filteredPayments = useMemo(() => {
    const needle = ledgerSearch.trim().toLowerCase();
    if (!needle) return payments.data ?? [];
    return (payments.data ?? []).filter((payment) => [
      payment.provider,
      payment.providerPaymentId,
      payment.status,
      idOf(payment.orderId),
      userForOrder(ordersById.get(idOf(payment.orderId)))?.name,
      userForOrder(ordersById.get(idOf(payment.orderId)))?.username,
      userForOrder(ordersById.get(idOf(payment.orderId)))?.email,
      userForOrder(ordersById.get(idOf(payment.orderId)))?.phone,
    ].filter(Boolean).some((value) => String(value).toLowerCase().includes(needle)));
  }, [ledgerSearch, ordersById, payments.data, usersById]);

  const filteredCommissions = useMemo(() => {
    const needle = ledgerSearch.trim().toLowerCase();
    if (!needle) return commissions.data ?? [];
    return (commissions.data ?? []).filter((commission) => [
      commission.commissionType,
      commission.status,
      idOf(commission.orderId),
      idOf(commission.eventOrganizationId),
      userForOrder(ordersById.get(idOf(commission.orderId)))?.name,
      userForOrder(ordersById.get(idOf(commission.orderId)))?.username,
      userForOrder(ordersById.get(idOf(commission.orderId)))?.email,
      userForOrder(ordersById.get(idOf(commission.orderId)))?.phone,
    ].filter(Boolean).some((value) => String(value).toLowerCase().includes(needle)));
  }, [commissions.data, ledgerSearch, ordersById, usersById]);

  const fillDummyPayment = (order?: Order) => {
    const targetOrder =
      order ??
      (orders.data ?? []).find((o) => idOf(o) === paymentForm.orderId) ??
      (orders.data ?? []).find((o) => o.status === "PENDING");
    const targetId = targetOrder ? idOf(targetOrder) : paymentForm.orderId;
    const orderTotal = targetOrder?.total ?? targetOrder?.totalAmount ?? targetOrder?.amount ?? (paymentForm.amount || 499);
    setPaymentForm({
      orderId: targetId,
      provider: "DUMMY_TEST_GATEWAY",
      providerPaymentId: `pay_dummy_${Date.now().toString(36)}`,
      amount: orderTotal,
      currency: targetOrder?.currency ?? "INR",
    });
  };

  if (events.isLoading) return <LoadingState />;
  if (events.error) return <ErrorState message={errorMessage(events.error)} />;

  const a = analytics.data;

  return (
    <div className="page owner-workspace">
      <header className="workspace-header">
        <p className="eyebrow">Financials &amp; commerce</p>
        <h1>Orders, dummy gateway &amp; ledger</h1>
        <p>
          Manage event orders, simulate payments using dummy gateway details or dev mock capture, track fixed gym commissions, and process refunds.
        </p>
      </header>

      <Panel title="Active event scope" eyebrow="Context" className="full-span">
        <label>
          Event
          <select value={eventId} onChange={(e) => setActiveEventId(e.target.value || undefined)}>
            {!events.data?.length && <option value="">No events available</option>}
            {events.data?.map((ev) => (
              <option key={idOf(ev)} value={idOf(ev)}>
                {ev.name} ({ev.status})
              </option>
            ))}
          </select>
        </label>
      </Panel>

      <section className="metric-grid full-span" aria-label="Financial summary">
        <StatCard
          label="Paid revenue"
          value={a ? formatCurrency(a.revenue) : "—"}
          meta={`${a?.paidOrders ?? 0} paid orders`}
          tone="green"
        />
        <StatCard
          label="Total orders"
          value={String(orders.data?.length ?? 0)}
          meta={`${orders.data?.filter((o) => o.status === "PENDING").length ?? 0} pending capture`}
        />
        <StatCard
          label="Commissions"
          value={String(commissions.data?.length ?? 0)}
          meta="Fixed gym ledger entries"
          tone="amber"
        />
        <StatCard
          label="Completed refunds"
          value={String(a?.refunds ?? refunds.data?.length ?? 0)}
          meta={`${refunds.data?.length ?? 0} refund records`}
          tone="blue"
        />
      </section>

      <Panel title="Dummy payment gateway" eyebrow="Testing & manual capture">
        <p className="muted">
          No live payment gateway is connected yet. Select a pending order and fill dummy gateway values to test{" "}
          <code>/payments/record</code> (Owner) or trigger <code>/payments/mock</code> (Dev mode).
        </p>
        <div className="form-actions">
          <Button type="button" className="secondary" onClick={() => fillDummyPayment()}>
            <Sparkles size={15} aria-hidden="true" /> Fill dummy gateway details
          </Button>
          <Button
            type="button"
            className="secondary"
            disabled={!eventId || !paymentForm.orderId || mockPayment.isPending}
            onClick={() => mockPayment.mutate({ eventId, orderId: paymentForm.orderId })}
          >
            <RefreshCw size={15} aria-hidden="true" />{" "}
            {mockPayment.isPending ? "Running mock…" : "Trigger /payments/mock"}
          </Button>
        </div>

        <form
          className="form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            if (!eventId || !paymentForm.orderId) return;
            recordPayment.mutate({
              eventId,
              payload: {
                ...paymentForm,
                metadata: { mode: "DUMMY_TEST_GATEWAY", simulatedAt: new Date().toISOString() },
              },
            });
          }}
        >
          <label>
            Order
            <select
              value={paymentForm.orderId}
              onChange={(e) => {
                const chosen = (orders.data ?? []).find((o) => idOf(o) === e.target.value);
                setPaymentForm((c) => ({
                  ...c,
                  orderId: e.target.value,
                  amount: chosen?.total ?? chosen?.totalAmount ?? chosen?.amount ?? c.amount,
                  currency: chosen?.currency ?? c.currency,
                }));
              }}
              required
            >
              <option value="">Select order</option>
              {orders.data?.map((order) => (
                <option key={idOf(order)} value={idOf(order)}>
                  #{idOf(order).slice(-8)} · {order.status} ·{" "}
                  {formatCurrency(order.total ?? order.totalAmount ?? order.amount ?? 0, order.currency ?? "INR")}
                </option>
              ))}
            </select>
          </label>
          <label>
            Gateway provider (dummy)
            <input
              value={paymentForm.provider}
              onChange={(e) => setPaymentForm((c) => ({ ...c, provider: e.target.value }))}
              required
            />
          </label>
          <label>
            Provider payment ID
            <input
              value={paymentForm.providerPaymentId}
              onChange={(e) => setPaymentForm((c) => ({ ...c, providerPaymentId: e.target.value }))}
              placeholder="pay_dummy_123456"
              required
            />
          </label>
          <label>
            Amount ({paymentForm.currency})
            <input
              type="number"
              min="0"
              value={paymentForm.amount}
              onChange={(e) => setPaymentForm((c) => ({ ...c, amount: Number(e.target.value) }))}
              required
            />
          </label>
          {(recordPayment.error || mockPayment.error) && (
            <p className="field-error" role="alert">
              {errorMessage(recordPayment.error ?? mockPayment.error)}
            </p>
          )}
          {(recordPayment.isSuccess || mockPayment.isSuccess) && (
            <p className="success-message" role="status">
              Payment captured. Order marked PAID and participant entries confirmed
              {mockPayment.data?.tickets?.length
                ? ` (${mockPayment.data.tickets.length} visitor ticket(s) generated)`
                : ""}.
            </p>
          )}
          {owner ? (
            <Button disabled={!eventId || !paymentForm.orderId || recordPayment.isPending}>
              <CreditCard size={15} aria-hidden="true" />{" "}
              {recordPayment.isPending ? "Recording…" : "Record dummy payment"}
            </Button>
          ) : (
            <p className="muted">Recording manual payments via /payments/record requires Owner role.</p>
          )}
        </form>

        <form
          className="form-grid form-section-title"
          onSubmit={(e) => {
            e.preventDefault();
            const ids = testEntryIds
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean);
            if (!eventId || !ids.length) return;
            createOrder.mutate(
              { eventId, registrationCompetitionIds: ids, currency: "INR" },
              {
                onSuccess: (res) => {
                  const createdOrderId = idOf(res.order);
                  setTestEntryIds("");
                  if (createdOrderId) fillDummyPayment(res.order);
                },
              },
            );
          }}
        >
          <label>
            Create test order from registrationCompetitionIds (comma-separated)
            <input
              value={testEntryIds}
              onChange={(e) => setTestEntryIds(e.target.value)}
              placeholder="665f..., 665f..."
            />
          </label>
          {createOrder.error && (
            <p className="field-error" role="alert">
              {errorMessage(createOrder.error)}
            </p>
          )}
          {createOrder.isSuccess && (
            <p className="success-message" role="status">
              Order created and preloaded into the dummy gateway above.
            </p>
          )}
          <Button type="submit" className="secondary" disabled={!eventId || !testEntryIds.trim() || createOrder.isPending}>
            {createOrder.isPending ? "Creating…" : "Create test order"}
          </Button>
        </form>
      </Panel>

      <Panel title="Refunds & processing" eyebrow="Reversals">
        <form
          className="form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            if (!eventId || !refundForm.orderId || !refundForm.orderItemId) return;
            createRefund.mutate(
              { eventId, payload: refundForm },
              { onSuccess: () => setRefundForm((c) => ({ ...c, reason: "", amount: 0 })) },
            );
          }}
        >
          <label>
            Order
            <select
              value={refundForm.orderId}
              onChange={(e) =>
                setRefundForm((c) => ({ ...c, orderId: e.target.value, orderItemId: "" }))
              }
              required
            >
              <option value="">Select order</option>
              {orders.data?.map((order) => (
                <option key={idOf(order)} value={idOf(order)}>
                  #{idOf(order).slice(-8)} · {order.status} ·{" "}
                  {formatCurrency(order.total ?? order.totalAmount ?? order.amount ?? 0, order.currency ?? "INR")}
                </option>
              ))}
            </select>
          </label>
          <label>
            Order item
            {selectedRefundOrder?.items?.length ? (
              <select
                value={refundForm.orderItemId}
                onChange={(e) => {
                  const chosen = selectedRefundOrder.items?.find((it) => idOf(it) === e.target.value);
                  setRefundForm((c) => ({
                    ...c,
                    orderItemId: e.target.value,
                    amount: chosen?.totalAmount ?? chosen?.amount ?? c.amount,
                  }));
                }}
                required
              >
                <option value="">Select item</option>
                {selectedRefundOrder.items.map((item) => (
                  <option key={idOf(item)} value={idOf(item)}>
                    {item.itemType ?? item.chargeType ?? "ITEM"} ·{" "}
                    {formatCurrency(item.totalAmount ?? item.amount ?? 0, item.currency ?? "INR")}
                  </option>
                ))}
              </select>
            ) : (
              <input
                value={refundForm.orderItemId}
                onChange={(e) => setRefundForm((c) => ({ ...c, orderItemId: e.target.value }))}
                placeholder="Paste orderItemId"
                required
              />
            )}
          </label>
          <label>
            Refund type
            <select
              value={refundForm.refundType}
              onChange={(e) => setRefundForm((c) => ({ ...c, refundType: e.target.value }))}
            >
              <option value="COMPETITION_ENTRY">Competition entry</option>
              <option value="EVENT_REGISTRATION">Event registration</option>
              <option value="EVENT_CANCELLED">Event cancelled (tickets)</option>
              <option value="OTHER">Other</option>
            </select>
          </label>
          <label>
            Amount
            <input
              type="number"
              min="1"
              value={refundForm.amount}
              onChange={(e) => setRefundForm((c) => ({ ...c, amount: Number(e.target.value) }))}
              required
            />
          </label>
          <label>
            Reason
            <input
              value={refundForm.reason}
              onChange={(e) => setRefundForm((c) => ({ ...c, reason: e.target.value }))}
              placeholder="Explain refund reason"
              required
            />
          </label>
          {createRefund.error && (
            <p className="field-error" role="alert">
              {errorMessage(createRefund.error)}
            </p>
          )}
          {createRefund.isSuccess && (
            <p className="success-message" role="status">
              Refund request created.
            </p>
          )}
          <Button disabled={!eventId || createRefund.isPending}>
            <RotateCcw size={15} aria-hidden="true" />{" "}
            {createRefund.isPending ? "Creating…" : "Create refund"}
          </Button>
        </form>

        <div className="form-section-title">
          <label>
            Dummy provider ref for processing
            <input
              value={providerRef}
              onChange={(e) => setProviderRef(e.target.value)}
              placeholder="rfnd_dummy_001 (optional)"
            />
          </label>
        </div>

        <div className="event-list">
          {refunds.isLoading && <p className="muted">Loading refunds…</p>}
          {refunds.data?.length ? (
            refunds.data.map((refund) => {
              const rId = idOf(refund);
              const done = refund.status === "COMPLETED" || refund.status === "PROCESSED";
              return (
                <article className="event-row" key={rId}>
                  <div>
                    <h3>
                      {refund.refundType} · {formatCurrency(refund.amount)}
                    </h3>
                    <p>
                      {refund.reason} · Order #{idOf(refund.orderId).slice(-6)}
                    </p>
                  </div>
                  <div className="row-actions">
                    <StatusBadge tone={done ? "success" : "warning"}>
                      {refund.status ?? "PENDING"}
                    </StatusBadge>
                    {!done && (
                      <Button
                        type="button"
                        className="secondary"
                        disabled={processRefund.isPending}
                        onClick={() =>
                          processRefund.mutate({
                            eventId,
                            refundId: rId,
                            providerRef: providerRef.trim() || `rfnd_dummy_${Date.now().toString(36)}`,
                          })
                        }
                      >
                        Process
                      </Button>
                    )}
                  </div>
                </article>
              );
            })
          ) : (
            <p className="muted">No refunds recorded for this event.</p>
          )}
          {processRefund.error && (
            <p className="field-error" role="alert">
              {errorMessage(processRefund.error)}
            </p>
          )}
        </div>
      </Panel>

      <Panel title="Orders" eyebrow="Event orders" className="full-span commerce-record-panel" action={<input className="commerce-search" type="search" aria-label="Search event orders" placeholder="Search orders…" value={orderSearch} onChange={(event) => setOrderSearch(event.target.value)} />}>
        <div className="event-list">
          {orders.isLoading && <p className="muted">Loading orders…</p>}
          {filteredOrders.length ? (
            filteredOrders.map((order, index) => {
              const oId = idOf(order);
              const expanded = expandedOrderIds.has(oId);
              const toggleOrder = () => setExpandedOrderIds((current) => {
                const next = new Set(current);
                if (next.has(oId)) next.delete(oId);
                else next.add(oId);
                return next;
              });
              const orderUser = userForOrder(order);
              const orderUserId = userIdForOrder(order);
              return (
                <article className={`event-row commerce-record ${expanded ? "expanded" : "collapsed"}`} key={oId}>
                  <button type="button" className="commerce-record-toggle" aria-expanded={expanded} onClick={toggleOrder}>
                    <span className="commerce-record-serial">{String(index + 1).padStart(2, "0")}</span>
                    <div>
                    <h3>
                      Order #{oId.slice(-8)} · {userIdentity(orderUser, orderUserId)}
                    </h3>
                    <p>
                      {userContact(orderUser)} · {formatDateTime(order.createdAt)} · {order.items?.length ?? 0} item(s)
                    </p>
                    {!expanded && <small className="commerce-collapsed-summary">{order.status ?? "PENDING"} · {formatCurrency(order.total ?? order.totalAmount ?? order.amount ?? 0, order.currency ?? "INR")}</small>}
                  </div>
                  </button>
                  {expanded && <div className="commerce-record-details">
                    <span><b>Order ID</b>{oId}</span>
                    <span><b>User</b>{userIdentity(orderUser, orderUserId)}</span>
                    <span><b>Email / mobile</b>{userContact(orderUser)}</span>
                    <span><b>Customer ID</b>{orderUserId || "—"}</span>
                    <span><b>Created</b>{formatDateTime(order.createdAt)}</span>
                    <span><b>Status</b>{order.status ?? "PENDING"}</span>
                    <span><b>Currency</b>{order.currency ?? "INR"}</span>
                    <span><b>Items</b>{order.items?.length ?? 0}</span>
                  </div>}
                  {expanded && order.items?.length ? <div className="commerce-nested-list"><strong>Order items</strong>{order.items.map((item, itemIndex) => <div className="commerce-nested-row" key={idOf(item) || itemIndex}><span><b>{item.itemType ?? item.type ?? item.chargeType ?? "ITEM"}</b>{item.description ?? idOf(item)}</span><span>{item.status ?? "—"}</span><strong>{formatCurrency(item.totalAmount ?? item.amount ?? 0, item.currency ?? order.currency ?? "INR")}</strong></div>)}</div> : null}
                  <div className="row-actions">
                    <strong>{formatCurrency(order.total ?? order.totalAmount ?? order.amount ?? 0, order.currency ?? "INR")}</strong>
                    <StatusBadge tone={order.status === "PAID" ? "success" : "warning"}>
                      {order.status ?? "PENDING"}
                    </StatusBadge>
                    {order.status === "PENDING" && (
                      <Button
                        type="button"
                        className="secondary"
                        onClick={() => fillDummyPayment(order)}
                      >
                        Load in gateway
                      </Button>
                    )}
                  </div>
                </article>
              );
            })
          ) : (
            <p className="muted">{orderSearch ? "No orders match this search." : "No orders found for this event."}</p>
          )}
        </div>
      </Panel>

      <Panel title="Payments & commissions" eyebrow="Captured ledger" className="full-span commerce-record-panel" action={<input className="commerce-search" type="search" aria-label="Search captured ledger" placeholder="Search ledger…" value={ledgerSearch} onChange={(event) => setLedgerSearch(event.target.value)} />}>
        <div className="event-list">
          {payments.isLoading && <p className="muted">Loading payments…</p>}
          {filteredPayments.length ? (
            filteredPayments.map((payment, index) => {
              const paymentId = idOf(payment);
              const expanded = expandedPaymentIds.has(paymentId);
              const togglePayment = () => setExpandedPaymentIds((current) => {
                const next = new Set(current);
                if (next.has(paymentId)) next.delete(paymentId);
                else next.add(paymentId);
                return next;
              });
              const paymentOrder = ordersById.get(idOf(payment.orderId));
              const paymentUser = userForOrder(paymentOrder);
              const paymentUserId = userIdForOrder(paymentOrder);
              return <article className={`event-row commerce-record ${expanded ? "expanded" : "collapsed"}`} key={paymentId}>
                <button type="button" className="commerce-record-toggle" aria-expanded={expanded} onClick={togglePayment}>
                  <span className="commerce-record-serial">{String(index + 1).padStart(2, "0")}</span>
                  <div>
                  <h3>
                    {payment.provider} · {payment.providerPaymentId}
                  </h3>
                  <p>
                    {userIdentity(paymentUser, paymentUserId)} · {userContact(paymentUser)}
                  </p>
                  <p>Order #{idOf(payment.orderId).slice(-6)} · {formatDateTime(payment.verifiedAt ?? payment.createdAt)}</p>
                  {!expanded && <small className="commerce-collapsed-summary">{payment.status ?? "CAPTURED"} · {formatCurrency(payment.amount, payment.currency ?? "INR")}</small>}
                  </div>
                </button>
                {expanded && <div className="commerce-record-details">
                  <span><b>Payment ID</b>{paymentId}</span>
                  <span><b>User</b>{userIdentity(paymentUser, paymentUserId)}</span>
                  <span><b>Email / mobile</b>{userContact(paymentUser)}</span>
                  <span><b>Provider order</b>{payment.providerPaymentId}</span>
                  <span><b>Order ID</b>{idOf(payment.orderId)}</span>
                  <span><b>Created</b>{formatDateTime(payment.createdAt)}</span>
                  <span><b>Verified</b>{formatDateTime(payment.verifiedAt)}</span>
                  <span><b>Currency</b>{payment.currency ?? "INR"}</span>
                </div>}
                <div className="row-meta-end">
                  <strong>{formatCurrency(payment.amount, payment.currency ?? "INR")}</strong>
                  <StatusBadge tone="success">{payment.status ?? "CAPTURED"}</StatusBadge>
                </div>
              </article>
              })
          ) : (
            <p className="muted">{ledgerSearch ? "No payments match this search." : "No payments captured yet."}</p>
          )}
        </div>

        <p className="eyebrow form-section-title">Organization commissions (fixed amounts)</p>
        <div className="event-list">
          {commissions.isLoading && <p className="muted">Loading commissions…</p>}
          {filteredCommissions.length ? (
            filteredCommissions.map((comm, index) => {
              const commissionId = idOf(comm);
              const expanded = expandedCommissionIds.has(commissionId);
              const toggleCommission = () => setExpandedCommissionIds((current) => {
                const next = new Set(current);
                if (next.has(commissionId)) next.delete(commissionId);
                else next.add(commissionId);
                return next;
              });
              const commissionOrder = ordersById.get(idOf(comm.orderId));
              const commissionUser = userForOrder(commissionOrder);
              const commissionUserId = userIdForOrder(commissionOrder);
              return (
                <article className={`event-row commerce-record ${expanded ? "expanded" : "collapsed"}`} key={commissionId}>
                  <button type="button" className="commerce-record-toggle" aria-expanded={expanded} onClick={toggleCommission}>
                    <span className="commerce-record-serial">{String(index + 1).padStart(2, "0")}</span>
                    <div>
                      <h3>
                        {comm.commissionType} · {formatCurrency(comm.commissionAmount)}
                      </h3>
                      <p>{userIdentity(commissionUser, commissionUserId)} · {userContact(commissionUser)}</p>
                      <p>
                        Gross {formatCurrency(comm.grossAmount)} · Net {formatCurrency(comm.netAmount)} · Order #
                        {idOf(comm.orderId).slice(-6)}
                      </p>
                      {!expanded && <small className="commerce-collapsed-summary">{comm.status ?? "PENDING"} · {comm.eventOrganizationId ? `Organization ${idOf(comm.eventOrganizationId)}` : "Fixed gym ledger"}</small>}
                    </div>
                  </button>
                  {expanded && <div className="commerce-record-details">
                    <span><b>Commission ID</b>{commissionId}</span>
                    <span><b>User</b>{userIdentity(commissionUser, commissionUserId)}</span>
                    <span><b>Email / mobile</b>{userContact(commissionUser)}</span>
                    <span><b>Type</b>{comm.commissionType}</span>
                    <span><b>Order ID</b>{idOf(comm.orderId)}</span>
                    <span><b>Event organization</b>{idOf(comm.eventOrganizationId) || "—"}</span>
                    <span><b>Gross</b>{formatCurrency(comm.grossAmount)}</span>
                    <span><b>Net</b>{formatCurrency(comm.netAmount)}</span>
                  </div>}
                  <StatusBadge
                    tone={
                      comm.status === "SETTLED"
                        ? "success"
                        : comm.status === "REVERSED"
                          ? "live"
                          : "warning"
                    }
                  >
                    {comm.status ?? "PENDING"}
                  </StatusBadge>
                </article>
              );
            })
          ) : (
            <p className="muted">{ledgerSearch ? "No commission entries match this search." : "No commission entries generated yet."}</p>
          )}
        </div>
      </Panel>
    </div>
  );
}
