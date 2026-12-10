// "Are you sure?" before anything destructive.
//   const confirm = useConfirm();
//   if (!(await confirm({ title: "Delete product?", message: "...", confirmLabel: "Delete", danger: true }))) return;
import React, { createContext, useCallback, useContext, useState } from "react";
import Modal from "./Modal";

const ConfirmContext = createContext(null);

export function ConfirmationModal({ title, message, confirmLabel = "Confirm", danger, onAnswer }) {
  return (
    <Modal title={title} onClose={() => onAnswer(false)} size="small">
      <p className="adm-modal-text">{message}</p>
      <div className="adm-modal-actions">
        <button type="button" className="adm-btn" autoFocus onClick={() => onAnswer(false)}>Cancel</button>
        <button type="button" className={`adm-btn ${danger ? "danger-solid" : "primary"}`} onClick={() => onAnswer(true)}>
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function ConfirmProvider({ children }) {
  const [request, setRequest] = useState(null);

  const confirm = useCallback(
    (options) => new Promise((resolve) => setRequest({ ...options, resolve })),
    []
  );

  function answer(yes) {
    request.resolve(yes);
    setRequest(null);
  }

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {request && <ConfirmationModal {...request} onAnswer={answer} />}
    </ConfirmContext.Provider>
  );
}

// eslint-disable-next-line react/only-export-components
export const useConfirm = () => useContext(ConfirmContext);
