import { useState } from "react";
import Modal from "./Modal.jsx";
import { errMsg } from "../utils/format";

// Used for renaming files/folders and for naming a new folder.
export default function RenameModal({ title, initial = "", submitLabel, keepExtension = false, onSubmit, onClose }) {
  const [name, setName] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setError("Enter a name");
    setBusy(true);
    setError("");
    try { await onSubmit(name.trim()); onClose(); } catch (err) { setError(errMsg(err)); setBusy(false); }
  };

  const selectStem = (e) => {
    const dot = keepExtension ? initial.lastIndexOf(".") : -1;
    e.target.setSelectionRange(0, dot > 0 ? dot : initial.length);
  };

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit}>
        <label className="field">
          <span>Name</span>
          <input autoFocus value={name} onFocus={selectStem} onChange={(e) => setName(e.target.value)} maxLength={255} />
        </label>
        {keepExtension && <p className="hint">The file extension stays the same.</p>}
        {error && <p className="form-error">{error}</p>}
        <footer className="modal-foot">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn primary" disabled={busy}>{busy ? "Saving…" : submitLabel}</button>
        </footer>
      </form>
    </Modal>
  );
}
