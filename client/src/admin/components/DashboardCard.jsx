// One number on the dashboard. Pass "to" to make the whole card a link.
import React from "react";
import { Link } from "react-router-dom";

export default function DashboardCard({ label, value, icon: Icon, tone = "blue", note, to }) {
  const Tag = to ? Link : "div";
  return (
    <Tag className="adm-stat" to={to}>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
        {note && <small>{note}</small>}
      </div>
      {Icon && <i className={`adm-stat-icon ${tone}`}><Icon size={19} aria-hidden="true" /></i>}
    </Tag>
  );
}
