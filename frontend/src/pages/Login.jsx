import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import { useToast } from "../components/Toast.jsx";

export default function Login() {
  const { user, loading, login } = useAuth();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  if (!loading && user) return <Navigate to="/" replace />;

  const signIn = async () => {
    setBusy(true);
    try {
      await login();
    } catch (e) {
      if (e.code !== "auth/popup-closed-by-user" && e.code !== "auth/cancelled-popup-request") {
        toast.error(e.code === "auth/popup-blocked"
          ? "Your browser blocked the sign-in window. Allow pop-ups and try again"
          : "Couldn't sign you in. Check your connection and try again");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="login">
      <section className="login-card">
        <h1>Vault</h1>
        <p className="login-tag">Your files, in your own private cloud space. Upload from any device and find them again in seconds.</p>
        <button className="btn primary big" onClick={signIn} disabled={busy || loading}>
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#fff" d="M44.5 20H24v8.5h11.8C34.7 33.9 30.1 37 24 37c-7.2 0-13-5.8-13-13s5.8-13 13-13c3.1 0 5.9 1.1 8.1 2.9l6-6C34.5 5.1 29.600 3 24 3 12.400 3 3 12.400 3 24s9.400 21 21 21c10.500 0 20-7.600 20-21 0-1.300-.2-2.700-.5-4z" />
          </svg>
          {busy ? "Opening Google…" : "Continue with Google"}
        </button>
        <ul className="login-points">
          <li>Only you can open your files</li>
          <li>Organise with folders, search by name</li>
          <li>Preview images, PDFs and text without downloading</li>
        </ul>
      </section>
    </main>
  );
}
