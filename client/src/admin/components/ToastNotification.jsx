// Short messages in the corner:  const toast = useToast();  toast.success("Saved");
import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { CircleCheck, CircleAlert, X } from "lucide-react";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);

  const close = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const show = useCallback((type, message) => {
    const id = nextId.current++;
    setToasts((list) => [...list.slice(-3), { id, type, message }]);
    setTimeout(() => close(id), type === "error" ? 7000 : 4000);
  }, [close]);

  const toast = useMemo(
    () => ({ success: (m) => show("success", m), error: (m) => show("error", m) }),
    [show]
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="adm-toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`adm-toast ${t.type}`} role={t.type === "error" ? "alert" : "status"}>
            {t.type === "error" ? <CircleAlert size={18} /> : <CircleCheck size={18} />}
            <span>{t.message}</span>
            <button type="button" aria-label="Dismiss" onClick={() => close(t.id)}><X size={15} /></button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react/only-export-components
export const useToast = () => useContext(ToastContext);
