import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children }) {
  const { user, loading, sessionError, restoreSession } = useAuth();
  const location = useLocation();

  if (loading) {
    return <p className="page-state">Loading your session…</p>;
  }

  if (sessionError) {
    return (
      <section className="page-state" role="alert">
        <p>We couldn’t check your session. Check your connection and try again.</p>
        <button type="button" onClick={restoreSession}>
          Try again
        </button>
      </section>
    );
  }

  return user ? (
    children
  ) : (
    <Navigate to="/login" replace state={{ from: location }} />
  );
}
