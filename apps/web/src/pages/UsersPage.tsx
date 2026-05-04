import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { useAuth } from '../auth/useAuth';
import { realmRolesFromAccessToken } from '../lib/jwt';
import { ApiError, apiFetch } from '../lib/api';

type KcUser = {
  id?: string;
  username?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  realmRoles?: string[];
};

type AccessRoleItem = {
  name: string;
  description?: string;
  category: 'platform' | 'service' | 'custom';
};

type ProtectedEndpoint = {
  label: string;
  method: 'GET';
  path: string;
  requiredRole: string;
};

const fallbackRoles: AccessRoleItem[] = [
  { name: 'user', category: 'platform', description: 'Standard application user' },
  { name: 'admin', category: 'platform', description: 'User management admin' },
  {
    name: 'sample:profile-data',
    category: 'service',
    description: 'Profile Data Service access',
  },
  {
    name: 'sample:admin-report',
    category: 'service',
    description: 'Admin Report Service access',
  },
];

const platformRoles: Array<{
  role: string;
  label: string;
  description: string;
}> = [
  {
    role: 'user',
    label: 'Standard user',
    description: 'Can access personal profile APIs.',
  },
  {
    role: 'admin',
    label: 'User management admin',
    description: 'Can open this admin page and manage users/access.',
  },
];

