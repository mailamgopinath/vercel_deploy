// A coloured pill. The text always says what it means (not colour alone).
import React from "react";
import { orderStatusLabels } from "../lib/format";

const tones = {
  placed: "amber", requested: "amber", pending: "amber", low: "amber",
  confirmed: "blue", processing: "blue", approved: "blue",
  shipped: "violet",
  delivered: "green", active: "green", paid: "green", refunded: "green", visible: "green", instock: "green",
  cancelled: "red", failed: "red", rejected: "red", out: "red",
  inactive: "grey", hidden: "grey", returned: "grey",
};

export default function StatusBadge({ status, label }) {
  const text = label || orderStatusLabels[status] || status;
  return <span className={`adm-badge ${tones[status] || "grey"}`}>{text}</span>;
}
