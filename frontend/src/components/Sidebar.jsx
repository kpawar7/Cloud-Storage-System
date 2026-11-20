import { Folder, Home } from "lucide-react";
import StorageMeter from "./StorageMeter.jsx";

function Tree({ folders, parent, depth, currentId, onNavigate }) {
  const kids = folders.filter((f) => f.parent_id === parent);
  if (!kids.length) return null;
  return (
    <ul>
      {kids.map((f) => (
        <li key={f.id}>
          <button className={`tree-item ${currentId === f.id ? "active" : ""}`} style={{ paddingLeft: 12 + depth * 14 }} onClick={() => onNavigate(f.id)}>
            <Folder size={16} className="folder-ico" /><span>{f.name}</span>
          </button>
          <Tree folders={folders} parent={f.id} depth={depth + 1} currentId={currentId} onNavigate={onNavigate} />
        </li>
      ))}
    </ul>
  );
}

export default function Sidebar({ open, onClose, folders, currentId, onNavigate, usageKey }) {
  return (
    <>
      {open && <div className="scrim" onClick={onClose} />}
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="brand">Vault</div>
        <nav aria-label="Folders" className="tree">
          <button className={`tree-item ${currentId === null ? "active" : ""}`} onClick={() => onNavigate(null)}>
            <Home size={16} /><span>My files</span>
          </button>
          <Tree folders={folders} parent={null} depth={1} currentId={currentId} onNavigate={onNavigate} />
        </nav>
        <StorageMeter refreshKey={usageKey} />
      </aside>
    </>
  );
}
