import FileItem from "./FileItem.jsx";
import FolderItem from "./FolderItem.jsx";

export default function FileList({ folders, files, total, loading, error, searching, filtered, onLoadMore, onRetry, handlers }) {
  const empty = !loading && !error && folders.length === 0 && files.length === 0;

  return (
    <section className="panel" aria-busy={loading}>
      <div className="row head" aria-hidden="true">
        <span>Name</span><span className="col-size">Size</span><span className="col-date">Added</span><span />
      </div>

      {error && (
        <div className="state">
          <p>{error}</p>
          <button className="btn" onClick={onRetry}>Try again</button>
        </div>
      )}

      {empty && (
        <div className="state">
          {searching ? <p>No files match your search.</p>
            : filtered ? <p>No files of this type in this folder.</p>
            : <><p><strong>This folder is empty.</strong></p><p>Drop files anywhere here, or choose Upload files.</p></>}
        </div>
      )}

      <ul>
        {folders.map((f) => (
          <FolderItem key={f.id} folder={f} onOpen={handlers.openFolder}
            onRename={(x) => handlers.rename("folder", x)} onMove={(x) => handlers.move("folder", x)}
            onDelete={(x) => handlers.remove("folder", x)} />
        ))}
        {files.map((f) => (
          <FileItem key={f.id} file={f} onPreview={handlers.preview} onDownload={handlers.download}
            onRename={(x) => handlers.rename("file", x)} onMove={(x) => handlers.move("file", x)}
            onDelete={(x) => handlers.remove("file", x)} />
        ))}
      </ul>

      {loading && <p className="state">Loading…</p>}
      {!loading && files.length < total && (
        <div className="state"><button className="btn" onClick={onLoadMore}>Show more files ({total - files.length} left)</button></div>
      )}
    </section>
  );
}
