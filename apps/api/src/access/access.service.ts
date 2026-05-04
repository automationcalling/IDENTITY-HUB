import { Injectable } from '@nestjs/common';
import type RoleRepresentation from '@keycloak/keycloak-admin-client/lib/defs/roleRepresentation.js';
import { KeycloakAdminService } from '../keycloak/keycloak-admin.service';
import { CreateRoleDto } from './dto/create-role.dto';

export type AccessRoleItem = {
  name: string;
  description?: string;
  category: 'platform' | 'service' | 'custom';
};

export type ProtectedEndpointItem = {
  label: string;
  method: 'GET';
  path: string;
  requiredRole: string;
};

const PROTECTED_ENDPOINTS: ProtectedEndpointItem[] = [
  {
    label: 'Profile Data Service',
    method: 'GET',
    path: '/v1/samples/profile-data',
    requiredRole: 'sample:profile-data',
  },
  {
    label: 'Admin Report Service',
    method: 'GET',
    path: '/v1/samples/admin-report',
    requiredRole: 'sample:admin-report',
  },
];

function isManagedRole(name: string | undefined): name is string {
  return (
    name === 'admin' ||
    name === 'user' ||
    name?.startsWith('app:') === true ||
    name?.startsWith('sample:') === true
  );
}

function categoryFor(name: string): AccessRoleItem['category'] {
  if (name === 'admin' || name === 'user') return 'platform';
  if (name.startsWith('sample:')) return 'service';
  return 'custom';
}

function toAccessRoleItem(role: RoleRepresentation): AccessRoleItem | null {
  if (!isManagedRole(role.name)) return null;
  return {
    name: role.name,
    description: role.description,
    category: categoryFor(role.name),
  };
}

@Injectable()
export class AccessService {
  constructor(private readonly kc: KeycloakAdminService) {}

  async roles(): Promise<AccessRoleItem[]> {
    await this.kc.ensureAuthenticated();
    try {
      await this.ensureProtectedEndpointRoles();
      const roles = await this.kc.client.roles.find();
      return roles
        .map(toAccessRoleItem)
        .filter((r): r is AccessRoleItem => r !== null)
        .sort((a, b) => a.name.localeCompare(b.name));
    } catch (e) {
      this.kc.mapKeycloakError(e);
    }
  }

  endpoints(): ProtectedEndpointItem[] {
    return PROTECTED_ENDPOINTS;
  }

  async createRole(dto: CreateRoleDto): Promise<AccessRoleItem> {
    await this.kc.ensureAuthenticated();
    try {
      await this.kc.client.roles.create({
        name: dto.name,
        description: dto.description || `Application role ${dto.name}`,
      });
      return {
        name: dto.name,
        description: dto.description,
        category: categoryFor(dto.name),
      };
    } catch (e) {
      this.kc.mapKeycloakError(e);
    }
  }

  private async ensureProtectedEndpointRoles(): Promise<void> {
    const roles = await this.kc.client.roles.find();
    const roleNames = new Set(roles.map((role) => role.name));
    await Promise.all(
      PROTECTED_ENDPOINTS.map(async (endpoint) => {
        if (!roleNames.has(endpoint.requiredRole)) {
          await this.kc.client.roles.create({
            name: endpoint.requiredRole,
            description: `Access to ${endpoint.path}`,
          });
        }
      }),
    );
  }
}
