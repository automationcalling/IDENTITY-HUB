import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { KeycloakAdminModule } from '../keycloak/keycloak-admin.module';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { SelfOrAdminGuard } from './self-or-admin.guard';

@Module({
  imports: [KeycloakAdminModule, AuthModule],
  controllers: [UsersController],
  providers: [UsersService, SelfOrAdminGuard],
})
export class UsersModule {}
