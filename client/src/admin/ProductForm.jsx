// /admin/products/new  and  /admin/products/:id/edit
import React, { useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert } from "lucide-react";
import api, { errorMessage } from "../api";
import { useApi } from "./lib/useApi";
import { applyServerErrors, productSchema } from "./lib/schemas";
import { rupees, sku } from "./lib/format";
import PageHeader from "./components/PageHeader";
import FormInput from "./components/FormInput";
import FormSelect from "./components/FormSelect";
import FormTextarea from "./components/FormTextarea";
import ImageUploader from "./components/ImageUploader";
import LoadingSpinner, { Skeleton } from "./components/LoadingSpinner";
import EmptyState, { ErrorState } from "./components/EmptyState";
import { useToast } from "./components/ToastNotification";

const emptyValues = {
  name: "", description: "", category: "", sub_category: "", brand: "", old_price: "", sale_price: "",
  stock: "", size: "", color: "", status: "active", featured: false, image_url: "",
};

function toValues(product) {
  return {
    name: product.name,
    description: product.description || "",
    category: product.category || "",
    sub_category: product.sub_category || "",
    brand: product.brand || "",
    old_price: String(product.old_price || product.price),
    sale_price: product.old_price && product.price < product.old_price ? String(product.price) : "",
    stock: String(product.stock),
    size: product.size || "",
    color: product.color || "",
    status: product.status === "inactive" ? "inactive" : "active",
    featured: Boolean(product.featured),
    image_url: "",
  };
}

function savedImages(product) {
  if (!product) return [];
  try {
    const list = JSON.parse(product.images || "[]");
    if (list.length) return list;
  } catch { /* old data: use the main picture */ }
  return product.image ? [product.image] : [];
}

// Keep the saved value in a drop-down even if it was removed from the list.
const withCurrent = (names, current) => (current && !names.includes(current) ? [current, ...names] : names);

// Loads what the form needs, then shows it.
export default function ProductForm() {
  const { id } = useParams();
  const products = useApi("/admin/products");
  const categories = useApi("/admin/categories");
  const brands = useApi("/admin/brands");
  const sizes = useApi("/admin/sizes");
  const colors = useApi("/admin/colors");

  const all = [products, categories, brands, sizes, colors];
  const failed = all.find((r) => r.error);
  if (failed) return <div className="adm-card"><ErrorState message={failed.error} onRetry={() => all.forEach((r) => r.reload())} /></div>;
  if (all.some((r) => r.loading)) return <div className="adm-card adm-pad"><Skeleton rows={8} height={38} /></div>;

  const product = id ? products.data.find((p) => String(p.id) === id) : null;
  if (id && !product) {
    return (
      <div className="adm-card">
        <EmptyState title="Product not found" message="It may have been deleted." action={<Link to="/admin/products" className="adm-btn">Back to products</Link>} />
      </div>
    );
  }

  return (
    <Form
      key={id || "new"}
      product={product}
      categories={categories.data}
      brands={brands.data.map((b) => b.name)}
      sizes={sizes.data.map((s) => s.name)}
      colors={colors.data.map((c) => c.name)}
    />
  );
}

