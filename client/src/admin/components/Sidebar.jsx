// The dark menu on the left. On phones it slides in; on desktop it can shrink to icons.
import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  BarChart3, Boxes, ChevronDown, CreditCard, ExternalLink, Image, LayoutDashboard, LogOut,
  Package, Settings, ShoppingCart, Star, TicketPercent, Users, X,
} from "lucide-react";

// To add a new admin page later, add a line here.
const menu = [
  { label: "Dashboard", icon: LayoutDashboard, to: "/admin/dashboard" },
  { label: "Products", icon: Package, children: [
    ["All Products", "/admin/products"],
    ["Add Product", "/admin/products/new"],
    ["Categories", "/admin/categories"],
    ["Brands", "/admin/brands"],
    ["Sizes", "/admin/sizes"],
    ["Colors", "/admin/colors"],
  ] },
  { label: "Orders", icon: ShoppingCart, children: [
    ["All Orders", "/admin/orders"],
    ["Pending Orders", "/admin/orders?status=placed"],
    ["Completed Orders", "/admin/orders?status=delivered"],
    ["Cancelled Orders", "/admin/orders?status=cancelled"],
  ] },
  { label: "Customers", icon: Users, children: [["All Customers", "/admin/customers"]] },
  { label: "Inventory", icon: Boxes, children: [
    ["Stock Management", "/admin/inventory"],
    ["Low Stock", "/admin/inventory/low-stock"],
  ] },
  { label: "Payments", icon: CreditCard, children: [
    ["Payment History", "/admin/payments"],
    ["Refunds", "/admin/returns"],
  ] },
  { label: "Coupons & Discounts", icon: TicketPercent, to: "/admin/coupons" },
  { label: "Banners", icon: Image, to: "/admin/banners" },
  { label: "Reviews & Ratings", icon: Star, to: "/admin/reviews" },
  { label: "Reports & Analytics", icon: BarChart3, to: "/admin/reports" },
  { label: "Settings", icon: Settings, to: "/admin/settings" },
];

// Which link matches the current address? The most exact one wins.
function findActive(pathname, search) {
  const links = menu.flatMap((item) => (item.children ? item.children.map(([, to]) => to) : [item.to]));
  const exact = links.find((to) => to === pathname + search);
  if (exact) return exact;
  return links
    .filter((to) => !to.includes("?") && (pathname === to || pathname.startsWith(`${to}/`)))
    .sort((a, b) => b.length - a.length)[0];
}

export default function Sidebar({ collapsed, onExpand, mobileOpen, onClose, onLogout }) {
  const { pathname, search } = useLocation();
  const active = findActive(pathname, search);
  const activeGroup = menu.find((item) => item.children?.some(([, to]) => to === active))?.label;
  const [open, setOpen] = useState(activeGroup);

  useEffect(() => { if (activeGroup) setOpen(activeGroup); }, [activeGroup]);

  return (
    <>
      {mobileOpen && <div className="adm-overlay" onClick={onClose} />}
      <aside className={`adm-sidebar ${mobileOpen ? "open" : ""}`}>
        <div className="adm-logo">
          <i>S</i>
          <span>StyleHub <small>Admin</small></span>
          <button type="button" className="adm-close" aria-label="Close menu" onClick={onClose}><X size={18} /></button>
        </div>

        <nav aria-label="Admin menu">
          {menu.map((item) => {
            const Icon = item.icon;
            if (!item.children) {
              return (
                <Link key={item.label} to={item.to} title={item.label} className={`adm-nav-item ${active === item.to ? "active" : ""}`} aria-current={active === item.to ? "page" : undefined}>
                  <Icon size={18} aria-hidden="true" /><span>{item.label}</span>
                </Link>
              );
            }
            const expanded = open === item.label;
            return (
              <div key={item.label}>
                <button
                  type="button"
                  title={item.label}
                  className={`adm-nav-item ${activeGroup === item.label ? "current" : ""}`}
                  aria-expanded={expanded}
                  onClick={() => {
                    if (collapsed && !mobileOpen) { onExpand(); setOpen(item.label); }
                    else setOpen(expanded ? null : item.label);
                  }}
                >
                  <Icon size={18} aria-hidden="true" /><span>{item.label}</span>
                  <ChevronDown size={15} className={`adm-chevron ${expanded ? "up" : ""}`} aria-hidden="true" />
                </button>
                {expanded && (
                  <div className="adm-subnav">
                    {item.children.map(([label, to]) => (
                      <Link key={to} to={to} className={active === to ? "active" : ""} aria-current={active === to ? "page" : undefined}>{label}</Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="adm-sidebar-foot">
          <Link to="/" className="adm-nav-item" title="View shop"><ExternalLink size={18} aria-hidden="true" /><span>View shop</span></Link>
          <button type="button" className="adm-nav-item" title="Logout" onClick={onLogout}><LogOut size={18} aria-hidden="true" /><span>Logout</span></button>
        </div>
      </aside>
    </>
  );
}
