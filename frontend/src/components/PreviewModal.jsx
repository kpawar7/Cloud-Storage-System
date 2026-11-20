import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import Modal from "./Modal.jsx";
import { getFileText, getFileUrl } from "../api/filesApi";
import { errMsg, fileKind, formatSize } from "../utils/format";

export default function PreviewModal({ file, onDownload, onClose }) {
  const kind = fileKind(file.mime_type);
  const [content, setContent] = useState(null); // url for image/pdf, text for text files
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (kind === "text") setContent((await getFileText(file.id)).data.text);
        else if (kind !== "other") setContent((await getFileUrl(file.id)).data.url);
      } catch (e) {
        if (!cancelled) setError(errMsg(e));
      }
    })();
    return () => { cancelled = true; };
  }, [file.id, kind]);

  let body;
  if (kind === "other") body = <p className="preview-msg">Office documents can't be previewed here. Download the file to open it.</p>;
  else if (error) body = <p className="form-error">{error}</p>;
  else if (content === null) body = <p className="preview-msg">Loading preview…</p>;
  else if (kind === "image") body = <img className="preview-img" src={content} alt={file.name} />;
  else if (kind === "pdf") body = <iframe className="preview-frame" src={content} title={file.name} />;
  else body = <pre className="preview-text">{content}</pre>;

  return (
    <Modal title={file.name} onClose={onClose} wide>
      <div className="preview">{body}</div>
      <footer className="modal-foot">
        <span className="hint">{formatSize(file.size)}</span>
        <button className="btn primary" onClick={() => onDownload(file)}><Download size={16} /> Download</button>
      </footer>
    </Modal>
  );
}
