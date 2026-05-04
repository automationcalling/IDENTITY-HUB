import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../auth/useAuth';
import { ApiError, apiFetch } from '../lib/api';

type MeResponse = {
  sub: string;
  email?: string;
  preferredUsername?: string;
  realmRoles: string[];
};

export function ProfilePage() {
  const { user } = useAuth();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.access_token) return;
    void (async () => {
      try {
        setMe(await apiFetch<MeResponse>('/v1/users/me', user.access_token));
      } catch (e) {
        setError(e instanceof ApiError ? e.message : 'Failed to load profile');
      }
    })();
  }, [user?.access_token]);

  const platformRoles = useMemo(
    () => (me?.realmRoles ?? []).filter((role) => role === 'user' || role === 'admin'),
    [me?.realmRoles],
  );

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Account</span>
          <h1>Profile</h1>
          <p className="muted">Your identity details and platform access.</p>
        </div>
      </div>
      {error && <p className="error">{error}</p>}
      {me && (
        <div className="profile-grid">
          <section className="card">
            <h2>Profile information</h2>
            <dl className="kv">
              <dt>Email</dt>
              <dd>{me.email ?? '-'}</dd>
              <dt>Username</dt>
              <dd>{me.preferredUsername ?? '-'}</dd>
              <dt>Subject</dt>
              <dd className="mono">{me.sub}</dd>
            </dl>
          </section>
          <section className="card">
            <h2>Platform access</h2>
            <div className="role-badges">
              {platformRoles.length === 0 ? (
                <span className="muted">No platform role assigned</span>
              ) : (
                platformRoles.map((role) => (
                  <span key={role} className={`role-badge role-${role}`}>
                    {role}
                  </span>
                ))
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
