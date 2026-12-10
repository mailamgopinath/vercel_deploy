// /admin/products -- search, filter, sort, view, edit, delete and bulk actions.
import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Eye, Package, Pencil, Plus, Star, Trash2 } from "lucide-react";
import api, { errorMessage } from "../api";
import { useApi } from "./lib/useApi";
import { date, rupees, sku } from "./lib/format";
import { getLowStockLimit } from "./lib/settings";
import PageHeader from "./components/PageHeader";
import DataTable from "./components/DataTable";
import SearchBar from "./components/SearchBar";
import FilterDropdown from "./components/FilterDropdown";
import StatusBadge from "./components/StatusBadge";
import EmptyState from "./components/EmptyState";
import Modal from "./components/Modal";
import { useToast } from "./components/ToastNotification";
import { useConfirm } from "./components/ConfirmationModal";

const sorts = {
  newest: (a, b) => b.id - a.id,
  oldest: (a, b) => a.id - b.id,
  name: (a, b) => a.name.localeCompare(b.name),
  priceLow: (a, b) => a.price - b.price,
  priceHigh: (a, b) => b.price - a.price,
  stockLow: (a, b) => a.stock - b.stock,
};

function imageList(product) {
  try {
    const list = JSON.parse(product.images || "[]");
    if (list.length) return list;
  } catch { /* old data: use the main picture */ }
  return product.image ? [product.image] : [];
}

