import { RateLimit } from '../../security/rate-limit.decorator';
import {
  Controller,
  Get,
  Param,
  UseGuards,
  Req,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { GetContinueReadingUseCase } from '@application/reading-progress/use-cases/get-continue-reading.use-case';
import { GetStoryReadingProgressUseCase } from '@application/reading-progress/use-cases/get-story-reading-progress.use-case';

@ApiTags('Reading Progress')
@Controller('reading-progress')
@RateLimit({ tier: 'READ' })
export class ReadingProgressController {
  constructor(
    private readonly getContinueReadingUseCase: GetContinueReadingUseCase,
    private readonly getStoryReadingProgressUseCase: GetStoryReadingProgressUseCase,
  ) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get stories user has started reading' })
  @ApiResponse({
    status: 200,
    description: 'Reading progress list fetched successfully',
  })
  async getContinueReading(@Req() req: any) {
    try {
      return await this.getContinueReadingUseCase.execute(req.user.id);
    } catch (error: any) {
      throw new BadRequestException(error.message);
    }
  }

  @Get(':storyId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get reading progress for a specific story' })
  @ApiResponse({ status: 200, description: 'Reading progress found' })
  async getStoryProgress(@Req() req: any, @Param('storyId') storyId: string) {
    try {
      return await this.getStoryReadingProgressUseCase.execute(
        req.user.id,
        storyId,
      );
    } catch (error: any) {
      if (error.message.includes('not found'))
        throw new NotFoundException(error.message);
      throw new BadRequestException(error.message);
    }
  }
}
