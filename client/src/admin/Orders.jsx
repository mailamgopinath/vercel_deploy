// /admin/orders -- every order: search, filter, move it along, or cancel it.
import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Eye, FileText, ShoppingCart, XCircle } from "lucide-react";
import { useApi } from "./lib/useApi";
import { useOrderStatus } from "./lib/useOrderStatus";
import { allowedStatuses, date, dayKey, nextStatus, orderStatusLabels, rupees } from "./lib/format";
import PageHeader from "./components/PageHeader";
import DataTable from "./components/DataTable";
import SearchBar from "./components/SearchBar";
import StatusBadge from "./components/StatusBadge";
import EmptyState from "./components/EmptyState";

const titles = { all: "All Orders", placed: "Pending Orders", delivered: "Completed Orders", cancelled: "Cancelled Orders" };

function Orders() {
  const { data, loading, error, reload } = useApi("/admin/orders");
  const [params, setParams] = useSearchParams();
  const filter = params.get("status") || "all";
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const { setStatus, busyId } = useOrderStatus(reload);

  const orders = data || [];
  const query = search.trim().toLowerCase().replace(/^#/, "");
  const matching = orders
    .filter((o) => !query || String(o.id) === query || [o.customer_name, o.customer_email].some((v) => v?.toLowerCase().includes(query)))
    .filter((o) => !from || dayKey(o.created_at) >= from)
    .filter((o) => !to || dayKey(o.created_at) <= to);
  const shown = filter === "all" ? matching : matching.filter((o) => o.status === filter);

  const tabs = [["all", "All"], ...Object.entries(orderStatusLabels)];

  const columns = [
    { key: "id", header: "Order ID", sort: (o) => o.id, render: (o) => <Link className="adm-link" to={`/admin/orders/${o.id}`}>#{o.id}</Link> },
    {
      key: "customer", header: "Customer", sort: (o) => o.customer_name,
      render: (o) => <><Link to={`/admin/customers/${o.user_id}`}>{o.customer_name}</Link><small className="adm-sub">{o.customer_email}</small></>,
    },
    { key: "date", header: "Order date", sort: (o) => new Date(o.created_at).getTime(), render: (o) => <span className="nowrap">{date(o.created_at)}</span> },
    { key: "total", header: "Total", align: "right", sort: (o) => Number(o.total), render: (o) => rupees(o.total) },
    {
      key: "payment", header: "Payment",
      render: (o) => <><StatusBadge status={o.payment_status} label={o.payment_status} /><small className="adm-sub">{o.payment_method === "razorpay" ? "Online" : "Cash on delivery"}</small></>,
    },
    { key: "status", header: "Order status", sort: (o) => o.status, render: (o) => <StatusBadge status={o.status} /> },
    {
      key: "actions", header: "Actions", align: "right",
      render: (o) => {
        const next = nextStatus(o.status);
        return (
          <div className="adm-row-actions">
            {next && (
              <button type="button" className="adm-btn small" disabled={busyId === o.id} onClick={() => setStatus(o, next)}>
                Mark {orderStatusLabels[next].toLowerCase()}
              </button>
            )}
            <Link className="adm-icon-btn" title="View order" aria-label={`View order ${o.id}`} to={`/admin/orders/${o.id}`}><Eye size={16} /></Link>
            <Link className="adm-icon-btn" title="Invoice" aria-label={`Invoice for order ${o.id}`} to={`/admin/orders/${o.id}/invoice`}><FileText size={16} /></Link>
            {allowedStatuses(o.status).includes("cancelled") && (
              <button type="button" className="adm-icon-btn danger" title="Cancel order" aria-label={`Cancel order ${o.id}`} disabled={busyId === o.id} onClick={() => setStatus(o, "cancelled")}><XCircle size={16} /></button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <>
      <PageHeader title={titles[filter] || `${orderStatusLabels[filter] || ""} Orders`} crumbs={[["Orders", "/admin/orders"]]} subtitle="Confirm, ship and track customer orders." />

      <div className="adm-card">
        <div className="adm-tabs" role="group" aria-label="Filter by status">
          {tabs.map(([value, label]) => (
            <button key={value} type="button" className={filter === value ? "active" : ""} aria-pressed={filter === value}
              onClick={() => setParams(value === "all" ? {} : { status: value })}>
              {label} <span>{value === "all" ? matching.length : matching.filter((o) => o.status === value).length}</span>
            </button>
          ))}
        </div>

        <div className="adm-toolbar">
          <SearchBar value={search} onChange={setSearch} placeholder="Search by order ID, name or email" />
          <label className="adm-filter"><span>From</span><input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></label>
          <label className="adm-filter"><span>To</span><input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></label>
          {(search || from || to) && <button type="button" className="adm-btn ghost" onClick={() => { setSearch(""); setFrom(""); setTo(""); }}>Reset</button>}
        </div>

        <DataTable
          columns={columns} rows={shown} loading={loading} error={error} onRetry={reload}
          resetKey={`${filter}|${search}|${from}|${to}`}
          empty={<EmptyState icon={ShoppingCart} title="No orders found" message={orders.length ? "Try a different search, date or status." : "Orders appear here when customers buy something."} />}
        />
      </div>
    </>
  );
}

export default Orders;
