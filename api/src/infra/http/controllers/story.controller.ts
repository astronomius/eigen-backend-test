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
  Query,
  HttpCode,
  HttpStatus,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Inject,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import type { ISearchService } from '@application/story/ports/story-search.interface';
import type { ITokenService } from '@application/common/ports/token-service.interface';
import { CreateStoryUseCase } from '@application/story/use-cases/create-story.use-case';


import { UpdateStoryUseCase } from '@application/story/use-cases/update-story.use-case';
import { DeleteStoryUseCase } from '@application/story/use-cases/delete-story.use-case';
import { BrowseStoriesUseCase } from '@application/story/use-cases/browse-stories.use-case';
import { GetStoryDetailUseCase } from '@application/story/use-cases/get-story-detail.use-case';
import { AddChapterUseCase } from '@application/story/use-cases/add-chapter.use-case';
import { EditChapterUseCase } from '@application/story/use-cases/edit-chapter.use-case';
import { PublishChapterUseCase } from '@application/story/use-cases/publish-chapter.use-case';
import { ReadChapterUseCase } from '@application/story/use-cases/read-chapter.use-case';
import { ListChaptersUseCase } from '@application/story/use-cases/list-chapters.use-case';
import { GetTrendingStoriesUseCase } from '@application/story/use-cases/get-trending-stories.use-case';
import {
  CreateStoryDto,
  UpdateStoryDto,
  AddChapterDto,
  EditChapterDto,
  BrowseStoriesFiltersDto,
} from '../dto/story.dto';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { Roles } from '../guards/roles.decorator';

@ApiTags('Stories')
@Controller('story')
@RateLimit({ tier: 'READ' })
export class StoryController {
  constructor(
    private readonly createStoryUseCase: CreateStoryUseCase,
    private readonly updateStoryUseCase: UpdateStoryUseCase,
    private readonly deleteStoryUseCase: DeleteStoryUseCase,
    private readonly browseStoriesUseCase: BrowseStoriesUseCase,
    private readonly getStoryDetailUseCase: GetStoryDetailUseCase,
    private readonly addChapterUseCase: AddChapterUseCase,
    private readonly editChapterUseCase: EditChapterUseCase,
    private readonly publishChapterUseCase: PublishChapterUseCase,
    private readonly readChapterUseCase: ReadChapterUseCase,
    private readonly listChaptersUseCase: ListChaptersUseCase,
    private readonly getTrendingStoriesUseCase: GetTrendingStoriesUseCase,
    @Inject('ISearchService')
    private readonly searchService: ISearchService,
    @Inject('ITokenService')
    private readonly tokenService: ITokenService,
  ) {}

  private async getOptionalUserId(req: any): Promise<string | null> {
    const authHeader = req.headers['authorization'];
    if (!authHeader) return null;
    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') return null;
    try {
      const decoded = await this.tokenService.verifyAccessToken(parts[1]);
      return decoded.sub || null;
    } catch {
      return null;
    }
  }

