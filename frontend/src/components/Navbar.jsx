import { LogOut, Menu } from "lucide-react";
import SearchBar from "./SearchBar.jsx";

export default function Navbar({ user, onLogout, onSearch, searchKey, onMenu }) {
  return (
    <header className="navbar">
      <button className="icon-btn menu-btn" onClick={onMenu} aria-label="Open folders"><Menu size={20} /></button>
      <SearchBar key={searchKey} onSearch={onSearch} />
      <div className="user">
        {user.photoURL && <img src={user.photoURL} alt="" referrerPolicy="no-referrer" />}
        <span>{user.displayName || user.email}</span>
        <button className="btn small" onClick={onLogout}><LogOut size={14} /> Sign out</button>
      </div>
    </header>
  );
}
