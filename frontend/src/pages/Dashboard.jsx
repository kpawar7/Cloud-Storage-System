import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FolderPlus, Upload } from "lucide-react";
import { useAuth } from "../auth/AuthContext.jsx";
import { deleteFile, getFileUrl, updateFile } from "../api/filesApi";
import { createFolder, deleteFolder, listFolders, updateFolder } from "../api/foldersApi";
import Breadcrumbs from "../components/Breadcrumbs.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import FileList from "../components/FileList.jsx";
import FilterSortBar from "../components/FilterSortBar.jsx";
import MoveModal from "../components/MoveModal.jsx";
import Navbar from "../components/Navbar.jsx";
import PreviewModal from "../components/PreviewModal.jsx";
import RenameModal from "../components/RenameModal.jsx";
import Sidebar from "../components/Sidebar.jsx";
import { useToast } from "../components/Toast.jsx";
import UploadProgress from "../components/UploadProgress.jsx";
import UploadZone from "../components/UploadZone.jsx";
import { useFiles } from "../hooks/useFiles";
import { useUpload } from "../hooks/useUpload";
import { errMsg } from "../utils/format";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const fileInput = useRef(null);

  const [folderId, setFolderId] = useState(null);
  const [folders, setFolders] = useState([]);
  const [search, setSearch] = useState("");
  const [searchKey, setSearchKey] = useState(0);
  const [type, setType] = useState("");
  const [sortBy, setSortBy] = useState("created_at");
  const [order, setOrder] = useState("desc");
  const [sidebar, setSidebar] = useState(false);
  const [usageKey, setUsageKey] = useState(0);
  const [dialog, setDialog] = useState(null); // {kind, ...}

  const { items, total, loading, error, reload, loadMore } = useFiles({ folderId, search, type, sortBy, order });

  const loadFolders = useCallback(async () => {
    try { setFolders((await listFolders()).data); } catch (e) { toast.error(errMsg(e)); }
  }, [toast]);
  useEffect(() => { loadFolders(); }, [loadFolders]);

  const refresh = useCallback(() => { reload(); loadFolders(); setUsageKey((k) => k + 1); }, [reload, loadFolders]);
  const { uploads, start, dismiss, clearFinished } = useUpload(refresh);

  const path = useMemo(() => {
    const byId = new Map(folders.map((f) => [f.id, f]));
    const chain = [];
    for (let f = byId.get(folderId); f; f = byId.get(f.parent_id)) chain.unshift(f);
    return chain;
  }, [folders, folderId]);

  // If the open folder was deleted, fall back to the root
  useEffect(() => {
    if (folderId && folders.length && !folders.some((f) => f.id === folderId)) setFolderId(null);
  }, [folders, folderId]);

  const searching = search.length > 0;
  const visibleFolders = searching || type ? [] : folders.filter((f) => f.parent_id === folderId);

  const navigate = (id) => { setFolderId(id); setSearch(""); setSearchKey((k) => k + 1); setSidebar(false); };

  const download = async (file) => {
    try {
      const { data } = await getFileUrl(file.id, true);
      const a = document.createElement("a");
      a.href = data.url;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (e) { toast.error(errMsg(e)); }
  };

  const onFiles = (list) => list?.length && start(list, folderId);

  // Descendants of a folder can't be a move target for that folder
  const excludedFor = (kind, item) => {
    if (kind !== "folder") return new Set();
    const out = new Set([item.id]);
    let grew = true;
    while (grew) {
      grew = false;
      folders.forEach((f) => { if (out.has(f.parent_id) && !out.has(f.id)) { out.add(f.id); grew = true; } });
    }
    return out;
  };

  const handlers = {
    openFolder: navigate,
    preview: (file) => setDialog({ kind: "preview", file }),
    download,
    rename: (what, item) => setDialog({ kind: "rename", what, item }),
    move: (what, item) => setDialog({ kind: "move", what, item }),
    remove: (what, item) => setDialog({ kind: "delete", what, item }),
  };

  const close = () => setDialog(null);
  let modal = null;
  if (dialog?.kind === "preview") {
    modal = <PreviewModal file={dialog.file} onDownload={download} onClose={close} />;
  } else if (dialog?.kind === "newFolder") {
    modal = (
      <RenameModal title="New folder" submitLabel="Create folder" onClose={close}
        onSubmit={async (name) => { await createFolder(name, folderId); toast.success("Folder created"); refresh(); }} />
    );
  } else if (dialog?.kind === "rename") {
    const { what, item } = dialog;
    modal = (
      <RenameModal title={`Rename ${what}`} initial={item.name} submitLabel="Save" keepExtension={what === "file"} onClose={close}
        onSubmit={async (name) => {
          await (what === "file" ? updateFile(item.id, { name }) : updateFolder(item.id, { name }));
          toast.success("Renamed"); refresh();
        }} />
    );
  } else if (dialog?.kind === "move") {
    const { what, item } = dialog;
    const current = what === "file" ? item.folder_id : item.parent_id;
    modal = (
      <MoveModal name={item.name} folders={folders} excluded={excludedFor(what, item)} currentId={current} onClose={close}
        onMove={async (dest) => {
          await (what === "file" ? updateFile(item.id, { folder_id: dest }) : updateFolder(item.id, { parent_id: dest }));
          toast.success("Moved"); refresh();
        }} />
    );
  } else if (dialog?.kind === "delete") {
    const { what, item } = dialog;
    modal = (
      <ConfirmDialog
        title={`Delete ${what}`} confirmLabel="Delete" onCancel={close}
        message={what === "folder"
          ? `Delete “${item.name}” and everything inside it? This can't be undone.`
          : `Delete “${item.name}”? This can't be undone.`}
        onConfirm={async () => {
          await (what === "file" ? deleteFile(item.id) : deleteFolder(item.id));
          toast.success("Deleted"); refresh();
        }} />
    );
  }

  return (
    <div className="app">
      <Sidebar open={sidebar} onClose={() => setSidebar(false)} folders={folders} currentId={folderId} onNavigate={navigate} usageKey={usageKey} />
      <div className="main">
        <Navbar user={user} onLogout={logout} onSearch={setSearch} searchKey={searchKey} onMenu={() => setSidebar(true)} />
        <UploadZone onFiles={onFiles}>
          <div className="content">
            <div className="toolbar">
              {searching ? <h2 className="crumbs-title">Results for “{search}”</h2> : <Breadcrumbs path={path} onNavigate={navigate} />}
              <div className="toolbar-actions">
                <button className="btn" onClick={() => setDialog({ kind: "newFolder" })}><FolderPlus size={16} /> New folder</button>
                <button className="btn primary" onClick={() => fileInput.current.click()}><Upload size={16} /> Upload files</button>
                <input ref={fileInput} type="file" multiple hidden onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} />
              </div>
            </div>
            <FilterSortBar type={type} sortBy={sortBy} order={order} onType={setType} onSortBy={setSortBy} onOrder={setOrder} />
            <FileList
              folders={visibleFolders} files={items} total={total} loading={loading} error={error}
              searching={searching} filtered={!!type} onLoadMore={loadMore} onRetry={reload} handlers={handlers}
            />
          </div>
        </UploadZone>
      </div>
      <UploadProgress uploads={uploads} onDismiss={dismiss} onClear={clearFinished} />
      {modal}
    </div>
  );
}
