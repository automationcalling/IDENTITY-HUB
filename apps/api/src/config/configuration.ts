export default () => ({
  port: parseInt(process.env.PORT ?? '3001', 10),
  keycloakUrl: process.env.KEYCLOAK_URL ?? 'http://localhost:8080',
  keycloakRealm: process.env.KEYCLOAK_REALM ?? 'authcore',
  keycloakIssuer:
    process.env.KEYCLOAK_ISSUER ??
    `${process.env.KEYCLOAK_URL ?? 'http://localhost:8080'}/realms/${process.env.KEYCLOAK_REALM ?? 'authcore'}`,
  keycloakAdminUser: process.env.KEYCLOAK_ADMIN_USER ?? 'admin',
  keycloakAdminPassword: process.env.KEYCLOAK_ADMIN_PASSWORD,
  keycloakAdminClientId: process.env.KEYCLOAK_ADMIN_CLIENT_ID ?? 'admin-cli',
  keycloakAdminRealm: process.env.KEYCLOAK_ADMIN_REALM ?? 'master',
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
});
