import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class CreateRoleDto {
  @ApiProperty({
    example: 'app:billing-reviewer',
    pattern: '^(app|sample):[a-z0-9][a-z0-9:-]{1,62}$',
  })
  @IsString()
  @Matches(/^(app|sample):[a-z0-9][a-z0-9:-]{1,62}$/)
  name!: `app:${string}` | `sample:${string}`;

  @ApiPropertyOptional({ example: 'Can review billing workflows' })
  @IsOptional()
  @IsString()
  @MaxLength(140)
  description?: string;
}
