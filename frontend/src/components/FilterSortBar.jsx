import { ArrowDownAZ, ArrowUpAZ } from "lucide-react";

export default function FilterSortBar({ type, sortBy, order, onType, onSortBy, onOrder }) {
  return (
    <div className="filters">
      <label>Show
        <select value={type} onChange={(e) => onType(e.target.value)}>
          <option value="">All files</option>
          <option value="image">Images</option>
          <option value="pdf">PDFs</option>
          <option value="text">Text files</option>
          <option value="document">Office documents</option>
        </select>
      </label>
      <label>Sort by
        <select value={sortBy} onChange={(e) => onSortBy(e.target.value)}>
          <option value="created_at">Date added</option>
          <option value="name">Name</option>
          <option value="size">Size</option>
        </select>
      </label>
      <button className="icon-btn" onClick={() => onOrder(order === "asc" ? "desc" : "asc")}
        title={order === "asc" ? "Ascending" : "Descending"} aria-label={`Sort order: ${order === "asc" ? "ascending" : "descending"}`}>
        {order === "asc" ? <ArrowUpAZ size={18} /> : <ArrowDownAZ size={18} />}
      </button>
    </div>
  );
}
