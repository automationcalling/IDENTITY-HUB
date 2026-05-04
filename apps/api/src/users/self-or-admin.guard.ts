import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { JwtUser } from '../auth/jwt.strategy';

/** Allows `admin` realm role or the user whose `sub` matches route `:id`. */
@Injectable()
export class SelfOrAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<{
      user?: JwtUser;
      params: { id: string };
    }>();
    const user = req.user;
    const id = req.params['id'];
    if (!user) {
      throw new ForbiddenException();
    }
    if (user.realmRoles.includes('admin')) {
      return true;
    }
    if (user.sub === id) {
      return true;
    }
    throw new ForbiddenException('You may only access your own user record');
  }
}
