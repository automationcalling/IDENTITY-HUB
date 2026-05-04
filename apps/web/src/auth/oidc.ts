import { UserManager, type UserManagerSettings } from 'oidc-client-ts';
import { appOrigin, keycloakClientId, keycloakIssuer } from '../config';

const settings: UserManagerSettings = {
  authority: keycloakIssuer,
  client_id: keycloakClientId,
  redirect_uri: `${appOrigin}/callback`,
  post_logout_redirect_uri: `${appOrigin}/`,
  response_type: 'code',
  scope: 'openid profile email',
  automaticSilentRenew: false,
};

export const userManager = new UserManager(settings);