  @Post()
  @RateLimit({ tier: 'WRITE' })
  @RateLimit({ tier: 'WRITE' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('WRITER', 'ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new story' })
  @ApiResponse({ status: 201, description: 'Story created successfully' })
  async createStory(@Req() req: any, @Body() dto: CreateStoryDto) {
    try {
      const story = await this.createStoryUseCase.execute({
        ...dto,
        authorId: req.user.id,
      });
      return story;
    } catch (error: any) {
      throw new BadRequestException(error.message);
    }
  }

  @Patch(':id')
  @RateLimit({ tier: 'WRITE' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('WRITER', 'ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update story metadata and/or status' })
  @ApiResponse({ status: 200, description: 'Story updated successfully' })
  async updateStory(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: UpdateStoryDto,
  ) {
    try {
      const story = await this.updateStoryUseCase.execute(req.user.id, req.user.role, id, dto);
      return story;
    } catch (error: any) {
      if (error.message.includes('not found'))
        throw new NotFoundException(error.message);
      if (error.message.includes('own this story'))
        throw new ForbiddenException(error.message);
      throw new BadRequestException(error.message);
    }
  }

  @Delete(':id')
  @RateLimit({ tier: 'WRITE' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('WRITER', 'ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a story (Owner or Admin)' })
  @ApiResponse({ status: 200, description: 'Story deleted successfully' })
  async deleteStory(@Req() req: any, @Param('id') id: string) {
    try {
      await this.deleteStoryUseCase.execute(req.user.id, req.user.role, id);
      return { message: 'Story deleted successfully' };
    } catch (error: any) {
      if (error.message.includes('not found'))
        throw new NotFoundException(error.message);
      if (error.message.includes('delete this story'))
        throw new ForbiddenException(error.message);
      throw new BadRequestException(error.message);
    }
  }

  @Get()
  @ApiOperation({ summary: 'Browse stories' })
  @ApiResponse({ status: 200, description: 'Stories fetched successfully' })
  async browseStories(@Query() filters: BrowseStoriesFiltersDto) {
    return await this.browseStoriesUseCase.execute(filters);
  }

  @Get('search')
  @ApiOperation({ summary: 'Search stories' })
  @ApiResponse({ status: 200, description: 'Search results returned' })
  async searchStories(
    @Req() req: any,
    @Query('q') query?: string,
    @Query('genre') genre?: string | string[],
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    if (!query || query.trim() === '') {
      const pageNum = Number(page) || 1;
      const limitNum = Number(limit) || 10;
      return await this.browseStoriesUseCase.execute({
        page: pageNum,
        limit: limitNum,
        genreSlug: typeof genre === 'string' ? genre : undefined,
      });
    }

    const userId = await this.getOptionalUserId(req);
    const pageNum = Number(page) || 1;
    const limitNum = Number(limit) || 10;
    const offset = (pageNum - 1) * limitNum;

    const { hits, total } = await this.searchService.searchStories(
      query,
      {
        genre,
        currentUserId: userId,
      },
      limitNum,
      offset,
    );

    return {
      stories: hits,
      total,
      page: pageNum,
      limit: limitNum,
    };
  }

  @Get('trending')
  @ApiOperation({ summary: 'Get trending stories' })
  @ApiResponse({ status: 200, description: 'List of trending stories' })
  async getTrendingStories(@Query('limit') limit?: string) {
    const limitNum = Number(limit) || 10;
    return await this.getTrendingStoriesUseCase.execute(limitNum);
  }

  @Get(':id')

  @ApiOperation({ summary: 'Get story details and chapter list' })
  @ApiResponse({ status: 200, description: 'Story details found' })
  async getStoryDetail(@Req() req: any, @Param('id') id: string) {
    try {
      const userId = await this.getOptionalUserId(req);
      return await this.getStoryDetailUseCase.execute(userId, id);
    } catch (error: any) {
      throw new NotFoundException(error.message);
    }
  }

  @Get(':id/chapter')
  @ApiOperation({ summary: 'List chapters of a story' })
  @ApiResponse({ status: 200, description: 'List of chapters' })
  async listChapters(@Req() req: any, @Param('id') storyId: string) {
    try {
      const userId = await this.getOptionalUserId(req);
      const chapters = await this.listChaptersUseCase.execute(userId, storyId);
      return chapters;
    } catch (error: any) {
      if (error.message.includes('not found'))
        throw new NotFoundException(error.message);
      throw new BadRequestException(error.message);
    }
  }

  @Post(':id/chapter')
  @RateLimit({ tier: 'WRITE' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('WRITER', 'ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Add a new chapter to a story' })
  @ApiResponse({ status: 201, description: 'Chapter added successfully' })
  async addChapter(
    @Req() req: any,
    @Param('id') storyId: string,
    @Body() dto: AddChapterDto,
  ) {
    try {
      const chapter = await this.addChapterUseCase.execute(
        req.user.id,
        storyId,
        dto,
      );
      return chapter;
    } catch (error: any) {
      if (error.message.includes('not found'))
        throw new NotFoundException(error.message);
      if (error.message.includes('own this story'))
        throw new ForbiddenException(error.message);
      throw new BadRequestException(error.message);
    }
  }

  @Patch(':id/chapter/:chapterId')
  @RateLimit({ tier: 'WRITE' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('WRITER', 'ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Edit an existing chapter' })
  @ApiResponse({ status: 200, description: 'Chapter updated successfully' })
  async editChapter(
    @Req() req: any,
    @Param('id') storyId: string,
    @Param('chapterId') chapterId: string,
    @Body() dto: EditChapterDto,
  ) {
    try {
      const chapter = await this.editChapterUseCase.execute(
        req.user.id,
        storyId,
        chapterId,
        dto,
      );
      return chapter;
    } catch (error: any) {
      if (error.message.includes('not found'))
        throw new NotFoundException(error.message);
      if (error.message.includes('own this story'))
        throw new ForbiddenException(error.message);
      throw new BadRequestException(error.message);
    }
  }

  @Post(':id/chapter/:chapterId/publish')
  @RateLimit({ tier: 'WRITE' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('WRITER', 'ADMIN')
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Publish a chapter' })
  @ApiResponse({ status: 200, description: 'Chapter published successfully' })
  async publishChapter(
    @Req() req: any,
    @Param('id') storyId: string,
    @Param('chapterId') chapterId: string,
  ) {
    try {
      const chapter = await this.publishChapterUseCase.execute(
        req.user.id,
        storyId,
        chapterId,
      );
      return chapter;
    } catch (error: any) {
      if (error.message.includes('not found'))
        throw new NotFoundException(error.message);
      if (error.message.includes('own this story'))
        throw new ForbiddenException(error.message);
      throw new BadRequestException(error.message);
    }
  }

  @Get(':id/chapter/:chapterId')
  @ApiOperation({ summary: 'Read a chapter' })
  @ApiResponse({ status: 200, description: 'Chapter body content fetched' })
  async readChapter(
    @Req() req: any,
    @Param('id') storyId: string,
    @Param('chapterId') chapterId: string,
  ) {
    try {
      const userId = await this.getOptionalUserId(req);
      const chapter = await this.readChapterUseCase.execute(
        userId,
        storyId,
        chapterId,
      );
      return chapter;
    } catch (error: any) {
      if (error.message.includes('not found'))
        throw new NotFoundException(error.message);
      if (error.message.includes('access to this draft'))
        throw new ForbiddenException(error.message);
      throw new BadRequestException(error.message);
    }
  }
}
