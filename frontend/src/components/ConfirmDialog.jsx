import { useState } from "react";
import Modal from "./Modal.jsx";
import { errMsg } from "../utils/format";

export default function ConfirmDialog({ title, message, confirmLabel, onConfirm, onCancel }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async () => {
    setBusy(true);
    setError("");
    try { await onConfirm(); onCancel(); } catch (e) { setError(errMsg(e)); setBusy(false); }
  };

  return (
    <Modal title={title} onClose={onCancel}>
      <p className="modal-text">{message}</p>
      {error && <p className="form-error">{error}</p>}
      <footer className="modal-foot">
        <button className="btn" onClick={onCancel}>Cancel</button>
        <button className="btn danger" onClick={run} disabled={busy}>{busy ? "Deleting…" : confirmLabel}</button>
      </footer>
    </Modal>
  );
}