export function UsersPage() {
  const { user } = useAuth();
  const token = user?.access_token;
  const isAdmin = realmRolesFromAccessToken(token).includes('admin');

  const [users, setUsers] = useState<KcUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savingUserId, setSavingUserId] = useState<string | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [roleOptions, setRoleOptions] = useState<AccessRoleItem[]>(fallbackRoles);
  const [endpoints, setEndpoints] = useState<ProtectedEndpoint[]>([]);
  const [roleForm, setRoleForm] = useState({ name: 'app:', description: '' });
  const [editForm, setEditForm] = useState({
    email: '',
    firstName: '',
    lastName: '',
    password: '',
  });
  const [form, setForm] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
  });

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<KcUser[]>('/v1/users', token);
      setUsers(data);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [token]);

  const loadAccess = useCallback(async () => {
    if (!token) return;
    try {
      const [roles, protectedEndpoints] = await Promise.all([
        apiFetch<AccessRoleItem[]>('/v1/access/roles', token),
        apiFetch<ProtectedEndpoint[]>('/v1/access/protected-endpoints', token),
      ]);
      const byName = new Map<string, AccessRoleItem>();
      [...fallbackRoles, ...roles].forEach((role) => byName.set(role.name, role));
      setRoleOptions([...byName.values()]);
      setEndpoints(protectedEndpoints);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed to load access roles');
    }
  }, [token]);

  useEffect(() => {
    if (isAdmin) {
      void load();
      void loadAccess();
    }
  }, [isAdmin, load, loadAccess]);

  const selectedUser = useMemo(
    () => users.find((u) => u.id === selectedUserId) ?? users[0] ?? null,
    [selectedUserId, users],
  );

  useEffect(() => {
    if (!selectedUserId && users[0]?.id) {
      setSelectedUserId(users[0].id);
    }
  }, [selectedUserId, users]);

  useEffect(() => {
    if (!selectedUser) return;
    setEditForm({
      email: selectedUser.email ?? '',
      firstName: selectedUser.firstName ?? '',
      lastName: selectedUser.lastName ?? '',
      password: '',
    });
  }, [selectedUser]);

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError(null);
    try {
      await apiFetch<{ status: string }>('/v1/users', token, {
        method: 'POST',
        body: JSON.stringify({
          email: form.email,
          password: form.password,
          firstName: form.firstName,
          lastName: form.lastName,
        }),
      });
      setForm({ email: '', password: '', firstName: '', lastName: '' });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Create failed');
    }
  }

  const managedRoleNames = useMemo(
    () => roleOptions.map((role) => role.name),
    [roleOptions],
  );

  const serviceRoleOptions = useMemo(
    () => roleOptions.filter((role) => role.category === 'service'),
    [roleOptions],
  );

  const customRoleOptions = useMemo(
    () => roleOptions.filter((role) => role.category === 'custom'),
    [roleOptions],
  );

  async function onToggleRole(target: KcUser, role: string) {
    if (!token || !target.id) return;
    const roles = new Set(target.realmRoles ?? []);
    if (roles.has(role)) {
      roles.delete(role);
    } else {
      roles.add(role);
    }
    const nextRoles = managedRoleNames.filter((r) => roles.has(r));
    const unmanagedRoles = (target.realmRoles ?? []).filter(
      (r) => !managedRoleNames.includes(r),
    );
    const nextVisibleRoles = [...nextRoles, ...unmanagedRoles];
    setSavingUserId(target.id);
    setError(null);
    setUsers((current) =>
      current.map((u) =>
        u.id === target.id ? { ...u, realmRoles: nextVisibleRoles } : u,
      ),
    );
    try {
      await apiFetch<void>(`/v1/users/${target.id}/roles`, token, {
        method: 'POST',
        body: JSON.stringify({ roles: nextRoles }),
      });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Role update failed');
      await load();
    } finally {
      setSavingUserId(null);
    }
  }

  async function onCreateRole(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError(null);
    try {
      await apiFetch<AccessRoleItem>('/v1/access/roles', token, {
        method: 'POST',
        body: JSON.stringify({
          name: roleForm.name,
          description: roleForm.description,
        }),
      });
      setRoleForm({ name: 'app:', description: '' });
      await loadAccess();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Create role failed');
    }
  }

  async function onUpdateUser(e: FormEvent) {
    e.preventDefault();
    if (!token || !selectedUser?.id) return;
    setError(null);
    try {
      await apiFetch<void>(`/v1/users/${selectedUser.id}`, token, {
        method: 'PATCH',
        body: JSON.stringify({
          email: editForm.email,
          firstName: editForm.firstName,
          lastName: editForm.lastName,
          ...(editForm.password ? { password: editForm.password } : {}),
        }),
      });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Update failed');
    }
  }

  async function onDeleteUser() {
    if (!token || !selectedUser?.id) return;
    const label = selectedUser.email ?? selectedUser.username ?? selectedUser.id;
    if (!window.confirm(`Delete ${label}? This cannot be undone.`)) return;
    setError(null);
    try {
      await apiFetch<void>(`/v1/users/${selectedUser.id}`, token, {
        method: 'DELETE',
      });
      setSelectedUserId(null);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Delete failed');
    }
  }

  if (!isAdmin) {
    return (
      <div className="page">
        <h1>Users</h1>
        <p className="error">You need the <strong>admin</strong> realm role.</p>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Admin console</span>
          <h1>User Management</h1>
          <p className="muted">
            Manage identities, lifecycle actions, roles, and protected service
            access.
          </p>
        </div>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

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
          <span>Protected services</span>
          <strong>{serviceRoleOptions.length}</strong>
        </section>
      </div>

      {error && <p className="error">{error}</p>}

      <section className="card">
        <h2>Create user</h2>
        <form className="form-grid" onSubmit={(e) => void onCreate(e)}>
          <label>
            Email
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) =>
                setForm((f) => ({ ...f, email: e.target.value }))
              }
            />
          </label>
          <label>
            Password
            <input
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) =>
                setForm((f) => ({ ...f, password: e.target.value }))
              }
            />
          </label>
          <label>
            First name
            <input
              required
              value={form.firstName}
              onChange={(e) =>
                setForm((f) => ({ ...f, firstName: e.target.value }))
              }
            />
          </label>
          <label>
            Last name
            <input
              required
              value={form.lastName}
              onChange={(e) =>
                setForm((f) => ({ ...f, lastName: e.target.value }))
              }
            />
          </label>
          <div className="actions">
            <button type="submit" className="primary">
              Create user
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        <div className="row">
          <h2>Directory</h2>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Email</th>
                <th>Name</th>
                <th>Services</th>
                <th>Realm roles</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr
                  key={u.id}
                  className={u.id === selectedUser?.id ? 'selected-row' : ''}
                >
                  <td className="mono">{u.id}</td>
                  <td>{u.email}</td>
                  <td>
                    {u.firstName} {u.lastName}
                  </td>
                  <td>
                    {
                      serviceRoleOptions.filter((service) =>
                        (u.realmRoles ?? []).includes(service.name),
                      ).length || 0
                    }/{serviceRoleOptions.length}
                  </td>
                  <td>
                    <div className="role-badges">
                      {(u.realmRoles ?? []).length === 0 ? (
                        <span className="muted">—</span>
                      ) : (
                        (u.realmRoles ?? []).map((role) => (
                          <span
                            key={role}
                            className={`role-badge role-${role.replace(/[^a-z0-9_-]/gi, '')}`}
                          >
                            {role}
                          </span>
                        ))
                      )}
                    </div>
                  </td>
                  <td>
                    <button
                      type="button"
                      onClick={() => u.id && setSelectedUserId(u.id)}
                      disabled={!u.id}
                    >
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {selectedUser && (
        <section className="card">
          <div className="row">
            <div>
              <h2>Manage {selectedUser.email ?? selectedUser.username}</h2>
              <p className="muted">
                Update profile fields, lifecycle state, platform role, and
                protected service access.
              </p>
            </div>
            <button
              type="button"
              className="danger"
              onClick={() => void onDeleteUser()}
            >
              Delete user
            </button>
            {savingUserId === selectedUser.id && (
              <span className="muted">Saving access...</span>
            )}
          </div>

          <form
            className="form-grid edit-form"
            onSubmit={(e) => void onUpdateUser(e)}
          >
            <label>
              Email
              <input
                type="email"
                value={editForm.email}
                onChange={(e) =>
                  setEditForm((current) => ({
                    ...current,
                    email: e.target.value,
                  }))
                }
              />
            </label>
            <label>
              First name
              <input
                value={editForm.firstName}
                onChange={(e) =>
                  setEditForm((current) => ({
                    ...current,
                    firstName: e.target.value,
                  }))
                }
              />
            </label>
            <label>
              Last name
              <input
                value={editForm.lastName}
                onChange={(e) =>
                  setEditForm((current) => ({
                    ...current,
                    lastName: e.target.value,
                  }))
                }
              />
            </label>
            <label>
              Reset password
              <input
                type="password"
                minLength={8}
                value={editForm.password}
                onChange={(e) =>
                  setEditForm((current) => ({
                    ...current,
                    password: e.target.value,
                  }))
                }
              />
            </label>
            <div className="actions">
              <button type="submit" className="primary">
                Save changes
              </button>
            </div>
          </form>

          <div className="access-grid">
            <div>
              <h3>Platform roles</h3>
              <div className="access-list">
                {platformRoles.map((item) => (
                  <label key={item.role} className="access-option">
                    <input
                      type="checkbox"
                      checked={(selectedUser.realmRoles ?? []).includes(item.role)}
                      disabled={!selectedUser.id || savingUserId === selectedUser.id}
                      onChange={() => void onToggleRole(selectedUser, item.role)}
                    />
                    <span>
                      <strong>{item.label}</strong>
                      <small>{item.description}</small>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <h3>Protected services</h3>
              <div className="access-list">
                {serviceRoleOptions.map((service) => {
                  const endpoint = endpoints.find(
                    (item) => item.requiredRole === service.name,
                  );
                  return (
                    <label key={service.name} className="access-option">
                      <input
                        type="checkbox"
                        checked={(selectedUser.realmRoles ?? []).includes(
                          service.name,
                        )}
                        disabled={
                          !selectedUser.id || savingUserId === selectedUser.id
                        }
                        onChange={() =>
                          void onToggleRole(selectedUser, service.name)
                        }
                      />
                      <span>
                        <strong>{endpoint?.label ?? service.name}</strong>
                        <small>
                          {service.description ?? 'Protected service access'}
                        </small>
                        {endpoint && <code>{endpoint.path}</code>}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          {customRoleOptions.length > 0 && (
            <div className="access-section">
              <h3>Custom application roles</h3>
              <div className="access-list compact">
                {customRoleOptions.map((role) => (
                  <label key={role.name} className="access-option">
                    <input
                      type="checkbox"
                      checked={(selectedUser.realmRoles ?? []).includes(role.name)}
                      disabled={!selectedUser.id || savingUserId === selectedUser.id}
                      onChange={() => void onToggleRole(selectedUser, role.name)}
                    />
                    <span>
                      <strong>{role.name}</strong>
                      <small>{role.description ?? 'Custom application role'}</small>
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      <section className="card">
        <h2>Create role</h2>
        <form
          className="form-grid role-form"
          onSubmit={(e) => void onCreateRole(e)}
        >
          <label>
            Role name
            <input
              required
              pattern="^(app|sample):[a-z0-9][a-z0-9:-]{1,62}$"
              value={roleForm.name}
              onChange={(e) =>
                setRoleForm((current) => ({ ...current, name: e.target.value }))
              }
            />
          </label>
          <label>
            Description
            <input
              value={roleForm.description}
              onChange={(e) =>
                setRoleForm((current) => ({
                  ...current,
                  description: e.target.value,
                }))
              }
            />
          </label>
          <div className="actions">
            <button type="submit">Create role</button>
          </div>
        </form>
        <p className="muted">
          Use `app:` for custom application roles. Use `sample:` only when a
          protected endpoint is coded to require that service role.
        </p>
      </section>
    </div>
  );
}
