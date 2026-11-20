import { ChevronRight } from "lucide-react";

export default function Breadcrumbs({ path, onNavigate }) {
  return (
    <nav className="crumbs" aria-label="Folder path">
      <button onClick={() => onNavigate(null)} aria-current={path.length === 0 ? "page" : undefined}>My files</button>
      {path.map((f, i) => (
        <span key={f.id} className="crumb">
          <ChevronRight size={14} />
          <button onClick={() => onNavigate(f.id)} aria-current={i === path.length - 1 ? "page" : undefined}>{f.name}</button>
        </span>
      ))}
    </nav>
  );
}