function Products() {
  const { data, loading, error, reload } = useApi("/admin/products");
  const [params] = useSearchParams();
  const urlSearch = params.get("q") || ""; // set by the search box in the top bar
  const [search, setSearch] = useState(urlSearch);
  useEffect(() => setSearch(urlSearch), [urlSearch]);
  const [category, setCategory] = useState("all");
  const [availability, setAvailability] = useState("all");
  const [sort, setSort] = useState("newest");
  const [selected, setSelected] = useState([]);
  const [viewing, setViewing] = useState(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const confirm = useConfirm();

  const products = data || [];
  const limit = getLowStockLimit();
  const categories = [...new Set(products.map((p) => p.category))].sort();

  const query = search.trim().toLowerCase();
  const shown = products
    .filter((p) => !query || [p.name, p.brand, sku(p.id)].some((v) => v?.toLowerCase().includes(query)))
    .filter((p) => category === "all" || p.category === category)
    .filter((p) => {
      if (availability === "in") return p.stock >= limit;
      if (availability === "low") return p.stock > 0 && p.stock < limit;
      if (availability === "out") return p.stock === 0;
      if (availability === "active" || availability === "inactive") return p.status === availability;
      return true;
    })
    .sort(sorts[sort]);

  async function remove(product) {
    const yes = await confirm({
      title: "Delete product?",
      message: `"${product.name}" will be removed permanently.`,
      confirmLabel: "Delete",
      danger: true,
    });
    if (!yes) return;
    try {
      await api.delete(`/admin/products/${product.id}`);
      setSelected((ids) => ids.filter((id) => id !== product.id));
      toast.success("Product deleted");
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  async function bulkStatus(status) {
    setBusy(true);
    try {
      await api.put("/admin/products/bulk-status", { ids: selected, status });
      toast.success(`${selected.length} product(s) set to ${status}`);
      setSelected([]);
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function bulkDelete() {
    const yes = await confirm({
      title: `Delete ${selected.length} product(s)?`,
      message: "This can't be undone. Products that appear in past orders will be kept.",
      confirmLabel: "Delete",
      danger: true,
    });
    if (!yes) return;
    setBusy(true);
    const failed = [];
    for (const id of selected) {
      try {
        await api.delete(`/admin/products/${id}`);
      } catch {
        failed.push(id);
      }
    }
    const deleted = selected.length - failed.length;
    if (deleted) toast.success(`${deleted} product(s) deleted`);
    if (failed.length) toast.error(`${failed.length} couldn't be deleted (they are in past orders). Set them to Inactive instead.`);
    setSelected(failed);
    await reload();
    setBusy(false);
  }

  const columns = [
    {
      key: "name", header: "Product", sort: (p) => p.name,
      render: (p) => (
        <div className="adm-product-cell">
          {p.image ? <img src={p.image} alt="" loading="lazy" /> : <i><Package size={18} /></i>}
          <div>
            <Link to={`/admin/products/${p.id}/edit`}>{p.name}</Link>
            <small>
              {p.brand || "No brand"}
              {Boolean(p.featured) && <span className="adm-featured"><Star size={11} /> Featured</span>}
            </small>
          </div>
        </div>
      ),
    },
    { key: "sku", header: "SKU", sort: (p) => p.id, render: (p) => <code>{sku(p.id)}</code> },
    { key: "category", header: "Category", sort: (p) => p.category, render: (p) => <>{p.category}{p.sub_category && <small className="adm-sub">{p.sub_category}</small>}</> },
    {
      key: "price", header: "Price", align: "right", sort: (p) => p.price,
      render: (p) => <>{rupees(p.price)}{p.discount > 0 && <small className="adm-sub"><s>{rupees(p.old_price)}</s></small>}</>,
    },
    {
      key: "stock", header: "Stock", align: "right", sort: (p) => p.stock,
      render: (p) => p.stock === 0 ? <StatusBadge status="out" label="Out of stock" /> : p.stock < limit ? <StatusBadge status="low" label={`${p.stock} low`} /> : p.stock,
    },
    { key: "status", header: "Status", sort: (p) => p.status, render: (p) => <StatusBadge status={p.status} label={p.status === "active" ? "Active" : "Inactive"} /> },
    { key: "created", header: "Created", sort: (p) => new Date(p.created_at).getTime(), render: (p) => <span className="nowrap">{date(p.created_at)}</span> },
    {
      key: "actions", header: "Actions", align: "right",
      render: (p) => (
        <div className="adm-row-actions">
          <button type="button" className="adm-icon-btn" title="View" aria-label={`View ${p.name}`} onClick={() => setViewing(p)}><Eye size={16} /></button>
          <Link className="adm-icon-btn" title="Edit" aria-label={`Edit ${p.name}`} to={`/admin/products/${p.id}/edit`}><Pencil size={16} /></Link>
          <button type="button" className="adm-icon-btn danger" title="Delete" aria-label={`Delete ${p.name}`} onClick={() => remove(p)}><Trash2 size={16} /></button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="All Products"
        crumbs={[["Products", "/admin/products"]]}
        subtitle={data ? `${products.length} products in your store` : ""}
        actions={<Link to="/admin/products/new" className="adm-btn primary"><Plus size={16} /> Add product</Link>}
      />

      <div className="adm-card">
        <div className="adm-toolbar">
          <SearchBar value={search} onChange={setSearch} placeholder="Search by name, SKU or brand" />
          <FilterDropdown label="Category" value={category} onChange={setCategory} options={[["all", "All"], ...categories.map((c) => [c, c])]} />
          <FilterDropdown label="Availability" value={availability} onChange={setAvailability}
            options={[["all", "All"], ["in", "In stock"], ["low", "Low stock"], ["out", "Out of stock"], ["active", "Active"], ["inactive", "Inactive"]]} />
          <FilterDropdown label="Sort" value={sort} onChange={setSort}
            options={[["newest", "Newest"], ["oldest", "Oldest"], ["name", "Name A–Z"], ["priceLow", "Price: low to high"], ["priceHigh", "Price: high to low"], ["stockLow", "Lowest stock"]]} />
        </div>

        {selected.length > 0 && (
          <div className="adm-bulk" role="region" aria-label="Bulk actions">
            <strong>{selected.length} selected</strong>
            <button type="button" className="adm-btn small" disabled={busy} onClick={() => bulkStatus("active")}>Set active</button>
            <button type="button" className="adm-btn small" disabled={busy} onClick={() => bulkStatus("inactive")}>Set inactive</button>
            <button type="button" className="adm-btn small danger" disabled={busy} onClick={bulkDelete}>Delete</button>
            <button type="button" className="adm-btn small ghost" disabled={busy} onClick={() => setSelected([])}>Clear</button>
          </div>
        )}

        <DataTable
          columns={columns} rows={shown} loading={loading} error={error} onRetry={reload}
          selected={selected} onSelect={setSelected} resetKey={`${search}|${category}|${availability}|${sort}`}
          empty={products.length === 0
            ? <EmptyState icon={Package} title="No products yet" message="Add your first product to start selling." action={<Link to="/admin/products/new" className="adm-btn primary">Add product</Link>} />
            : <EmptyState title="No products match" message="Try a different search or filter." />}
        />
      </div>

      {viewing && (
        <Modal title={viewing.name} onClose={() => setViewing(null)}>
          {imageList(viewing).length > 0 && (
            <div className="adm-gallery">{imageList(viewing).map((src) => <img key={src} src={src} alt={viewing.name} />)}</div>
          )}
          <p className="adm-modal-text">{viewing.description || "No description."}</p>
          <dl className="adm-details">
            <div><dt>SKU</dt><dd>{sku(viewing.id)}</dd></div>
            <div><dt>Category</dt><dd>{viewing.category}{viewing.sub_category && ` › ${viewing.sub_category}`}</dd></div>
            <div><dt>Brand</dt><dd>{viewing.brand || "—"}</dd></div>
            <div><dt>Price</dt><dd>{rupees(viewing.price)}{viewing.discount > 0 && ` (${viewing.discount}% off ${rupees(viewing.old_price)})`}</dd></div>
            <div><dt>Stock</dt><dd>{viewing.stock}</dd></div>
            <div><dt>Size / Color</dt><dd>{[viewing.size, viewing.color].filter(Boolean).join(" / ") || "—"}</dd></div>
            <div><dt>Status</dt><dd>{viewing.status === "active" ? "Active" : "Inactive"}</dd></div>
            <div><dt>Rating</dt><dd>{Number(viewing.rating)} / 5</dd></div>
          </dl>
          <div className="adm-modal-actions">
            <button type="button" className="adm-btn" onClick={() => setViewing(null)}>Close</button>
            <Link className="adm-btn primary" to={`/admin/products/${viewing.id}/edit`}>Edit product</Link>
          </div>
        </Modal>
      )}
    </>
  );
}

export default Products;
