import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../auth/useAuth';
import { ApiError, apiFetch } from '../lib/api';
import { realmRolesFromAccessToken } from '../lib/jwt';

type KcUser = {
  realmRoles?: string[];
};

function metricValue(metrics: string, name: string): string {
  const line = metrics
    .split('\n')
    .find((entry) => entry.startsWith(`${name}{`) || entry.startsWith(`${name} `));
  return line?.split(' ').at(-1) ?? '0';
}

export function InsightsPage() {
  const { user } = useAuth();
  const token = user?.access_token;
  const isAdmin = realmRolesFromAccessToken(token).includes('admin');
  const [users, setUsers] = useState<KcUser[]>([]);
  const [metrics, setMetrics] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token || !isAdmin) return;
    void (async () => {
      try {
        const [directory, scrape] = await Promise.all([
          apiFetch<KcUser[]>('/v1/users', token),
          apiFetch<string>('/metrics', token),
        ]);
        setUsers(directory);
        setMetrics(scrape);
      } catch (e) {
        setError(e instanceof ApiError ? e.message : 'Failed to load insights');
      }
    })();
  }, [isAdmin, token]);

  const serviceAssignments = useMemo(
    () =>
      users.reduce(
        (count, u) =>
          count + (u.realmRoles ?? []).filter((role) => role.startsWith('sample:')).length,
        0,
      ),
    [users],
  );

  if (!isAdmin) {
    return (
      <div className="page">
        <h1>Insights</h1>
        <p className="error">You need the <strong>admin</strong> realm role.</p>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Operations</span>
          <h1>Insights</h1>
          <p className="muted">Directory and API health signals for administrators.</p>
        </div>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="stat-grid">
        <section className="stat-card">
          <span>Total users</span>
          <strong>{users.length}</strong>
        </section>
        <section className="stat-card">
          <span>Admins</span>
          <strong>
            {users.filter((u) => (u.realmRoles ?? []).includes('admin')).length}
          </strong>
        </section>
        <section className="stat-card">
          <span>Service assignments</span>
          <strong>{serviceAssignments}</strong>
        </section>
        <section className="stat-card">
          <span>User creation failures</span>
          <strong>{metricValue(metrics, 'user_creation_failures_total')}</strong>
        </section>
      </div>
    </div>
  );
}
