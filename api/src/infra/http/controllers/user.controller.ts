import { RateLimit } from '../../security/rate-limit.decorator';
import {
  Controller,
  Get,
  Patch,
  Post,
  Param,
  Body,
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
import { GetProfileUseCase } from '@application/user/use-cases/get-profile.use-case';
import { UpdateProfileUseCase } from '@application/user/use-cases/update-profile.use-case';
import { ToggleFollowUseCase } from '@application/user/use-cases/toggle-follow.use-case';
import { UpdateProfileDto } from '../dto/user.dto';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';

@ApiTags('Users')
@Controller('user')
@RateLimit({ tier: 'READ' })
export class UserController {
  constructor(
    private readonly getProfileUseCase: GetProfileUseCase,
    private readonly updateProfileUseCase: UpdateProfileUseCase,
    private readonly toggleFollowUseCase: ToggleFollowUseCase,
  ) {}

  @Get(':id')
  @ApiOperation({ summary: "Get a user's public profile and follow counts" })
  @ApiResponse({ status: 200, description: 'Profile found' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getProfile(@Param('id') id: string) {
    try {
      const result = await this.getProfileUseCase.execute(id);
      return {
        id: result.user.id,
        username: result.user.username,
        displayName: result.user.displayName,
        bio: result.user.bio,
        avatarUrl: result.user.avatarUrl,
        role: result.user.role,
        followersCount: result.followersCount,
        followingCount: result.followingCount,
      };
    } catch (error: any) {
      throw new NotFoundException(error.message);
    }
  }

  @Patch('me')
  @RateLimit({ tier: 'WRITE' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update your own profile' })
  @ApiResponse({ status: 200, description: 'Profile updated successfully' })
  @ApiResponse({ status: 400, description: 'Invalid data' })
  async updateProfile(@Req() req: any, @Body() dto: UpdateProfileDto) {
    try {
      const user = await this.updateProfileUseCase.execute(req.user.id, dto);
      return {
        id: user.id,
        username: user.username,
        email: user.email,
        displayName: user.displayName,
        bio: user.bio,
        avatarUrl: user.avatarUrl,
        role: user.role,
        updatedAt: user.updatedAt,
      };
    } catch (error: any) {
      throw new BadRequestException(error.message);
    }
  }

  @Post(':id/follow')
  @RateLimit({ tier: 'WRITE' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Toggle follow/unfollow a user' })
  @ApiResponse({ status: 200, description: 'Follow status toggled' })
  @ApiResponse({
    status: 400,
    description: 'Cannot follow yourself or invalid user',
  })
  async toggleFollow(@Req() req: any, @Param('id') followingId: string) {
    try {
      return await this.toggleFollowUseCase.execute(req.user.id, followingId);
    } catch (error: any) {
      throw new BadRequestException(error.message);
    }
  }
}
