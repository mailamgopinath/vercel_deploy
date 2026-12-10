// /admin/payments -- money received, still to come, and failed. Built from the orders.
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Clock, CreditCard, RotateCcw } from "lucide-react";
import { useApi } from "./lib/useApi";
import { date, isSale, paymentMethod, rupees } from "./lib/format";
import PageHeader from "./components/PageHeader";
import DashboardCard from "./components/DashboardCard";
import DataTable from "./components/DataTable";
import SearchBar from "./components/SearchBar";
import FilterDropdown from "./components/FilterDropdown";
import StatusBadge from "./components/StatusBadge";
import EmptyState from "./components/EmptyState";

function Payments() {
  const orders = useApi("/admin/orders");
  const returns = useApi("/admin/returns");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [method, setMethod] = useState("all");

  const all = orders.data || [];
  const sum = (list) => list.reduce((total, o) => total + Number(o.total), 0);
  const paid = all.filter((o) => o.payment_status === "paid" && isSale(o));
  const pending = all.filter((o) => o.payment_status === "pending" && isSale(o));
  const refunded = (returns.data || []).filter((r) => r.status === "refunded").reduce((total, r) => total + Number(r.refund_amount), 0);

  const query = search.trim().toLowerCase().replace(/^#/, "");
  const shown = all
    .filter((o) => !query || String(o.id) === query || [o.customer_name, o.razorpay_payment_id].some((v) => v?.toLowerCase().includes(query)))
    .filter((o) => status === "all" || o.payment_status === status)
    .filter((o) => method === "all" || o.payment_method === method);

  const columns = [
    { key: "id", header: "Order", sort: (o) => o.id, render: (o) => <Link className="adm-link" to={`/admin/orders/${o.id}`}>#{o.id}</Link> },
    { key: "customer", header: "Customer", sort: (o) => o.customer_name, render: (o) => o.customer_name },
    { key: "date", header: "Date", sort: (o) => new Date(o.created_at).getTime(), render: (o) => <span className="nowrap">{date(o.created_at)}</span> },
    { key: "method", header: "Method", render: (o) => paymentMethod(o.payment_method) },
    { key: "reference", header: "Payment ID", render: (o) => o.razorpay_payment_id ? <code>{o.razorpay_payment_id}</code> : "—" },
    { key: "amount", header: "Amount", align: "right", sort: (o) => Number(o.total), render: (o) => rupees(o.total) },
    { key: "status", header: "Payment", render: (o) => <StatusBadge status={o.payment_status} label={o.payment_status} /> },
    { key: "order", header: "Order status", render: (o) => <StatusBadge status={o.status} /> },
  ];

  return (
    <>
      <PageHeader title="Payment History" crumbs={[["Payments", "/admin/payments"]]} subtitle="Payment details for every order."
        actions={<Link to="/admin/returns" className="adm-btn"><RotateCcw size={15} /> Refunds</Link>} />

      <div className="adm-stats">
        <DashboardCard label="Paid online" value={rupees(sum(paid))} icon={CheckCircle2} tone="green" note={`${paid.length} payments`} />
        <DashboardCard label="Awaiting payment" value={rupees(sum(pending))} icon={Clock} tone="amber" note={`${pending.length} orders, mostly cash on delivery`} />
        <DashboardCard label="Refunded" value={rupees(refunded)} icon={RotateCcw} tone="red" to="/admin/returns" />
      </div>

      <div className="adm-card">
        <div className="adm-toolbar">
          <SearchBar value={search} onChange={setSearch} placeholder="Search by order ID, customer or payment ID" />
          <FilterDropdown label="Status" value={status} onChange={setStatus} options={[["all", "All"], ["paid", "Paid"], ["pending", "Pending"], ["failed", "Failed"]]} />
          <FilterDropdown label="Method" value={method} onChange={setMethod} options={[["all", "All"], ["razorpay", "Online"], ["cod", "Cash on delivery"]]} />
        </div>
        <DataTable columns={columns} rows={shown} loading={orders.loading} error={orders.error} onRetry={orders.reload}
          resetKey={`${search}|${status}|${method}`}
          empty={<EmptyState icon={CreditCard} title="No payments found" />} />
      </div>
    </>
  );
}

export default Payments;
