import { useMemo, useState } from "react";
import { Folder, Home } from "lucide-react";
import Modal from "./Modal.jsx";
import { errMsg } from "../utils/format";

export default function MoveModal({ name, folders, excluded, currentId, onMove, onClose }) {
  const [dest, setDest] = useState(currentId ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Flatten the folder tree depth-first so it can be shown as an indented list
  const rows = useMemo(() => {
    const kids = new Map();
    folders.forEach((f) => kids.set(f.parent_id, [...(kids.get(f.parent_id) || []), f]));
    const out = [];
    const walk = (parent, depth) => (kids.get(parent) || []).forEach((f) => { out.push({ ...f, depth }); walk(f.id, depth + 1); });
    walk(null, 0);
    return out;
  }, [folders]);

  const move = async () => {
    setBusy(true);
    setError("");
    try { await onMove(dest); onClose(); } catch (e) { setError(errMsg(e)); setBusy(false); }
  };

  const option = (id, label, depth, icon) => {
    const disabled = id !== null && excluded.has(id);
    return (
      <li key={id ?? "root"}>
        <button
          className={`pick ${dest === id ? "selected" : ""}`} disabled={disabled}
          style={{ paddingLeft: 12 + depth * 18 }} onClick={() => setDest(id)}
        >
          {icon}<span>{label}</span>{id === (currentId ?? null) && <em>Current location</em>}
        </button>
      </li>
    );
  };

  return (
    <Modal title={`Move “${name}”`} onClose={onClose}>
      <ul className="pick-list">
        {option(null, "My files", 0, <Home size={16} />)}
        {rows.map((f) => option(f.id, f.name, f.depth + 1, <Folder size={16} className="folder-ico" />))}
      </ul>
      {error && <p className="form-error">{error}</p>}
      <footer className="modal-foot">
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" onClick={move} disabled={busy || dest === (currentId ?? null)}>
          {busy ? "Moving…" : "Move here"}
        </button>
      </footer>
    </Modal>
  );
}
