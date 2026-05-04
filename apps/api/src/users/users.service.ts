import { Injectable } from '@nestjs/common';
import type UserRepresentation from '@keycloak/keycloak-admin-client/lib/defs/userRepresentation.js';
import { Counter } from 'prom-client';
import { KeycloakAdminService } from '../keycloak/keycloak-admin.service';
import type { JwtUser } from '../auth/jwt.strategy';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { AssignRolesDto, ManagedRealmRole } from './dto/assign-roles.dto';

/** Keycloak user row plus realm role names for directory listings */
export type UserListItem = UserRepresentation & { realmRoles: string[] };

function isManagedRealmRole(
  name: string | undefined,
): name is ManagedRealmRole {
  return (
    name === 'admin' ||
    name === 'user' ||
    name?.startsWith('app:') === true ||
    name?.startsWith('sample:') === true
  );
}

function sortRealmRoleNames(names: string[]): string[] {
  const priority = (name: string) => {
    if (name === 'admin') return 0;
    if (name === 'user') return 1;
    if (name === 'sample:profile-data') return 2;
    if (name === 'sample:admin-report') return 3;
    return 10;
  };
  return [...names].sort((a, b) => {
    const d = priority(a) - priority(b);
    if (d !== 0) return d;
    return a.localeCompare(b);
  });
}

const userCreationFailures = new Counter({
  name: 'user_creation_failures_total',
  help: 'Failed user create attempts against Keycloak',
});

@Injectable()
export class UsersService {
  constructor(private readonly kc: KeycloakAdminService) {}

  async create(dto: CreateUserDto): Promise<{ status: 'created' }> {
    await this.kc.ensureAuthenticated();
    const { client } = this.kc;
    try {
      await client.users.create({
        username: dto.email,
        email: dto.email,
        firstName: dto.firstName,
        lastName: dto.lastName,
        enabled: true,
        emailVerified: true,
        credentials: [
          {
            type: 'password',
            value: dto.password,
            temporary: false,
          },
        ],
      });
      const created = await client.users.find({
        email: dto.email,
        exact: true,
      });
      const user = created[0];
      if (user?.id) {
        await this.assignRealmRoles(user.id, ['user']);
      }
      return { status: 'created' };
    } catch (e) {
      userCreationFailures.inc();
      this.kc.mapKeycloakError(e);
    }
  }

  async findAll(): Promise<UserListItem[]> {
    await this.kc.ensureAuthenticated();
    try {
      const users = await this.kc.client.users.find({ max: 1000 });
      return await Promise.all(
        users.map(async (u): Promise<UserListItem> => {
          if (!u.id) {
            return { ...u, realmRoles: [] };
          }
          const mappings = await this.kc.client.users.listRealmRoleMappings({
            id: u.id,
          });
          const names = mappings
            .map((r) => r.name)
            .filter((n): n is string => typeof n === 'string' && n.length > 0);
          return { ...u, realmRoles: sortRealmRoleNames(names) };
        }),
      );
    } catch (e) {
      this.kc.mapKeycloakError(e);
    }
  }

  async findOne(id: string): Promise<UserRepresentation> {
    await this.kc.ensureAuthenticated();
    try {
      const u = await this.kc.client.users.findOne({ id });
      if (!u) {
        this.kc.mapKeycloakError({
          response: { status: 404 },
        });
      }
      return u;
    } catch (e) {
      this.kc.mapKeycloakError(e);
    }
  }

  async update(id: string, dto: UpdateUserDto): Promise<void> {
    await this.kc.ensureAuthenticated();
    try {
      const patch: UserRepresentation = {};
      if (dto.email) patch.email = dto.email;
      if (dto.firstName) patch.firstName = dto.firstName;
      if (dto.lastName) patch.lastName = dto.lastName;
      await this.kc.client.users.update({ id }, patch);
      if (dto.password) {
        await this.kc.client.users.resetPassword({
          id,
          credential: {
            temporary: false,
            type: 'password',
            value: dto.password,
          },
        });
      }
    } catch (e) {
      this.kc.mapKeycloakError(e);
    }
  }

  async remove(id: string): Promise<void> {
    await this.kc.ensureAuthenticated();
    try {
      await this.kc.client.users.del({ id });
    } catch (e) {
      this.kc.mapKeycloakError(e);
    }
  }

  async assignRoles(id: string, dto: AssignRolesDto): Promise<void> {
    await this.kc.ensureAuthenticated();
    try {
      await this.syncRealmRoles(id, dto.roles);
    } catch (e) {
      this.kc.mapKeycloakError(e);
    }
  }

  private async findRealmRoles(roleNames: ManagedRealmRole[]) {
    const realmRoles = await this.kc.client.roles.find();
    return roleNames.map((name) => {
      const role = realmRoles.find((r) => r.name === name);
      if (!role?.id || !role.name) {
        throw new Error(`Realm role not found: ${name}`);
      }
      return { id: role.id, name: role.name };
    });
  }

  private async syncRealmRoles(
    userId: string,
    desiredRoleNames: ManagedRealmRole[],
  ): Promise<void> {
    const { client } = this.kc;
    const desired = new Set(desiredRoleNames);
    const realmRoles = await client.roles.find();
    const managedRoleNames = realmRoles
      .map((r) => r.name)
      .filter(isManagedRealmRole);
    const managedRoles = await this.findRealmRoles(
      managedRoleNames.filter((name) => desired.has(name)),
    );
    const current = await client.users.listRealmRoleMappings({ id: userId });
    const currentManagedRoles = current
      .filter((r) => isManagedRealmRole(r.name))
      .map((r) => ({ id: r.id, name: r.name }))
      .filter((r): r is { id: string; name: string } =>
        Boolean(r.id && r.name),
      );

    const toAdd = managedRoles.filter(
      (r) =>
        !currentManagedRoles.some((c) => c.name === r.name) &&
        desired.has(r.name as ManagedRealmRole),
    );
    const toRemove = currentManagedRoles.filter(
      (r) => !desired.has(r.name as ManagedRealmRole),
    );

    if (toAdd.length > 0) {
      await client.users.addRealmRoleMappings({ id: userId, roles: toAdd });
    }
    if (toRemove.length > 0) {
      await client.users.delRealmRoleMappings({ id: userId, roles: toRemove });
    }
  }

  private async assignRealmRoles(
    userId: string,
    roleNames: ManagedRealmRole[],
  ): Promise<void> {
    const roles = await this.findRealmRoles(roleNames);
    await this.kc.client.users.addRealmRoleMappings({ id: userId, roles });
  }

  me(user: JwtUser) {
    return {
      sub: user.sub,
      email: user.email,
      preferredUsername: user.preferredUsername,
      realmRoles: user.realmRoles,
    };
  }
}
