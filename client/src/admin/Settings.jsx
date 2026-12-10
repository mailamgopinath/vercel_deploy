// /admin/settings -- your account, preferences, and shortcuts to store setup pages.
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Image, Palette, Ruler, Tag, Tags } from "lucide-react";
import { useAuth } from "../AuthContext";
import { getLowStockLimit, setLowStockLimit } from "./lib/settings";
import PageHeader from "./components/PageHeader";
import FormInput from "./components/FormInput";
import { useToast } from "./components/ToastNotification";

const shortcuts = [
  ["Categories", "/admin/categories", Tags],
  ["Brands", "/admin/brands", Tag],
  ["Sizes", "/admin/sizes", Ruler],
  ["Colors", "/admin/colors", Palette],
  ["Home page banners", "/admin/banners", Image],
];

function Settings() {
  const { user } = useAuth();
  const toast = useToast();
  const [limit, setLimit] = useState(String(getLowStockLimit()));
  const [error, setError] = useState("");

  function save(event) {
    event.preventDefault();
    if (!/^\d+$/.test(limit) || Number(limit) < 1) return setError("Enter a whole number, 1 or more");
    setError("");
    setLowStockLimit(Number(limit));
    toast.success("Preferences saved");
  }

  return (
    <>
      <PageHeader title="Settings" />

      <section className="adm-card adm-form-section">
        <h2>Your account</h2>
        <dl className="adm-details">
          <div><dt>Name</dt><dd>{user.name}</dd></div>
          <div><dt>Email</dt><dd>{user.email}</dd></div>
          <div><dt>Role</dt><dd>Administrator</dd></div>
        </dl>
      </section>

      <section className="adm-card adm-form-section">
        <h2>Preferences</h2>
        <form className="adm-row-form" onSubmit={save} noValidate>
          <FormInput label="Low stock warning" required type="number" min="1" value={limit} error={error}
            hint="Warn when stock is below this number. Saved in this browser." onChange={(e) => setLimit(e.target.value)} />
          <button type="submit" className="adm-btn primary">Save</button>
        </form>
      </section>

      <section className="adm-card adm-form-section">
        <h2>Store setup</h2>
        <div className="adm-shortcuts">
          {shortcuts.map(([label, to, Icon]) => (
            <Link key={to} to={to}><Icon size={18} aria-hidden="true" /> {label}</Link>
          ))}
        </div>
      </section>
    </>
  );
}

export default Settings;
