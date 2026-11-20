import { useCallback, useEffect, useRef, useState } from "react";
import { listFiles } from "../api/filesApi";
import { errMsg } from "../utils/format";

const PAGE = 50;

export function useFiles({ folderId, search, type, sortBy, order }) {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const latest = useRef(0);

  const fetchPage = useCallback(async (skip) => {
    const id = ++latest.current; // ignore responses from outdated requests
    setLoading(true);
    setError(null);
    try {
      const { data } = await listFiles({
        folder_id: folderId || undefined, search: search || undefined, type: type || undefined,
        sort_by: sortBy, order, skip, limit: PAGE,
      });
      if (id !== latest.current) return;
      setItems((prev) => (skip ? [...prev, ...data.items] : data.items));
      setTotal(data.total);
    } catch (e) {
      if (id === latest.current) setError(errMsg(e));
    } finally {
      if (id === latest.current) setLoading(false);
    }
  }, [folderId, search, type, sortBy, order]);

  useEffect(() => { fetchPage(0); }, [fetchPage]);

  const reload = useCallback(() => fetchPage(0), [fetchPage]);
  const loadMore = () => fetchPage(items.length);

  return { items, total, loading, error, reload, loadMore };
}
