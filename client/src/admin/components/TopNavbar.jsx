import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Menu, PanelLeft, Plus, Search } from "lucide-react";

export default function TopNavbar({ user, onMenu, onCollapse }) {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  function search(event) {
    event.preventDefault();
    if (query.trim()) navigate(`/admin/products?q=${encodeURIComponent(query.trim())}`);
    setQuery("");
  }

  return (
    <header className="adm-topbar">
      <button type="button" className="adm-icon-btn adm-menu-btn" aria-label="Open menu" onClick={onMenu}><Menu size={20} /></button>
      <button type="button" className="adm-icon-btn adm-collapse-btn" aria-label="Collapse or expand menu" onClick={onCollapse}><PanelLeft size={19} /></button>

      <form className="adm-search" role="search" onSubmit={search}>
        <Search size={16} aria-hidden="true" />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products…" aria-label="Search products" />
      </form>

      <div className="adm-topbar-right">
        <Link to="/admin/products/new" className="adm-btn primary" aria-label="Add product"><Plus size={16} /> <span>Add product</span></Link>
        <Link to="/admin/settings" className="adm-user">
          <i aria-hidden="true">{user.name?.[0]?.toUpperCase() || "A"}</i>
          <span><strong>{user.name}</strong><small>{user.email}</small></span>
        </Link>
      </div>
    </header>
  );
}
