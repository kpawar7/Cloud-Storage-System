import { Folder, FolderInput, Pencil, Trash2 } from "lucide-react";
import IconButton from "./IconButton.jsx";
import { formatDate } from "../utils/format";

export default function FolderItem({ folder, onOpen, onRename, onMove, onDelete }) {
  return (
    <li className="row">
      <button className="row-name" onClick={() => onOpen(folder.id)}>
        <Folder size={22} className="folder-ico" /><span>{folder.name}</span>
      </button>
      <span className="col-size">Folder</span>
      <span className="col-date">{formatDate(folder.created_at)}</span>
      <div className="actions">
        <IconButton label="Rename" onClick={() => onRename(folder)}><Pencil size={16} /></IconButton>
        <IconButton label="Move" onClick={() => onMove(folder)}><FolderInput size={16} /></IconButton>
        <IconButton label="Delete" danger onClick={() => onDelete(folder)}><Trash2 size={16} /></IconButton>
      </div>
    </li>
  );
}
