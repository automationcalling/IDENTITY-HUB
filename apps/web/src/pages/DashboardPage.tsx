import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { ApiError, apiFetch } from '../lib/api';
import { realmRolesFromAccessToken } from '../lib/jwt';

type KcUser = {
  realmRoles?: string[];
};

type SampleResponse = {
  resource: string;
  message: string;
};

const services = [
  {
    label: 'Profile Data Service',
    path: '/v1/samples/profile-data',
    requiredRole: 'sample:profile-data',
    description: 'Read protected profile-data service output.',
  },
  {
    label: 'Admin Report Service',
    path: '/v1/samples/admin-report',
    requiredRole: 'sample:admin-report',
    description: 'Read protected administrative report output.',
  },
];

export function DashboardPage() {
  const { user } = useAuth();
  const token = user?.access_token;
  const roles = realmRolesFromAccessToken(token);
  const isAdmin = roles.includes('admin');
  const assignedServices = useMemo(
    () => services.filter((service) => roles.includes(service.requiredRole)),
    [roles],
  );
  const [users, setUsers] = useState<KcUser[]>([]);
  const [response, setResponse] = useState<SampleResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingPath, setLoadingPath] = useState<string | null>(null);

  useEffect(() => {
    if (!token || !isAdmin) return;
    void (async () => {
      try {
        setUsers(await apiFetch<KcUser[]>('/v1/users', token));
      } catch (e) {
        setError(e instanceof ApiError ? e.message : 'Failed to load dashboard');
      }
    })();
  }, [isAdmin, token]);

  async function callService(path: string) {
    if (!token) return;
    setLoadingPath(path);
    setError(null);
    try {
      setResponse(await apiFetch<SampleResponse>(path, token));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Service request failed');
    } finally {
      setLoadingPath(null);
    }
  }

  const adminCount = users.filter((u) => (u.realmRoles ?? []).includes('admin')).length;
  const serviceAssignments = users.reduce(
    (count, u) =>
      count + (u.realmRoles ?? []).filter((role) => role.startsWith('sample:')).length,
    0,
  );

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Workspace</span>
          <h1>Dashboard</h1>
          <p className="muted">
            Review your available services and key identity-management signals.
          </p>
        </div>
      </div>

      {error && <p className="error">{error}</p>}

      {isAdmin && (
        <div className="stat-grid">
          <section className="stat-card">
            <span>Total users</span>
            <strong>{users.length}</strong>
          </section>
          <section className="stat-card">
            <span>Admins</span>
            <strong>{adminCount}</strong>
          </section>
          <section className="stat-card">
            <span>Service assignments</span>
            <strong>{serviceAssignments}</strong>
          </section>
        </div>
      )}

      <section className="card">
        <div className="row">
          <div>
            <h2>Assigned services</h2>
            <p className="muted">Services appear here only when access is granted.</p>
          </div>
          <Link to="/profile">View profile</Link>
        </div>

        {assignedServices.length === 0 ? (
          <div className="empty-state">
            <h3>No services assigned</h3>
            <p className="muted">
              An admin can grant protected service access from User Management.
            </p>
          </div>
        ) : (
          <div className="service-grid">
            {assignedServices.map((service) => (
              <article key={service.path} className="service-card">
                <div>
                  <h3>{service.label}</h3>
                  <p>{service.description}</p>
                  <code>{service.requiredRole}</code>
                </div>
                <button
                  type="button"
                  onClick={() => void callService(service.path)}
                  disabled={loadingPath === service.path}
                >
                  {loadingPath === service.path ? 'Opening...' : 'Open'}
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      {isAdmin && (
        <section className="card">
          <h2>Admin shortcuts</h2>
          <div className="quick-actions">
            <Link to="/users">Manage users and access</Link>
            <Link to="/insights">View insights</Link>
          </div>
        </section>
      )}

      {response && (
        <section className="card">
          <h2>Service response</h2>
          <pre className="code">{JSON.stringify(response, null, 2)}</pre>
        </section>
      )}
    </div>
  );
}
