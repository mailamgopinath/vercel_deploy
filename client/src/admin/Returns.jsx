// /admin/returns -- customers asking to return a delivered order.
// requested -> approved -> refunded   (or rejected)
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { RotateCcw } from "lucide-react";
import api, { errorMessage } from "../api";
import { useApi } from "./lib/useApi";
import { date, rupees } from "./lib/format";
import PageHeader from "./components/PageHeader";
import DataTable from "./components/DataTable";
import FilterDropdown from "./components/FilterDropdown";
import StatusBadge from "./components/StatusBadge";
import EmptyState from "./components/EmptyState";
import { useToast } from "./components/ToastNotification";
import { useConfirm } from "./components/ConfirmationModal";

// For each status: the buttons to show. [label, new status]
const nextSteps = {
  requested: [["Approve", "approved"], ["Reject", "rejected"]],
  approved: [["Mark refunded", "refunded"]],
  rejected: [],
  refunded: [],
};

function Returns() {
  const { data, loading, error, reload } = useApi("/admin/returns");
  const [filter, setFilter] = useState("all");
  const [busyId, setBusyId] = useState(null);
  const toast = useToast();
  const confirm = useConfirm();

  async function setStatus(item, status) {
    if (status === "refunded" || status === "rejected") {
      const yes = await confirm(
        status === "refunded"
          ? { title: "Mark as refunded?", message: `${rupees(item.order_total)} will be recorded as refunded and the items go back into stock. You still need to send the money to the customer yourself.`, confirmLabel: "Mark refunded" }
          : { title: "Reject this return?", message: `The request for order #${item.order_id} will be closed.`, confirmLabel: "Reject", danger: true }
      );
      if (!yes) return;
    }
    setBusyId(item.id);
    try {
      await api.put(`/admin/returns/${item.id}`, { status });
      toast.success(`Return ${status}`);
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  const shown = (data || []).filter((r) => filter === "all" || r.status === filter);

  const columns = [
    { key: "order", header: "Order", sort: (r) => r.order_id, render: (r) => <Link className="adm-link" to={`/admin/orders/${r.order_id}`}>#{r.order_id}</Link> },
    { key: "customer", header: "Customer", sort: (r) => r.customer_name, render: (r) => <>{r.customer_name}<small className="adm-sub">{r.customer_email}</small></> },
    { key: "reason", header: "Reason", render: (r) => <div className="adm-wrap">{r.reason}</div> },
    { key: "total", header: "Order total", align: "right", sort: (r) => Number(r.order_total), render: (r) => rupees(r.order_total) },
    { key: "date", header: "Requested", sort: (r) => new Date(r.created_at).getTime(), render: (r) => <span className="nowrap">{date(r.created_at)}</span> },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} label={r.status} /> },
    {
      key: "actions", header: "Actions", align: "right",
      render: (r) => (
        <div className="adm-row-actions">
          {(nextSteps[r.status] || []).map(([label, status]) => (
            <button key={status} type="button" className={`adm-btn small ${status === "rejected" ? "danger" : "primary"}`} disabled={busyId === r.id} onClick={() => setStatus(r, status)}>{label}</button>
          ))}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Refunds" crumbs={[["Payments", "/admin/payments"]]} subtitle="Return and refund requests from customers." />
      <div className="adm-card">
        <div className="adm-toolbar">
          <FilterDropdown label="Status" value={filter} onChange={setFilter}
            options={[["all", "All"], ["requested", "Requested"], ["approved", "Approved"], ["refunded", "Refunded"], ["rejected", "Rejected"]]} />
        </div>
        <DataTable columns={columns} rows={shown} loading={loading} error={error} onRetry={reload} resetKey={filter}
          empty={<EmptyState icon={RotateCcw} title="No return requests" />} />
      </div>
    </>
  );
}

export default Returns;
