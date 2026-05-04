import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { AccessService } from './access.service';
import { CreateRoleDto } from './dto/create-role.dto';

@Controller('access')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles('admin')
@ApiTags('access')
@ApiBearerAuth('bearer')
export class AccessController {
  constructor(private readonly accessService: AccessService) {}

  @Get('roles')
  roles() {
    return this.accessService.roles();
  }

  @Post('roles')
  createRole(@Body() dto: CreateRoleDto) {
    return this.accessService.createRole(dto);
  }

  @Get('protected-endpoints')
  endpoints() {
    return this.accessService.endpoints();
  }
}
