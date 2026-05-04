import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsString, Matches } from 'class-validator';

export type ManagedRealmRole =
  | 'admin'
  | 'user'
  | `app:${string}`
  | `sample:${string}`;

export class AssignRolesDto {
  @ApiProperty({
    isArray: true,
    example: ['user', 'sample:profile-data'],
    description: 'Managed app roles: admin, user, app:*, or sample:*',
  })
  @IsArray()
  @IsString({ each: true })
  @Matches(
    /^(admin|user|app:[a-z0-9][a-z0-9:-]{1,62}|sample:[a-z0-9][a-z0-9:-]{1,62})$/,
    {
      each: true,
    },
  )
  roles!: ManagedRealmRole[];
}
