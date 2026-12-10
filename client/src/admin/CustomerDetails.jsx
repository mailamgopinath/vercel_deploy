// /admin/customers/:id -- profile and order history.
import React, { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { IndianRupee, Pencil, ShoppingCart, UserCheck, UserX } from "lucide-react";
import { useApi } from "./lib/useApi";
import { useCustomerStatus } from "./lib/useCustomerStatus";
import { date, rupees } from "./lib/format";
import PageHeader from "./components/PageHeader";
import DashboardCard from "./components/DashboardCard";
import DataTable from "./components/DataTable";
import StatusBadge from "./components/StatusBadge";
import EmptyState, { ErrorState } from "./components/EmptyState";
import { Skeleton } from "./components/LoadingSpinner";
import CustomerModal from "./CustomerModal";

function CustomerDetails() {
  const { id } = useParams();
  const customers = useApi("/admin/customers");
  const orders = useApi("/admin/orders");
  const [editing, setEditing] = useState(false);
  const toggle = useCustomerStatus(customers.reload);

  if (customers.error) return <div className="adm-card"><ErrorState message={customers.error} onRetry={customers.reload} /></div>;
  if (customers.loading) return <div className="adm-card adm-pad"><Skeleton rows={6} height={30} /></div>;

  const customer = customers.data.find((c) => String(c.id) === id);
  if (!customer) {
    return <div className="adm-card"><EmptyState title="Customer not found" action={<Link className="adm-btn" to="/admin/customers">Back to customers</Link>} /></div>;
  }
  const history = (orders.data || []).filter((o) => String(o.user_id) === id);
  const inactive = customer.status === "inactive";

  const columns = [
    { key: "id", header: "Order ID", sort: (o) => o.id, render: (o) => <Link className="adm-link" to={`/admin/orders/${o.id}`}>#{o.id}</Link> },
    { key: "date", header: "Date", sort: (o) => new Date(o.created_at).getTime(), render: (o) => date(o.created_at) },
    { key: "items", header: "Items", render: (o) => o.items.map((item, i) => <div key={i}>{item.quantity} × {item.name}</div>) },
    { key: "status", header: "Status", render: (o) => <StatusBadge status={o.status} /> },
    { key: "total", header: "Total", align: "right", sort: (o) => Number(o.total), render: (o) => rupees(o.total) },
  ];

  return (
    <>
      <PageHeader
        title={customer.name}
        crumbs={[["Customers", "/admin/customers"]]}
        subtitle={`Customer since ${date(customer.created_at)}`}
        actions={
          <>
            <button type="button" className="adm-btn" onClick={() => setEditing(true)}><Pencil size={15} /> Edit</button>
            <button type="button" className={`adm-btn ${inactive ? "primary" : "danger"}`} onClick={() => toggle(customer)}>
              {inactive ? <><UserCheck size={15} /> Activate</> : <><UserX size={15} /> Deactivate</>}
            </button>
          </>
        }
      />

      <div className="adm-stats">
        <DashboardCard label="Total orders" value={customer.order_count} icon={ShoppingCart} />
        <DashboardCard label="Total spent" value={rupees(customer.total_spent)} icon={IndianRupee} tone="green" />
      </div>

      <section className="adm-card adm-form-section">
        <h2>Profile</h2>
        <dl className="adm-details">
          <div><dt>Email</dt><dd><a href={`mailto:${customer.email}`}>{customer.email}</a></dd></div>
          <div><dt>Phone</dt><dd>{customer.phone || "—"}</dd></div>
          <div><dt>Account</dt><dd><StatusBadge status={inactive ? "inactive" : "active"} label={inactive ? "Inactive" : "Active"} /></dd></div>
          <div><dt>Latest delivery address</dt><dd>{history[0]?.address || "—"}</dd></div>
        </dl>
      </section>

      <section className="adm-card">
        <header className="adm-card-head"><h2>Order history</h2></header>
        <DataTable columns={columns} rows={history} loading={orders.loading} error={orders.error} onRetry={orders.reload}
          empty={<EmptyState icon={ShoppingCart} title="No orders yet" />} />
      </section>

      {editing && <CustomerModal customer={customer} onClose={() => setEditing(false)} onSaved={customers.reload} />}
    </>
  );
}

export default CustomerDetails;
