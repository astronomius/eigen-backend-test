import { RateLimit } from '../../security/rate-limit.decorator';
import {
  Controller,
  Post,
  Delete,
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
import { CastVoteUseCase } from '@application/vote/use-cases/cast-vote.use-case';
import { RemoveVoteUseCase } from '@application/vote/use-cases/remove-vote.use-case';

@ApiTags('Votes')
@Controller('story')
@RateLimit({ tier: 'READ' })
export class VoteController {
  constructor(
    private readonly castVoteUseCase: CastVoteUseCase,
    private readonly removeVoteUseCase: RemoveVoteUseCase,
  ) {}

  @Post(':id/vote')
  @RateLimit({ tier: 'WRITE' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Vote (star) a story' })
  @ApiResponse({ status: 201, description: 'Vote registered successfully' })
  async castVote(@Req() req: any, @Param('id') storyId: string) {
    try {
      await this.castVoteUseCase.execute(req.user.id, storyId);
      return { success: true };
    } catch (error: any) {
      if (error.message.includes('not found'))
        throw new NotFoundException(error.message);
      throw new BadRequestException(error.message);
    }
  }

  @Delete(':id/vote')
  @RateLimit({ tier: 'WRITE' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remove vote (unstar) from a story' })
  @ApiResponse({ status: 200, description: 'Vote removed successfully' })
  async removeVote(@Req() req: any, @Param('id') storyId: string) {
    try {
      await this.removeVoteUseCase.execute(req.user.id, storyId);
      return { success: true };
    } catch (error: any) {
      if (error.message.includes('not found'))
        throw new NotFoundException(error.message);
      throw new BadRequestException(error.message);
    }
  }
}
