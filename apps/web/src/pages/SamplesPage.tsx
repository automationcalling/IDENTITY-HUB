import { useState } from 'react';
import { useAuth } from '../auth/useAuth';
import { ApiError, apiFetch } from '../lib/api';
import { realmRolesFromAccessToken } from '../lib/jwt';

type SampleResponse = {
  resource: string;
  message: string;
  allowedRoles: string[];
  grantedRoles: string[];
  subject: string;
};

const samples = [
  {
    label: 'Profile data',
    path: '/v1/samples/profile-data',
    roles: 'Profile Data Service access',
    requiredRole: 'sample:profile-data',
  },
  {
    label: 'Admin report',
    path: '/v1/samples/admin-report',
    roles: 'Admin Report Service access',
    requiredRole: 'sample:admin-report',
  },
];

export function SamplesPage() {
  const { user } = useAuth();
  const realmRoles = realmRolesFromAccessToken(user?.access_token);
  const visibleSamples = samples.filter((sample) =>
    realmRoles.includes(sample.requiredRole),
  );
  const [responses, setResponses] = useState<Record<string, SampleResponse>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loadingPath, setLoadingPath] = useState<string | null>(null);

  async function callSample(path: string) {
    if (!user?.access_token) return;
    setLoadingPath(path);
    setErrors((current) => ({ ...current, [path]: '' }));
    try {
      const data = await apiFetch<SampleResponse>(path, user.access_token);
      setResponses((current) => ({ ...current, [path]: data }));
    } catch (err) {
      setResponses((current) => {
        const next = { ...current };
        delete next[path];
        return next;
      });
      setErrors((current) => ({
        ...current,
        [path]: err instanceof ApiError ? err.message : 'Request failed',
      }));
    } finally {
      setLoadingPath(null);
    }
  }

  return (
    <div className="page">
      <h1>Protected Services</h1>
      <section className="card">
        <h2>Available services</h2>
        {visibleSamples.length === 0 && (
          <div className="empty-state">
            <h3>No services assigned</h3>
            <p className="muted">
              Ask an admin to grant protected service access from the Users
              page, then sign in again to refresh your token.
            </p>
          </div>
        )}
        <div className="sample-grid">
          {visibleSamples.map((sample) => (
            <article key={sample.path} className="sample-panel">
              <div>
                <h3>{sample.label}</h3>
                <p className="muted">{sample.roles}</p>
                <p className="mono">{sample.path}</p>
              </div>
              <button
                type="button"
                onClick={() => void callSample(sample.path)}
                disabled={loadingPath === sample.path}
              >
                {loadingPath === sample.path ? 'Calling...' : 'Call endpoint'}
              </button>
              {errors[sample.path] && (
                <p className="error">
                  {errors[sample.path]}. Ask an admin to grant{' '}
                  <strong>{sample.requiredRole}</strong> access, then sign in
                  again.
                </p>
              )}
              {responses[sample.path] && (
                <pre className="code">
                  {JSON.stringify(responses[sample.path], null, 2)}
                </pre>
              )}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
