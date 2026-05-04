import { Link, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { realmRolesFromAccessToken } from '../lib/jwt';

export function Layout() {
  const { user, loading, signOut } = useAuth();
  const authed = !!user?.access_token;
  const roles = realmRolesFromAccessToken(user?.access_token);
  const isAdmin = roles.includes('admin');

  return (
    <div className="shell">
      <header className="nav">
        <Link to="/" className="brand">
          AuthCore
        </Link>
        <nav className="links">
          {authed && (
            <>
              <Link to="/dashboard">Dashboard</Link>
              <Link to="/profile">Profile</Link>
              {isAdmin && <Link to="/users">User Management</Link>}
              {isAdmin && <Link to="/insights">Insights</Link>}
            </>
          )}
        </nav>
        <div className="nav-actions">
          {loading ? (
            <span className="muted">…</span>
          ) : authed ? (
            <button type="button" onClick={() => void signOut()}>
              Logout
            </button>
          ) : null}
        </div>
      </header>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
