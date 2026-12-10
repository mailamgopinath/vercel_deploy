// /admin/inventory -- stock for each size + color.     Example:  T-Shirt | M | Black | 25
// /admin/inventory/low-stock -- products that are running out.
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Boxes, Check, Pencil, Trash2, X } from "lucide-react";
import api, { errorMessage } from "../api";
import { useApi } from "./lib/useApi";
import { applyServerErrors, stockSchema } from "./lib/schemas";
import { sku } from "./lib/format";
import { getLowStockLimit } from "./lib/settings";
import PageHeader from "./components/PageHeader";
import DataTable from "./components/DataTable";
import SearchBar from "./components/SearchBar";
import FormInput from "./components/FormInput";
import FormSelect from "./components/FormSelect";
import StatusBadge from "./components/StatusBadge";
import EmptyState from "./components/EmptyState";
import LoadingSpinner from "./components/LoadingSpinner";
import { useToast } from "./components/ToastNotification";
import { useConfirm } from "./components/ConfirmationModal";

function stockBadge(stock, limit) {
  if (stock === 0) return <StatusBadge status="out" label="Out of stock" />;
  if (stock < limit) return <StatusBadge status="low" label="Low" />;
  return <StatusBadge status="instock" label="In stock" />;
}

export function LowStock() {
  const { data, loading, error, reload } = useApi("/admin/products");
  const limit = getLowStockLimit();
  const rows = (data || []).filter((p) => p.stock < limit).sort((a, b) => a.stock - b.stock);

  const columns = [
    {
      key: "name", header: "Product", sort: (p) => p.name,
      render: (p) => (
        <div className="adm-product-cell">
          {p.image ? <img src={p.image} alt="" /> : <i><Boxes size={18} /></i>}
          <div><Link to={`/admin/products/${p.id}/edit`}>{p.name}</Link><small>{sku(p.id)}</small></div>
        </div>
      ),
    },
    { key: "category", header: "Category", sort: (p) => p.category },
    { key: "stock", header: "Stock", align: "right", sort: (p) => p.stock, render: (p) => p.stock },
    { key: "level", header: "Level", render: (p) => stockBadge(p.stock, limit) },
    { key: "actions", header: "Actions", align: "right", render: (p) => <Link className="adm-btn small" to={`/admin/products/${p.id}/edit`}>Restock</Link> },
  ];

  return (
    <>
      <PageHeader title="Low Stock" crumbs={[["Inventory", "/admin/inventory"]]} subtitle={`Products with fewer than ${limit} left. You can change this number in Settings.`} />
      <div className="adm-card">
        <DataTable columns={columns} rows={rows} loading={loading} error={error} onRetry={reload}
          empty={<EmptyState icon={Boxes} title="Nothing is running low" message={`Every product has ${limit} or more in stock.`} />} />
      </div>
    </>
  );
}

