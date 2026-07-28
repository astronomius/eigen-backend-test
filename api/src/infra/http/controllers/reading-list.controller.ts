import { RateLimit } from '../../security/rate-limit.decorator';
import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
  Req,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import * as jwt from 'jsonwebtoken';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { CreateReadingListUseCase } from '@application/reading-list/use-cases/create-reading-list.use-case';
import { AddStoryToReadingListUseCase } from '@application/reading-list/use-cases/add-story-to-reading-list.use-case';
import { RemoveStoryFromReadingListUseCase } from '@application/reading-list/use-cases/remove-story-from-reading-list.use-case';
import { UpdateReadingListVisibilityUseCase } from '@application/reading-list/use-cases/update-reading-list-visibility.use-case';
import { DeleteReadingListUseCase } from '@application/reading-list/use-cases/delete-reading-list.use-case';
import { GetUserReadingListsUseCase } from '@application/reading-list/use-cases/get-user-reading-lists.use-case';
import {
  CreateReadingListDto,
  UpdateReadingListDto,
} from '../dto/reading-list.dto';

@ApiTags('Reading Lists')
@Controller()
@RateLimit({ tier: 'READ' })
@RateLimit({ tier: 'READ' })
export class ReadingListController {
  constructor(
    private readonly createReadingListUseCase: CreateReadingListUseCase,
    private readonly addStoryToReadingListUseCase: AddStoryToReadingListUseCase,
    private readonly removeStoryFromReadingListUseCase: RemoveStoryFromReadingListUseCase,
    private readonly updateReadingListVisibilityUseCase: UpdateReadingListVisibilityUseCase,
    private readonly deleteReadingListUseCase: DeleteReadingListUseCase,
    private readonly getUserReadingListsUseCase: GetUserReadingListsUseCase,
  ) {}

  @Get('reading-list')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get own reading lists' })
  @ApiResponse({
    status: 200,
    description: 'Own reading lists fetched successfully',
  })
  async getOwnReadingLists(@Req() req: any) {
    try {
      return await this.getUserReadingListsUseCase.execute(
        req.user.id,
        req.user.id,
      );
    } catch (error: any) {
      throw new BadRequestException(error.message);
    }
  }

  @Post('reading-list')
  @RateLimit({ tier: 'WRITE' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new reading list' })
  @ApiResponse({
    status: 201,
    description: 'Reading list created successfully',
  })
  async createReadingList(@Req() req: any, @Body() dto: CreateReadingListDto) {
    try {
      return await this.createReadingListUseCase.execute({
        userId: req.user.id,
        name: dto.name,
        description: dto.description,
        isPublic: dto.isPublic,
      });
    } catch (error: any) {
      throw new BadRequestException(error.message);
    }
  }

  @Patch('reading-list/:id')
  @RateLimit({ tier: 'WRITE' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a reading list name/visibility' })
  @ApiResponse({
    status: 200,
    description: 'Reading list updated successfully',
  })
  async updateReadingList(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: UpdateReadingListDto,
  ) {
    try {
      return await this.updateReadingListVisibilityUseCase.execute({
        userId: req.user.id,
        listId: id,
        name: dto.name,
        description: dto.description,
        isPublic: dto.isPublic,
      });
    } catch (error: any) {
      if (error.message.includes('not found'))
        throw new NotFoundException(error.message);
      if (error.message.includes('owner of the reading list'))
        throw new ForbiddenException(error.message);
      throw new BadRequestException(error.message);
    }
  }

  @Delete('reading-list/:id')
  @RateLimit({ tier: 'WRITE' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a reading list' })
  @ApiResponse({
    status: 200,
    description: 'Reading list deleted successfully',
  })
  async deleteReadingList(@Req() req: any, @Param('id') id: string) {
    try {
      await this.deleteReadingListUseCase.execute(req.user.id, id);
      return { message: 'Reading list deleted successfully' };
    } catch (error: any) {
      if (error.message.includes('not found'))
        throw new NotFoundException(error.message);
      if (error.message.includes('owner of the reading list'))
        throw new ForbiddenException(error.message);
      throw new BadRequestException(error.message);
    }
  }

  @Post('reading-list/:id/story/:storyId')
  @RateLimit({ tier: 'WRITE' })
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Add a story to a reading list' })
  @ApiResponse({ status: 200, description: 'Story added successfully' })
  async addStory(
    @Req() req: any,
    @Param('id') listId: string,
    @Param('storyId') storyId: string,
  ) {
    try {
      await this.addStoryToReadingListUseCase.execute(
        req.user.id,
        listId,
        storyId,
      );
      return { success: true };
    } catch (error: any) {
      if (error.message.includes('not found'))
        throw new NotFoundException(error.message);
      if (error.message.includes('owner of the reading list'))
        throw new ForbiddenException(error.message);
      throw new BadRequestException(error.message);
    }
  }

  @Delete('reading-list/:id/story/:storyId')
  @RateLimit({ tier: 'WRITE' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remove a story from a reading list' })
  @ApiResponse({ status: 200, description: 'Story removed successfully' })
  async removeStory(
    @Req() req: any,
    @Param('id') listId: string,
    @Param('storyId') storyId: string,
  ) {
    try {
      await this.removeStoryFromReadingListUseCase.execute(
        req.user.id,
        listId,
        storyId,
      );
      return { success: true };
    } catch (error: any) {
      if (error.message.includes('not found'))
        throw new NotFoundException(error.message);
      if (error.message.includes('owner of the reading list'))
        throw new ForbiddenException(error.message);
      throw new BadRequestException(error.message);
    }
  }

  @Get('user/:id/reading-list')
  @ApiOperation({ summary: 'Get public reading lists of a user' })
  @ApiResponse({
    status: 200,
    description: 'Public reading lists fetched successfully',
  })
  async getUserReadingLists(@Req() req: any, @Param('id') userId: string) {
    try {
      const authHeader = req.headers['authorization'];
      let callerId: string | undefined;
      if (authHeader) {
        try {
          const parts = authHeader.split(' ');
          if (parts.length === 2 && parts[0] === 'Bearer') {
            const secret = process.env.JWT_SECRET || 'supersecret';
            const decoded = jwt.verify(parts[1], secret) as any;
            callerId = decoded.sub;
          }
        } catch {}
      }
      return await this.getUserReadingListsUseCase.execute(userId, callerId);
    } catch (error: any) {
      throw new BadRequestException(error.message);
    }
  }
}
