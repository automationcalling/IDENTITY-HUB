import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import KcAdminClient from '@keycloak/keycloak-admin-client';

@Injectable()
export class KeycloakAdminService implements OnModuleInit {
  private readonly log = new Logger(KeycloakAdminService.name);
  readonly client: KcAdminClient;

  constructor(private readonly config: ConfigService) {
    const baseUrl = this.config.getOrThrow<string>('keycloakUrl');
    const realmName = this.config.getOrThrow<string>('keycloakRealm');
    this.client = new KcAdminClient({ baseUrl, realmName });
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.authenticate();
    } catch (e) {
      this.log.warn(
        `Keycloak admin auth failed (retry on first API use): ${e}`,
      );
    }
  }

  async authenticate(): Promise<void> {
    const baseUrl = this.config.getOrThrow<string>('keycloakUrl');
    const adminRealm = this.config.getOrThrow<string>('keycloakAdminRealm');
    const realmName = this.config.getOrThrow<string>('keycloakRealm');
    const username = this.config.getOrThrow<string>('keycloakAdminUser');
    const password = this.config.getOrThrow<string>('keycloakAdminPassword');
    const clientId = this.config.getOrThrow<string>('keycloakAdminClientId');

    this.client.setConfig({ realmName: adminRealm, baseUrl });
    await this.client.auth({
      username,
      password,
      grantType: 'password',
      clientId,
    });
    this.client.setConfig({ realmName, baseUrl });
  }

  async ensureAuthenticated(): Promise<void> {
    try {
      await this.authenticate();
      await this.client.users.find({ max: 1 });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      throw new ServiceUnavailableException(`Keycloak unavailable: ${msg}`);
    }
  }

  mapKeycloakError(e: unknown): never {
    const axiosLike = e as {
      response?: { status?: number };
      message?: string;
    };
    const status = axiosLike.response?.status;
    const msg =
      e instanceof Error
        ? e.message
        : typeof e === 'string'
          ? e
          : JSON.stringify(e);
    if (status === 409) {
      throw new ConflictException('User already exists');
    }
    if (status === 404) {
      throw new NotFoundException('User not found');
    }
    throw new ServiceUnavailableException(`Keycloak error: ${msg}`);
  }
}
