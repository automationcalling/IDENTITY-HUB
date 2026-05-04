import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { userManager } from '../auth/oidc';
import { useAuth } from '../auth/useAuth';

export function CallbackPage() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        await userManager.signinRedirectCallback();
        await refreshUser();
        navigate('/dashboard', { replace: true });
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Sign-in failed');
      }
    })();
  }, [navigate, refreshUser]);

  if (error) {
    return (
      <div className="page center">
        <p className="error">{error}</p>
        <button type="button" onClick={() => navigate('/')}>
          Back to login
        </button>
      </div>
    );
  }

  return (
    <div className="page center">
      <p className="muted">Completing sign-in…</p>
    </div>
  );
}
