import { useCallback, useState } from "react";
import { uploadFile } from "../api/filesApi";
import { errMsg } from "../utils/format";

export function useUpload(onSettled) {
  const [uploads, setUploads] = useState([]);
  const patch = (id, p) => setUploads((list) => list.map((u) => (u.id === id ? { ...u, ...p } : u)));

  const start = useCallback(async (files, folderId) => {
    const batch = Array.from(files).map((file) => ({
      id: crypto.randomUUID(), name: file.name, file, progress: 0, status: "uploading",
    }));
    setUploads((list) => [...batch, ...list]);
    for (const item of batch) {
      try {
        await uploadFile(item.file, folderId, (progress) => patch(item.id, { progress }));
        patch(item.id, { progress: 100, status: "done" });
      } catch (e) {
        patch(item.id, { status: "error", error: errMsg(e) });
      }
    }
    onSettled?.();
  }, [onSettled]);

  const dismiss = (id) => setUploads((list) => list.filter((u) => u.id !== id));
  const clearFinished = () => setUploads((list) => list.filter((u) => u.status === "uploading"));

  return { uploads, start, dismiss, clearFinished };
}
