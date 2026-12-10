// /admin/reviews -- hide or delete customer reviews.
import React, { useState } from "react";
import { Eye, EyeOff, Star, Trash2 } from "lucide-react";
import api, { errorMessage } from "../api";
import { useApi } from "./lib/useApi";
import { date } from "./lib/format";
import PageHeader from "./components/PageHeader";
import DashboardCard from "./components/DashboardCard";
import DataTable from "./components/DataTable";
import SearchBar from "./components/SearchBar";
import FilterDropdown from "./components/FilterDropdown";
import StatusBadge from "./components/StatusBadge";
import EmptyState from "./components/EmptyState";
import { useToast } from "./components/ToastNotification";
import { useConfirm } from "./components/ConfirmationModal";

function Stars({ rating }) {
  return (
    <span className="adm-stars" role="img" aria-label={`${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={14} className={n <= rating ? "on" : ""} aria-hidden="true" />)}
    </span>
  );
}

function Reviews() {
  const { data, loading, error, reload } = useApi("/admin/reviews");
  const [search, setSearch] = useState("");
  const [rating, setRating] = useState("all");
  const [status, setStatus] = useState("all");
  const toast = useToast();
  const confirm = useConfirm();

  async function change(review, value) {
    try {
      await api.put(`/admin/reviews/${review.id}`, { status: value });
      toast.success(value === "hidden" ? "Review hidden" : "Review is visible");
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  async function remove(review) {
    if (!(await confirm({ title: "Delete this review?", message: `${review.user_name}'s review of ${review.product_name} will be removed permanently.`, confirmLabel: "Delete", danger: true }))) return;
    try {
      await api.delete(`/admin/reviews/${review.id}`);
      toast.success("Review deleted");
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  const reviews = data || [];
  const query = search.trim().toLowerCase();
  const shown = reviews
    .filter((r) => !query || [r.product_name, r.user_name, r.comment].some((v) => v?.toLowerCase().includes(query)))
    .filter((r) => rating === "all" || String(r.rating) === rating)
    .filter((r) => status === "all" || r.status === status);
  const average = reviews.length ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1) : "—";

  const columns = [
    { key: "product", header: "Product", sort: (r) => r.product_name, render: (r) => r.product_name },
    { key: "customer", header: "Customer", sort: (r) => r.user_name, render: (r) => r.user_name },
    { key: "rating", header: "Rating", sort: (r) => r.rating, render: (r) => <Stars rating={r.rating} /> },
    { key: "comment", header: "Comment", render: (r) => <div className="adm-wrap">{r.comment || "—"}</div> },
    { key: "date", header: "Date", sort: (r) => new Date(r.created_at).getTime(), render: (r) => <span className="nowrap">{date(r.created_at)}</span> },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} label={r.status} /> },
    {
      key: "actions", header: "Actions", align: "right",
      render: (r) => (
        <div className="adm-row-actions">
          {r.status === "visible"
            ? <button type="button" className="adm-icon-btn" title="Hide" aria-label="Hide review" onClick={() => change(r, "hidden")}><EyeOff size={16} /></button>
            : <button type="button" className="adm-icon-btn" title="Show" aria-label="Show review" onClick={() => change(r, "visible")}><Eye size={16} /></button>}
          <button type="button" className="adm-icon-btn danger" title="Delete" aria-label="Delete review" onClick={() => remove(r)}><Trash2 size={16} /></button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Reviews & Ratings" subtitle="What customers say about your products." />
      <div className="adm-stats">
        <DashboardCard label="Average rating" value={average} icon={Star} tone="amber" />
        <DashboardCard label="Total reviews" value={reviews.length} />
        <DashboardCard label="Hidden" value={reviews.filter((r) => r.status === "hidden").length} />
      </div>
      <div className="adm-card">
        <div className="adm-toolbar">
          <SearchBar value={search} onChange={setSearch} placeholder="Search reviews" />
          <FilterDropdown label="Rating" value={rating} onChange={setRating} options={[["all", "All"], ...[5, 4, 3, 2, 1].map((n) => [String(n), `${n} stars`])]} />
          <FilterDropdown label="Status" value={status} onChange={setStatus} options={[["all", "All"], ["visible", "Visible"], ["hidden", "Hidden"]]} />
        </div>
        <DataTable columns={columns} rows={shown} loading={loading} error={error} onRetry={reload} resetKey={`${search}|${rating}|${status}`}
          empty={<EmptyState icon={Star} title="No reviews found" />} />
      </div>
    </>
  );
}

export default Reviews;
