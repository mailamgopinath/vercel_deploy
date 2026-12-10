// One page that manages a simple list: categories, brands, sizes or colors.
// App.jsx uses it four times with different props, e.g.
//   <Lists title="Brands" endpoint="brands" singular="brand" />
// Pass withParent to let each row choose a parent (this is how sub categories work).

import React, { useEffect, useState } from "react";
import { Check, Pencil, Plus, Tags, Trash2, X } from "lucide-react";
import api, { errorMessage } from "../api";
import { useApi } from "./lib/useApi";
import PageHeader from "./components/PageHeader";
import DataTable from "./components/DataTable";
import SearchBar from "./components/SearchBar";
import FormInput from "./components/FormInput";
import FormSelect from "./components/FormSelect";
import EmptyState from "./components/EmptyState";
import LoadingSpinner from "./components/LoadingSpinner";
import { useToast } from "./components/ToastNotification";
import { useConfirm } from "./components/ConfirmationModal";

function Lists({ title, endpoint, singular, withParent = false }) {
  const { data, loading, error, reload } = useApi(`/admin/${endpoint}`);
  const [name, setName] = useState("");
  const [parent, setParent] = useState("");
  const [nameError, setNameError] = useState("");
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null); // { id, name }
  const toast = useToast();
  const confirm = useConfirm();

  // Start fresh when the admin switches to a different list (e.g. Brands -> Sizes).
  useEffect(() => {
    setName(""); setParent(""); setNameError(""); setSearch(""); setEditing(null);
  }, [endpoint]);

  const rows = data || [];
  const maxLength = { sizes: 20, colors: 50 }[endpoint] || 80;
  const parentName = (id) => rows.find((r) => r.id === id)?.name || "";

  async function add(event) {
    event.preventDefault();
    if (!name.trim()) return setNameError("Name is required");
    setNameError("");
    setSaving(true);
    try {
      await api.post(`/admin/${endpoint}`, { name: name.trim(), parent_id: parent || null });
      toast.success(`Added "${name.trim()}"`);
      setName("");
      setParent("");
      await reload();
    } catch (err) {
      setNameError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function saveEdit(row) {
    if (!editing.name.trim()) return toast.error("Name is required");
    try {
      await api.put(`/admin/${endpoint}/${row.id}`, { name: editing.name.trim(), parent_id: row.parent_id });
      toast.success("Saved");
      setEditing(null);
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  async function remove(row) {
    if (!(await confirm({ title: `Delete "${row.name}"?`, message: "Products that already use it keep the text, but you can't pick it for new ones.", confirmLabel: "Delete", danger: true }))) return;
    try {
      await api.delete(`/admin/${endpoint}/${row.id}`);
      toast.success("Deleted");
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  const shown = rows.filter((r) => r.name.toLowerCase().includes(search.trim().toLowerCase()));

  const columns = [
    {
      key: "name", header: "Name", sort: (r) => r.name,
      render: (r) => editing?.id === r.id ? (
        <input className="adm-input" autoFocus aria-label="New name" maxLength={maxLength} value={editing.name}
          onChange={(e) => setEditing({ id: r.id, name: e.target.value })}
          onKeyDown={(e) => { if (e.key === "Enter") saveEdit(r); if (e.key === "Escape") setEditing(null); }} />
      ) : r.name,
    },
    ...(withParent ? [{
      key: "type", header: "Type", sort: (r) => (r.parent_id ? parentName(r.parent_id) : ""),
      render: (r) => (r.parent_id ? `Sub category of ${parentName(r.parent_id)}` : <strong>Main category</strong>),
    }] : []),
    {
      key: "actions", header: "Actions", align: "right",
      render: (r) => (
        <div className="adm-row-actions">
          {editing?.id === r.id ? (
            <>
              <button type="button" className="adm-icon-btn" aria-label="Save" title="Save" onClick={() => saveEdit(r)}><Check size={16} /></button>
              <button type="button" className="adm-icon-btn" aria-label="Cancel" title="Cancel" onClick={() => setEditing(null)}><X size={16} /></button>
            </>
          ) : (
            <>
              <button type="button" className="adm-icon-btn" aria-label={`Edit ${r.name}`} title="Edit" onClick={() => setEditing({ id: r.id, name: r.name })}><Pencil size={16} /></button>
              <button type="button" className="adm-icon-btn danger" aria-label={`Delete ${r.name}`} title="Delete" onClick={() => remove(r)}><Trash2 size={16} /></button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title={title} crumbs={[["Products", "/admin/products"]]} />

      <section className="adm-card adm-form-section">
        <h2>Add {singular}</h2>
        <form className="adm-row-form" onSubmit={add} noValidate>
          <FormInput label="Name" required maxLength={maxLength} placeholder={`New ${singular} name`} value={name} error={nameError}
            onChange={(e) => { setName(e.target.value); setNameError(""); }} />
          {withParent && (
            <FormSelect label="Parent" placeholder="None (main category)" value={parent} onChange={(e) => setParent(e.target.value)}
              options={rows.filter((r) => !r.parent_id).map((r) => [String(r.id), `Sub category of ${r.name}`])} />
          )}
          <button type="submit" className="adm-btn primary" disabled={saving}>
            {saving ? <LoadingSpinner size={15} label="Saving" /> : <Plus size={16} />} Add
          </button>
        </form>
      </section>

      <div className="adm-card">
        <div className="adm-toolbar"><SearchBar value={search} onChange={setSearch} placeholder={`Search ${title.toLowerCase()}`} /></div>
        <DataTable key={endpoint} columns={columns} rows={shown} loading={loading} error={error} onRetry={reload} resetKey={search}
          empty={<EmptyState icon={Tags} title="Nothing here yet" />} />
      </div>
    </>
  );
}

export default Lists;