function Form({ product, categories, brands, sizes, colors }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [existing, setExisting] = useState(() => savedImages(product));
  const [files, setFiles] = useState([]);
  const [formError, setFormError] = useState("");
  const saving = useRef(false); // blocks a second submit while the first is running

  const { register, handleSubmit, watch, setValue, setError, formState: { errors, isSubmitting, submitCount } } = useForm({
    resolver: zodResolver(productSchema),
    defaultValues: product ? toValues(product) : emptyValues,
    mode: "onTouched",
  });

  const [category, subCategory, price, sale] = watch(["category", "sub_category", "old_price", "sale_price"]);
  const mainCategories = categories.filter((c) => !c.parent_id).map((c) => c.name);
  const parent = categories.find((c) => !c.parent_id && c.name === category);
  const subCategories = categories.filter((c) => parent && c.parent_id === parent.id).map((c) => c.name);
  const percentOff = Number(price) > 0 && Number(sale) > 0 && Number(sale) < Number(price)
    ? Math.round((1 - Number(sale) / Number(price)) * 100)
    : 0;

  async function save(values) {
    if (saving.current) return;
    setFormError("");

    if (existing.length + files.length + (values.image_url ? 1 : 0) > 5) {
      setError("image_url", { message: "A product can have 5 pictures at most" });
      return;
    }
    saving.current = true;

    // Pictures need "FormData" (a form that can carry files).
    const data = new FormData();
    for (const [key, value] of Object.entries(values)) {
      data.append(key, key === "featured" ? (value ? "1" : "0") : value);
    }
    if (product) data.append("keep_images", JSON.stringify(existing));
    // For a new product a typed address is only used when no file was chosen.
    for (const file of files) data.append("images", file);

    try {
      if (product) await api.put(`/admin/products/${product.id}`, data);
      else await api.post("/admin/products", data);
      toast.success(product ? "Product updated" : "Product added");
      navigate("/admin/products");
    } catch (err) {
      applyServerErrors(err, setError);
      setFormError(errorMessage(err));
      toast.error(errorMessage(err));
    } finally {
      saving.current = false;
    }
  }

  const error = (field) => errors[field]?.message;
  const hasErrors = submitCount > 0 && Object.keys(errors).length > 0;

  return (
    <>
      <PageHeader
        title={product ? "Edit Product" : "Add Product"}
        subtitle={product ? `${product.name} · ${sku(product.id)}` : "Fields marked * are required."}
        crumbs={[["Products", "/admin/products"]]}
      />

      <form onSubmit={handleSubmit(save)} noValidate>
        {(formError || hasErrors) && (
          <div className="adm-alert error" role="alert">
            <CircleAlert size={18} />
            <span>{formError || "Please fix the highlighted fields."}</span>
          </div>
        )}

        <fieldset className="adm-form-columns" disabled={isSubmitting}>
          <div>
            <section className="adm-card adm-form-section">
              <h2>Basic information</h2>
              <FormInput label="Product name" required maxLength={100} placeholder="e.g. Classic Black T-Shirt" error={error("name")} {...register("name")} />
              <FormTextarea label="Description" required placeholder="Fabric, fit, care instructions…" hint="At least 10 characters." error={error("description")} {...register("description")} />
            </section>

            <section className="adm-card adm-form-section">
              <h2>Product images</h2>
              <ImageUploader label="Pictures" existing={existing} onExistingChange={setExisting} files={files} onFilesChange={setFiles} />
              <FormInput label="…or add a picture by web address" type="url" placeholder="https://…" error={error("image_url")} {...register("image_url")} />
            </section>

            <section className="adm-card adm-form-section">
              <h2>Pricing and stock</h2>
              <div className="adm-fields-2">
                <FormInput label="Product price (₹)" required type="number" min="1" step="1" inputMode="numeric" placeholder="999" error={error("old_price")} {...register("old_price", { deps: ["sale_price"] })} />
                <FormInput label="Discount price (₹)" type="number" min="1" step="1" inputMode="numeric" placeholder="Leave empty for no discount"
                  hint={percentOff ? `Customers pay ${rupees(sale)} (${percentOff}% off)` : "Optional. What the customer pays."} error={error("sale_price")} {...register("sale_price")} />
                <FormInput label="Stock quantity" required type="number" min="0" step="1" inputMode="numeric" placeholder="0"
                  hint="If you track sizes and colors under Inventory, their total replaces this." error={error("stock")} {...register("stock")} />
              </div>
            </section>
          </div>

          <div>
            <section className="adm-card adm-form-section">
              <h2>Status</h2>
              <div className="adm-choices" role="radiogroup" aria-label="Product status">
                <label><input type="radio" value="active" {...register("status")} /><span><strong>Active</strong><small>Shown in the shop</small></span></label>
                <label><input type="radio" value="inactive" {...register("status")} /><span><strong>Inactive</strong><small>Hidden from customers</small></span></label>
              </div>
              <label className="adm-checkbox">
                <input type="checkbox" {...register("featured")} />
                <span><strong>Featured product</strong><small>Mark it as a highlight</small></span>
              </label>
            </section>

            <section className="adm-card adm-form-section">
              <h2>Organisation</h2>
              <FormSelect label="Category" required placeholder="Select a category" options={withCurrent(mainCategories, product?.category)} error={error("category")}
                {...register("category", { onChange: () => setValue("sub_category", "") })} />
              <FormSelect label="Sub category" placeholder="None" options={withCurrent(subCategories, category === product?.category ? subCategory : "")} {...register("sub_category")} />
              <FormSelect label="Brand" placeholder="None" options={withCurrent(brands, product?.brand)} {...register("brand")} />
              <div className="adm-fields-2">
                <FormSelect label="Size" placeholder="None" options={withCurrent(sizes, product?.size)} {...register("size")} />
                <FormSelect label="Color" placeholder="None" options={withCurrent(colors, product?.color)} {...register("color")} />
              </div>
            </section>
          </div>
        </fieldset>

        <div className="adm-form-footer">
          <Link to="/admin/products" className="adm-btn">Cancel</Link>
          <button type="submit" className="adm-btn primary" disabled={isSubmitting}>
            {isSubmitting && <LoadingSpinner size={16} label="Saving" />}
            {isSubmitting ? "Saving…" : product ? "Save changes" : "Add product"}
          </button>
        </div>
      </form>
    </>
  );
}
