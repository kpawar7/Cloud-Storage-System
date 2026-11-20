import { Navigate } from "react-router-dom";
import { useAuth } from "./AuthContext.jsx";

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="splash">Loading your files…</div>;
  return user ? children : <Navigate to="/login" replace />;
}
