// /admin/banners -- pictures shown at the top of the home page.
import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Image, Pencil, Plus, Trash2 } from "lucide-react";
import api, { errorMessage } from "../api";
import { useApi } from "./lib/useApi";
import { applyServerErrors, bannerSchema } from "./lib/schemas";
import PageHeader from "./components/PageHeader";
import DataTable from "./components/DataTable";
import StatusBadge from "./components/StatusBadge";
import EmptyState from "./components/EmptyState";
import Modal from "./components/Modal";
import FormInput from "./components/FormInput";
import FormSelect from "./components/FormSelect";
import ImageUploader from "./components/ImageUploader";
import LoadingSpinner from "./components/LoadingSpinner";
import { useToast } from "./components/ToastNotification";
import { useConfirm } from "./components/ConfirmationModal";

function BannerForm({ banner, onClose, onSaved }) {
  const toast = useToast();
  const [files, setFiles] = useState([]);
  const [formError, setFormError] = useState("");
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(bannerSchema),
    defaultValues: {
      title: banner?.title || "",
      subtitle: banner?.subtitle || "",
      link: banner?.link || "",
      sort_order: String(banner?.sort_order ?? 0),
      active: banner && !banner.active ? "0" : "1",
      image_url: "",
    },
  });

  async function save(values) {
    setFormError("");
    // A picture file needs FormData (a form that can carry files).
    const data = new FormData();
    for (const [key, value] of Object.entries(values)) data.append(key, value);
    if (files[0]) data.append("image", files[0]);
    try {
      if (banner) await api.put(`/admin/banners/${banner.id}`, data);
      else await api.post("/admin/banners", data);
      toast.success(banner ? "Banner updated" : "Banner added");
      await onSaved();
      onClose();
    } catch (err) {
      applyServerErrors(err, setError);
      setFormError(errorMessage(err));
    }
  }

  const error = (field) => errors[field]?.message;

  return (
    <Modal title={banner ? "Edit banner" : "Add banner"} onClose={onClose}>
      <form onSubmit={handleSubmit(save)} noValidate>
        {formError && <div className="adm-alert error" role="alert">{formError}</div>}
        <FormInput label="Title" required placeholder="Summer sale" error={error("title")} {...register("title")} />
        <FormInput label="Subtitle" placeholder="Up to 40% off" error={error("subtitle")} {...register("subtitle")} />
        <div className="adm-fields-2">
          <FormInput label="Link" placeholder="/shop" hint="Where a click goes." error={error("link")} {...register("link")} />
          <FormInput label="Order" type="number" hint="Smaller shows first." error={error("sort_order")} {...register("sort_order")} />
        </div>
        <FormSelect label="Status" options={[["1", "Shown"], ["0", "Hidden"]]} {...register("active")} />
        <ImageUploader label="Picture" max={1} existing={banner?.image ? [banner.image] : []} files={files} onFilesChange={setFiles} error={error("images")} />
        <FormInput label="…or picture web address" type="url" placeholder="https://…" error={error("image_url")} {...register("image_url")} />
        <div className="adm-modal-actions">
          <button type="button" className="adm-btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="adm-btn primary" disabled={isSubmitting}>
            {isSubmitting && <LoadingSpinner size={15} label="Saving" />} {banner ? "Save changes" : "Add banner"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function Banners() {
  const { data, loading, error, reload } = useApi("/admin/banners");
  const [editing, setEditing] = useState(undefined); // undefined = closed, null = new
  const toast = useToast();
  const confirm = useConfirm();

  async function remove(banner) {
    if (!(await confirm({ title: "Delete banner?", message: `"${banner.title}" will be removed from the home page.`, confirmLabel: "Delete", danger: true }))) return;
    try {
      await api.delete(`/admin/banners/${banner.id}`);
      toast.success("Banner deleted");
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  const addButton = <button type="button" className="adm-btn primary" onClick={() => setEditing(null)}><Plus size={16} /> Add banner</button>;

  const columns = [
    {
      key: "title", header: "Banner", sort: (b) => b.title,
      render: (b) => (
        <div className="adm-product-cell">
          {b.image ? <img className="wide" src={b.image} alt="" /> : <i><Image size={18} /></i>}
          <div><strong>{b.title}</strong><small>{b.subtitle}</small></div>
        </div>
      ),
    },
    { key: "link", header: "Link", render: (b) => b.link || "—" },
    { key: "order", header: "Order", sort: (b) => b.sort_order, render: (b) => b.sort_order },
    { key: "status", header: "Status", render: (b) => <StatusBadge status={b.active ? "active" : "hidden"} label={b.active ? "Shown" : "Hidden"} /> },
    {
      key: "actions", header: "Actions", align: "right",
      render: (b) => (
        <div className="adm-row-actions">
          <button type="button" className="adm-icon-btn" title="Edit" aria-label={`Edit ${b.title}`} onClick={() => setEditing(b)}><Pencil size={16} /></button>
          <button type="button" className="adm-icon-btn danger" title="Delete" aria-label={`Delete ${b.title}`} onClick={() => remove(b)}><Trash2 size={16} /></button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Banners" subtitle="Pictures shown at the top of your home page." actions={addButton} />
      <div className="adm-card">
        <DataTable columns={columns} rows={data || []} loading={loading} error={error} onRetry={reload}
          empty={<EmptyState icon={Image} title="No banners yet" action={addButton} />} />
      </div>
      {editing !== undefined && <BannerForm banner={editing} onClose={() => setEditing(undefined)} onSaved={reload} />}
    </>
  );
}

export default Banners;
