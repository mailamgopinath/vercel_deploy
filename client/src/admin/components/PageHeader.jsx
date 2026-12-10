// Breadcrumbs, page title and the page's main buttons.
import React from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

export default function PageHeader({ title, subtitle, crumbs = [], actions }) {
  return (
    <div className="adm-page-header adm-no-print">
      <nav className="adm-crumbs" aria-label="Breadcrumb">
        <Link to="/admin/dashboard">Home</Link>
        {crumbs.map(([label, to]) => (
          <React.Fragment key={label}>
            <ChevronRight size={13} aria-hidden="true" />
            <Link to={to}>{label}</Link>
          </React.Fragment>
        ))}
        <ChevronRight size={13} aria-hidden="true" />
        <span aria-current="page">{title}</span>
      </nav>
      <div className="adm-title-row">
        <div>
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {actions && <div className="adm-actions">{actions}</div>}
      </div>
    </div>
  );
}