function Inventory() {
  const rows = useApi("/admin/inventory");
  const products = useApi("/admin/products");
  const sizes = useApi("/admin/sizes");
  const colors = useApi("/admin/colors");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null); // { id, stock }
  const toast = useToast();
  const confirm = useConfirm();
  const limit = getLowStockLimit();

  const { register, handleSubmit, reset, getValues, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(stockSchema),
    defaultValues: { product_id: "", size: "", color: "", stock: "" },
  });

  async function add(values) {
    try {
      await api.post("/admin/inventory", values);
      toast.success("Stock saved");
      reset({ ...getValues(), stock: "" });
      await rows.reload();
    } catch (err) {
      applyServerErrors(err, setError);
      toast.error(errorMessage(err));
    }
  }

  async function saveStock() {
    if (!/^\d+$/.test(editing.stock)) {
      toast.error("Stock must be a whole number, 0 or more");
      return;
    }
    try {
      await api.put(`/admin/inventory/${editing.id}`, { stock: editing.stock });
      toast.success("Stock updated");
      setEditing(null);
      await rows.reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  async function remove(row) {
    const yes = await confirm({
      title: "Remove stock row?",
      message: `${row.product_name} (${row.size}, ${row.color}) will no longer be tracked separately.`,
      confirmLabel: "Remove",
      danger: true,
    });
    if (!yes) return;
    try {
      await api.delete(`/admin/inventory/${row.id}`);
      toast.success("Removed");
      await rows.reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  const query = search.trim().toLowerCase();
  const shown = (rows.data || []).filter((r) => !query || [r.product_name, r.size, r.color].some((v) => v?.toLowerCase().includes(query)));

  const columns = [
    { key: "product", header: "Product", sort: (r) => r.product_name, render: (r) => r.product_name },
    { key: "size", header: "Size", sort: (r) => r.size },
    { key: "color", header: "Color", sort: (r) => r.color },
    {
      key: "stock", header: "Stock", align: "right", sort: (r) => r.stock,
      render: (r) => editing?.id === r.id ? (
        <input className="adm-input adm-stock-input" type="number" min="0" autoFocus aria-label="New stock" value={editing.stock}
          onChange={(e) => setEditing({ id: r.id, stock: e.target.value })}
          onKeyDown={(e) => { if (e.key === "Enter") saveStock(); if (e.key === "Escape") setEditing(null); }} />
      ) : r.stock,
    },
    { key: "level", header: "Level", render: (r) => stockBadge(r.stock, limit) },
    {
      key: "actions", header: "Actions", align: "right",
      render: (r) => (
        <div className="adm-row-actions">
          {editing?.id === r.id ? (
            <>
              <button type="button" className="adm-icon-btn" aria-label="Save stock" title="Save" onClick={saveStock}><Check size={16} /></button>
              <button type="button" className="adm-icon-btn" aria-label="Cancel" title="Cancel" onClick={() => setEditing(null)}><X size={16} /></button>
            </>
          ) : (
            <>
              <button type="button" className="adm-icon-btn" aria-label="Edit stock" title="Edit stock" onClick={() => setEditing({ id: r.id, stock: String(r.stock) })}><Pencil size={16} /></button>
              <button type="button" className="adm-icon-btn danger" aria-label="Remove" title="Remove" onClick={() => remove(r)}><Trash2 size={16} /></button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Stock Management" crumbs={[["Inventory", "/admin/inventory"]]} subtitle="Track stock for each size and color." />

      <section className="adm-card adm-form-section">
        <h2>Add or update stock</h2>
        <p className="adm-hint">Adding a size + color that already exists updates its stock. A product's total stock is the sum of its rows.</p>
        <form onSubmit={handleSubmit(add)} noValidate className="adm-row-form">
          <FormSelect label="Product" required placeholder="Select a product" error={errors.product_id?.message}
            options={(products.data || []).map((p) => [String(p.id), p.name])} {...register("product_id")} />
          <FormSelect label="Size" required placeholder="Select" error={errors.size?.message} options={(sizes.data || []).map((s) => s.name)} {...register("size")} />
          <FormSelect label="Color" required placeholder="Select" error={errors.color?.message} options={(colors.data || []).map((c) => c.name)} {...register("color")} />
          <FormInput label="Stock quantity" required type="number" min="0" placeholder="0" error={errors.stock?.message} {...register("stock")} />
          <button type="submit" className="adm-btn primary" disabled={isSubmitting}>
            {isSubmitting && <LoadingSpinner size={15} label="Saving" />} Save stock
          </button>
        </form>
      </section>

      <div className="adm-card">
        <div className="adm-toolbar"><SearchBar value={search} onChange={setSearch} placeholder="Search by product, size or color" /></div>
        <DataTable columns={columns} rows={shown} loading={rows.loading} error={rows.error} onRetry={rows.reload} resetKey={search}
          empty={<EmptyState icon={Boxes} title="No size or color stock yet" message="Products without rows use the single stock number from the product form." />} />
      </div>
    </>
  );
}

export default Inventory;
