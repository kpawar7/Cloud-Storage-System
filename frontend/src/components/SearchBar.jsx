import { useEffect, useState } from "react";
import { Search, X } from "lucide-react";

export default function SearchBar({ onSearch }) {
  const [value, setValue] = useState("");

  useEffect(() => {
    const t = setTimeout(() => onSearch(value.trim()), 300); // wait for the user to stop typing
    return () => clearTimeout(t);
  }, [value, onSearch]);

  return (
    <div className="search">
      <Search size={16} />
      <input type="search" placeholder="Search all files" value={value} onChange={(e) => setValue(e.target.value)} aria-label="Search files by name" />
      {value && <button className="icon-btn" onClick={() => setValue("")} aria-label="Clear search"><X size={14} /></button>}
    </div>
  );
}
