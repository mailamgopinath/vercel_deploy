import React from "react";
import { LoaderCircle } from "lucide-react";

export default function LoadingSpinner({ label = "Loading…", size = 18 }) {
  return (
    <span className="adm-spinner" role="status">
      <LoaderCircle size={size} aria-hidden="true" />
      <span className="adm-sr">{label}</span>
    </span>
  );
}

// Grey placeholder bars shown while a page loads.
export function Skeleton({ rows = 5, height = 18 }) {
  return (
    <div className="adm-skeleton" role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => <span key={i} style={{ height }} />)}
    </div>
  );
}
