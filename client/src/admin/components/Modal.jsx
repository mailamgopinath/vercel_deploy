// A pop-up box built on <dialog>, so Esc closes it and keyboard focus stays inside.
import React, { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

export default function Modal({ title, onClose, children, size = "" }) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className={`adm-modal ${size}`}
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onMouseDown={(event) => event.target === ref.current && onClose()} // click outside
    >
      <div className="adm-modal-box">
        <header>
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="adm-icon-btn" aria-label="Close" onClick={onClose}><X size={18} /></button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
