import { AlertCircle, CheckCircle2, X } from "lucide-react";

export default function UploadProgress({ uploads, onDismiss, onClear }) {
  if (!uploads.length) return null;
  const active = uploads.filter((u) => u.status === "uploading").length;

  return (
    <aside className="uploads" aria-label="Uploads">
      <header>
        <strong>{active ? `Uploading ${active} file${active > 1 ? "s" : ""}` : "Uploads finished"}</strong>
        {!active && <button className="link" onClick={onClear}>Clear</button>}
      </header>
      <ul>
        {uploads.map((u) => (
          <li key={u.id}>
            <div className="up-line">
              <span className="up-name">{u.name}</span>
              {u.status === "done" && <CheckCircle2 size={16} className="ok" />}
              {u.status === "error" && (
                <button className="icon-btn" onClick={() => onDismiss(u.id)} aria-label={`Dismiss ${u.name}`}><X size={14} /></button>
              )}
            </div>
            {u.status === "uploading" && <div className="bar"><div style={{ width: `${u.progress}%` }} /></div>}
            {u.status === "error" && <p className="up-error"><AlertCircle size={14} /> {u.error}</p>}
          </li>
        ))}
      </ul>
    </aside>
  );
}
