import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';

export function LoginPage() {
  const { signIn, user, loading } = useAuth();

  if (loading) {
    return (
      <div className="page center">
        <p className="muted">Loading…</p>
      </div>
    );
  }
  if (user?.access_token) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="login-page">
      <section className="login-panel">
        <div className="login-mark">AC</div>
        <h1>AuthCore</h1>
        <p>
          Centralized identity, user management, and service access control for
          internal applications.
        </p>
        <button type="button" className="primary login-cta" onClick={() => void signIn()}>
          Continue with Keycloak
        </button>
      </section>
    </div>
  );
}
