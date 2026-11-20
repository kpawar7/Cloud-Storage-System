import { useRef, useState } from "react";
import { Upload } from "lucide-react";

// Wraps the file area; dropping files anywhere on it starts an upload.
export default function UploadZone({ onFiles, children }) {
  const [over, setOver] = useState(false);
  const depth = useRef(0); // dragenter/leave fire for child elements too

  const hasFiles = (e) => Array.from(e.dataTransfer.types || []).includes("Files");

  return (
    <div
      className="zone"
      onDragEnter={(e) => { if (hasFiles(e)) { depth.current++; setOver(true); } }}
      onDragLeave={(e) => { if (hasFiles(e) && --depth.current <= 0) { depth.current = 0; setOver(false); } }}
      onDragOver={(e) => hasFiles(e) && e.preventDefault()}
      onDrop={(e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        depth.current = 0;
        setOver(false);
        onFiles(e.dataTransfer.files);
      }}
    >
      {children}
      {over && <div className="drop-hint"><Upload size={28} /><p>Drop files to upload here</p></div>}
    </div>
  );
}
