import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { KeycloakAdminModule } from '../keycloak/keycloak-admin.module';
import { AccessController } from './access.controller';
import { AccessService } from './access.service';

@Module({
  imports: [AuthModule, KeycloakAdminModule],
  controllers: [AccessController],
  providers: [AccessService],
})
export class AccessModule {}
