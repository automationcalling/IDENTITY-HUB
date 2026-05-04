const origin =
  typeof window !== 'undefined'
    ? window.location.origin
    : 'http://localhost:5173';

export const appOrigin =
  import.meta.env.VITE_APP_ORIGIN?.trim() || origin;

export const keycloakIssuer =
  import.meta.env.VITE_KEYCLOAK_ISSUER?.trim() ||
  'http://localhost:8080/realms/authcore';

export const keycloakClientId =
  import.meta.env.VITE_KEYCLOAK_CLIENT_ID?.trim() || 'authcore-web';

export const apiBaseUrl =
  import.meta.env.VITE_API_URL?.trim() || 'http://localhost:3001';
