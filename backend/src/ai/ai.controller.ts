import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { AiAuthGuard } from './ai.guard';
import { ParseStudentInputDto } from './ai.normalize';
import { AiService } from './ai.service';

@Controller('api/ai')
@UseGuards(AiAuthGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('parse-student')
  async parseStudent(@Body() body: ParseStudentInputDto) {
    const draft = await this.aiService.parseStudentText(body);
    return { draft };
  }
}
