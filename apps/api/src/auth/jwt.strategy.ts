import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { passportJwtSecret } from 'jwks-rsa';

export type JwtUser = {
  sub: string;
  email?: string;
  preferredUsername?: string;
  realmRoles: string[];
  payload: Record<string, unknown>;
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(private readonly config: ConfigService) {
    const issuer = config.getOrThrow<string>('keycloakIssuer');
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      algorithms: ['RS256'],
      issuer,
      secretOrKeyProvider: passportJwtSecret({
        cache: true,
        rateLimit: true,
        jwksRequestsPerMinute: 10,
        jwksUri: `${issuer}/protocol/openid-connect/certs`,
      }),
    });
  }

  validate(payload: Record<string, unknown>): JwtUser {
    const realmAccess = payload['realm_access'] as
      | { roles?: string[] }
      | undefined;
    const roles = realmAccess?.roles ?? [];
    const sub = payload['sub'];
    if (typeof sub !== 'string') {
      throw new UnauthorizedException('Invalid token subject');
    }
    return {
      sub,
      email:
        typeof payload['email'] === 'string' ? payload['email'] : undefined,
      preferredUsername:
        typeof payload['preferred_username'] === 'string'
          ? payload['preferred_username']
          : undefined,
      realmRoles: roles,
      payload,
    };
  }
}
