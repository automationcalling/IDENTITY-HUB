import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import type { JwtUser } from '../auth/jwt.strategy';

@Controller('samples')
@ApiTags('samples')
@ApiBearerAuth('bearer')
export class SamplesController {
  @Get('profile-data')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('sample:profile-data')
  profileData(@Req() req: Request & { user: JwtUser }) {
    return {
      resource: 'profile-data',
      message: 'Visible to users granted Profile Data service access.',
      allowedRoles: ['sample:profile-data'],
      grantedRoles: req.user.realmRoles,
      subject: req.user.sub,
    };
  }

  @Get('admin-report')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('sample:admin-report')
  adminReport(@Req() req: Request & { user: JwtUser }) {
    return {
      resource: 'admin-report',
      message: 'Visible to users granted Admin Report service access.',
      allowedRoles: ['sample:admin-report'],
      grantedRoles: req.user.realmRoles,
      subject: req.user.sub,
    };
  }
}
