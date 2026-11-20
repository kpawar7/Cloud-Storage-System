import { useCallback, useEffect, useState } from "react";
import { listFolders } from "../api/foldersApi";
import { useToast } from "../components/Toast.jsx";
import { errMsg } from "../utils/format";

export function useFolders() {
  const [folders, setFolders] = useState([]);
  const toast = useToast();

  const reload = useCallback(async () => {
    try { setFolders((await listFolders()).data); } catch (e) { toast.error(errMsg(e)); }
  }, [toast]);

  useEffect(() => { reload(); }, [reload]);
  return { folders, reload };
}
