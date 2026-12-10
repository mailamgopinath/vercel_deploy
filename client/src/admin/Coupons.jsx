// /admin/coupons -- discount codes customers type in the cart.
import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus, TicketPercent, Trash2 } from "lucide-react";
import api, { errorMessage } from "../api";
import { useApi } from "./lib/useApi";
import { applyServerErrors, couponSchema } from "./lib/schemas";
import { date, dayKey, rupees } from "./lib/format";
import PageHeader from "./components/PageHeader";
import DataTable from "./components/DataTable";
import SearchBar from "./components/SearchBar";
import StatusBadge from "./components/StatusBadge";
import EmptyState from "./components/EmptyState";
import Modal from "./components/Modal";
import FormInput from "./components/FormInput";
import FormSelect from "./components/FormSelect";
import LoadingSpinner from "./components/LoadingSpinner";
import { useToast } from "./components/ToastNotification";
import { useConfirm } from "./components/ConfirmationModal";

const emptyValues = { code: "", discount_percent: "", min_order: "0", max_uses: "", expires_at: "", active: "1" };

function CouponForm({ coupon, onClose, onSaved }) {
  const toast = useToast();
  const [formError, setFormError] = useState("");
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(couponSchema),
    defaultValues: coupon
      ? {
          code: coupon.code,
          discount_percent: String(coupon.discount_percent),
          min_order: String(coupon.min_order),
          max_uses: coupon.max_uses === null ? "" : String(coupon.max_uses),
          expires_at: coupon.expires_at ? dayKey(coupon.expires_at) : "",
          active: coupon.active ? "1" : "0",
        }
      : emptyValues,
  });

  async function save(values) {
    setFormError("");
    try {
      if (coupon) await api.put(`/admin/coupons/${coupon.id}`, values);
      else await api.post("/admin/coupons", values);
      toast.success(coupon ? "Coupon updated" : "Coupon added");
      await onSaved();
      onClose();
    } catch (err) {
      applyServerErrors(err, setError);
      setFormError(errorMessage(err));
    }
  }

  const error = (field) => errors[field]?.message;

  return (
    <Modal title={coupon ? "Edit coupon" : "Add coupon"} onClose={onClose}>
      <form onSubmit={handleSubmit(save)} noValidate>
        {formError && <div className="adm-alert error" role="alert">{formError}</div>}
        <div className="adm-fields-2">
          <FormInput label="Code" required placeholder="SAVE10" error={error("code")} {...register("code")} />
          <FormInput label="Discount (%)" required type="number" min="1" max="90" placeholder="10" error={error("discount_percent")} {...register("discount_percent")} />
          <FormInput label="Minimum order (₹)" required type="number" min="0" error={error("min_order")} {...register("min_order")} />
          <FormInput label="Max uses" type="number" min="1" placeholder="Unlimited" error={error("max_uses")} {...register("max_uses")} />
          <FormInput label="Expires on" type="date" hint="Leave empty for no expiry." error={error("expires_at")} {...register("expires_at")} />
          <FormSelect label="Status" options={[["1", "Active"], ["0", "Inactive"]]} {...register("active")} />
        </div>
        <div className="adm-modal-actions">
          <button type="button" className="adm-btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="adm-btn primary" disabled={isSubmitting}>
            {isSubmitting && <LoadingSpinner size={15} label="Saving" />} {coupon ? "Save changes" : "Add coupon"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function Coupons() {
  const { data, loading, error, reload } = useApi("/admin/coupons");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(undefined); // undefined = closed, null = new
  const toast = useToast();
  const confirm = useConfirm();

  async function remove(coupon) {
    if (!(await confirm({ title: `Delete coupon ${coupon.code}?`, message: "Customers won't be able to use it any more.", confirmLabel: "Delete", danger: true }))) return;
    try {
      await api.delete(`/admin/coupons/${coupon.id}`);
      toast.success("Coupon deleted");
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  const shown = (data || []).filter((c) => c.code.toLowerCase().includes(search.trim().toLowerCase()));
  const addButton = <button type="button" className="adm-btn primary" onClick={() => setEditing(null)}><Plus size={16} /> Add coupon</button>;

  const columns = [
    { key: "code", header: "Code", sort: (c) => c.code, render: (c) => <code className="adm-code">{c.code}</code> },
    { key: "discount", header: "Discount", sort: (c) => c.discount_percent, render: (c) => `${c.discount_percent}%` },
    { key: "min", header: "Min order", sort: (c) => c.min_order, render: (c) => rupees(c.min_order) },
    { key: "used", header: "Used", sort: (c) => c.used_count, render: (c) => <>{c.used_count}{c.max_uses !== null && ` / ${c.max_uses}`}</> },
    { key: "expires", header: "Expires", render: (c) => (c.expires_at ? date(c.expires_at) : "Never") },
    { key: "status", header: "Status", render: (c) => <StatusBadge status={c.active ? "active" : "inactive"} label={c.active ? "Active" : "Inactive"} /> },
    {
      key: "actions", header: "Actions", align: "right",
      render: (c) => (
        <div className="adm-row-actions">
          <button type="button" className="adm-icon-btn" title="Edit" aria-label={`Edit ${c.code}`} onClick={() => setEditing(c)}><Pencil size={16} /></button>
          <button type="button" className="adm-icon-btn danger" title="Delete" aria-label={`Delete ${c.code}`} onClick={() => remove(c)}><Trash2 size={16} /></button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Coupons & Discounts" subtitle="Discount codes customers type in the cart." actions={addButton} />
      <div className="adm-card">
        <div className="adm-toolbar"><SearchBar value={search} onChange={setSearch} placeholder="Search codes" /></div>
        <DataTable columns={columns} rows={shown} loading={loading} error={error} onRetry={reload} resetKey={search}
          empty={<EmptyState icon={TicketPercent} title="No coupons found" action={addButton} />} />
      </div>
      {editing !== undefined && <CouponForm coupon={editing} onClose={() => setEditing(undefined)} onSaved={reload} />}
    </>
  );
}

export default Coupons;
