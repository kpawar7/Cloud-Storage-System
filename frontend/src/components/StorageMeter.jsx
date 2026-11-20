import { useEffect, useState } from "react";
import { getUsage } from "../api/storageApi";
import { formatSize } from "../utils/format";

export default function StorageMeter({ refreshKey }) {
  const [usage, setUsage] = useState(null);

  useEffect(() => { getUsage().then((r) => setUsage(r.data)).catch(() => {}); }, [refreshKey]);
  if (!usage) return <div className="meter" />;

  const pct = Math.min(100, (usage.used / usage.quota) * 100);
  return (
    <div className="meter">
      <div className="meter-bar" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Storage used">
        <div className={pct > 90 ? "full" : ""} style={{ width: `${Math.max(pct, 1.5)}%` }} />
      </div>
      <p>{formatSize(usage.used)} of {formatSize(usage.quota)} used</p>
      <p className="hint">{usage.file_count} files, {usage.folder_count} folders. Max {formatSize(usage.max_file_size)} per file.</p>
    </div>
  );
}
