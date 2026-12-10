// /admin/customers -- everyone who has signed up.
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, Pencil, UserCheck, UserX, Users } from "lucide-react";
import { useApi } from "./lib/useApi";
import { useCustomerStatus } from "./lib/useCustomerStatus";
import { date, rupees } from "./lib/format";
import PageHeader from "./components/PageHeader";
import DataTable from "./components/DataTable";
import SearchBar from "./components/SearchBar";
import FilterDropdown from "./components/FilterDropdown";
import StatusBadge from "./components/StatusBadge";
import EmptyState from "./components/EmptyState";
import CustomerModal from "./CustomerModal";

function Customers() {
  const { data, loading, error, reload } = useApi("/admin/customers");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [activity, setActivity] = useState("all");
  const [editing, setEditing] = useState(null);
  const toggle = useCustomerStatus(reload);

  const customers = data || [];
  const query = search.trim().toLowerCase();
  const shown = customers
    .filter((c) => !query || [c.name, c.email, c.phone].some((v) => v?.toLowerCase().includes(query)))
    .filter((c) => status === "all" || (c.status === "inactive" ? "inactive" : "active") === status)
    .filter((c) => activity === "all" || (activity === "buyers" ? c.order_count > 0 : c.order_count === 0));

  const columns = [
    {
      key: "name", header: "Customer", sort: (c) => c.name,
      render: (c) => (
        <div className="adm-product-cell">
          <i className="adm-avatar" aria-hidden="true">{c.name[0]?.toUpperCase()}</i>
          <Link to={`/admin/customers/${c.id}`}>{c.name}</Link>
        </div>
      ),
    },
    { key: "email", header: "Email", sort: (c) => c.email },
    { key: "phone", header: "Phone", render: (c) => c.phone || "—" },
    { key: "orders", header: "Orders", align: "right", sort: (c) => Number(c.order_count), render: (c) => c.order_count },
    { key: "spent", header: "Total spent", align: "right", sort: (c) => c.total_spent, render: (c) => rupees(c.total_spent) },
    { key: "joined", header: "Registered", sort: (c) => new Date(c.created_at).getTime(), render: (c) => <span className="nowrap">{date(c.created_at)}</span> },
    { key: "status", header: "Status", render: (c) => c.status === "inactive" ? <StatusBadge status="inactive" label="Inactive" /> : <StatusBadge status="active" label="Active" /> },
    {
      key: "actions", header: "Actions", align: "right",
      render: (c) => (
        <div className="adm-row-actions">
          <Link className="adm-icon-btn" title="View profile" aria-label={`View ${c.name}`} to={`/admin/customers/${c.id}`}><Eye size={16} /></Link>
          <button type="button" className="adm-icon-btn" title="Edit" aria-label={`Edit ${c.name}`} onClick={() => setEditing(c)}><Pencil size={16} /></button>
          {c.status === "inactive" ? (
            <button type="button" className="adm-icon-btn" title="Activate" aria-label={`Activate ${c.name}`} onClick={() => toggle(c)}><UserCheck size={16} /></button>
          ) : (
            <button type="button" className="adm-icon-btn danger" title="Deactivate" aria-label={`Deactivate ${c.name}`} onClick={() => toggle(c)}><UserX size={16} /></button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="All Customers" crumbs={[["Customers", "/admin/customers"]]} subtitle={data ? `${customers.length} registered customers` : ""} />
      <div className="adm-card">
        <div className="adm-toolbar">
          <SearchBar value={search} onChange={setSearch} placeholder="Search by name, email or phone" />
          <FilterDropdown label="Status" value={status} onChange={setStatus} options={[["all", "All"], ["active", "Active"], ["inactive", "Inactive"]]} />
          <FilterDropdown label="Activity" value={activity} onChange={setActivity} options={[["all", "All"], ["buyers", "Has ordered"], ["none", "No orders yet"]]} />
        </div>
        <DataTable
          columns={columns} rows={shown} loading={loading} error={error} onRetry={reload}
          resetKey={`${search}|${status}|${activity}`}
          empty={<EmptyState icon={Users} title="No customers found" message={customers.length ? "Try a different search or filter." : "Customers appear here after they sign up."} />}
        />
      </div>
      {editing && <CustomerModal customer={editing} onClose={() => setEditing(null)} onSaved={reload} />}
    </>
  );
}

export default Customers;
