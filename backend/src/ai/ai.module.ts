import { Module } from '@nestjs/common';
import { AiController } from './ai.controller';
import { AiAuthGuard } from './ai.guard';
import { AiService } from './ai.service';

@Module({
  controllers: [AiController],
  providers: [AiService, AiAuthGuard],
})
export class AiModule {}
