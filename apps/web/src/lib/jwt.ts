/** Decode JWT payload (middle segment) for demo / debug only — no signature verification. */
export function decodeJwtPayload(
  accessToken: string | undefined,
): Record<string, unknown> | null {
  if (!accessToken) return null;
  const parts = accessToken.split('.');
  if (parts.length < 2) return null;
  try {
    const json = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function realmRolesFromAccessToken(
  accessToken: string | undefined,
): string[] {
  const p = decodeJwtPayload(accessToken);
  const ra = p?.['realm_access'] as { roles?: string[] } | undefined;
  return ra?.roles ?? [];
}
