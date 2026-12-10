import React from "react";
import { Inbox, TriangleAlert } from "lucide-react";

export default function EmptyState({ icon: Icon = Inbox, title, message, action }) {
  return (
    <div className="adm-empty">
      <span className="adm-empty-icon"><Icon size={22} aria-hidden="true" /></span>
      <strong>{title}</strong>
      {message && <p>{message}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert">
      <EmptyState
        icon={TriangleAlert}
        title="Something went wrong"
        message={message}
        action={onRetry && <button type="button" className="adm-btn" onClick={onRetry}>Try again</button>}
      />
    </div>
  );
}
