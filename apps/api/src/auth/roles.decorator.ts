import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';

/** Requires Keycloak realm role(s); user must have at least one. */
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
