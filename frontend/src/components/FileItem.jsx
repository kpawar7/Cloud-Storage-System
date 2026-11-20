import { Download, File, FileImage, FileText, FolderInput, Pencil, Trash2 } from "lucide-react";
import IconButton from "./IconButton.jsx";
import { fileKind, formatDate, formatSize } from "../utils/format";

const ICONS = { image: FileImage, pdf: FileText, text: FileText, other: File };

export default function FileItem({ file, onPreview, onDownload, onRename, onMove, onDelete }) {
  const Icon = ICONS[fileKind(file.mime_type)];
  return (
    <li className="row">
      <button className="row-name" onClick={() => onPreview(file)} title="Preview">
        <Icon size={22} className="file-ico" /><span>{file.name}</span>
      </button>
      <span className="col-size">{formatSize(file.size)}</span>
      <span className="col-date">{formatDate(file.created_at)}</span>
      <div className="actions">
        <IconButton label="Download" onClick={() => onDownload(file)}><Download size={16} /></IconButton>
        <IconButton label="Rename" onClick={() => onRename(file)}><Pencil size={16} /></IconButton>
        <IconButton label="Move" onClick={() => onMove(file)}><FolderInput size={16} /></IconButton>
        <IconButton label="Delete" danger onClick={() => onDelete(file)}><Trash2 size={16} /></IconButton>
      </div>
    </li>
  );
}
