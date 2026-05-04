import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { SamplesController } from './samples.controller';

@Module({
  imports: [AuthModule],
  controllers: [SamplesController],
})
export class SamplesModule {}
