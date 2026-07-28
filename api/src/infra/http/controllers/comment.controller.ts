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
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import * as jwt from 'jsonwebtoken';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { CreateCommentUseCase } from '@application/comment/use-cases/create-comment.use-case';
import { EditCommentUseCase } from '@application/comment/use-cases/edit-comment.use-case';
import { DeleteCommentUseCase } from '@application/comment/use-cases/delete-comment.use-case';
import { GetChapterCommentsUseCase } from '@application/comment/use-cases/get-chapter-comments.use-case';
import {
  CreateCommentDto,
  EditCommentDto,
  CommentQueryDto,
} from '../dto/comment.dto';

@ApiTags('Comments')
@Controller()
@RateLimit({ tier: 'READ' })
@RateLimit({ tier: 'READ' })
export class CommentController {
  constructor(
    private readonly createCommentUseCase: CreateCommentUseCase,
    private readonly editCommentUseCase: EditCommentUseCase,
    private readonly deleteCommentUseCase: DeleteCommentUseCase,
    private readonly getChapterCommentsUseCase: GetChapterCommentsUseCase,
  ) {}

  private getOptionalUser(req: any): { id: string; role: string } | null {
    const authHeader = req.headers['authorization'];
    if (!authHeader) return null;
    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') return null;
    try {
      const secret = process.env.JWT_SECRET || 'supersecret';
      const decoded = jwt.verify(parts[1], secret) as any;
      return {
        id: decoded.sub || null,
        role: decoded.role || 'READER',
      };
    } catch {
      return null;
    }
  }

  @Get('story/:storyId/chapter/:chapterId/comment')
  @ApiOperation({ summary: 'Get comments of a chapter (paginated & threaded)' })
  @ApiResponse({ status: 200, description: 'Comments fetched successfully' })
  async getComments(
    @Req() req: any,
    @Param('storyId') storyId: string,
    @Param('chapterId') chapterId: string,
    @Query() query: CommentQueryDto,
  ) {
    try {
      const user = this.getOptionalUser(req);
      const result = await this.getChapterCommentsUseCase.execute({
        userId: user ? user.id : null,
        userRole: user ? user.role : null,
        storyId,
        chapterId,
        limit: query.limit || 10,
        cursor: query.cursor,
      });

      return {
        data: result.comments,
        pagination: {
          nextCursor: result.nextCursor,
          hasNextPage: result.hasNextPage,
        },
      };
    } catch (error: any) {
      if (error.message.includes('not found'))
        throw new NotFoundException(error.message);
      if (error.message.includes('draft chapter comment'))
        throw new ForbiddenException(error.message);
      throw new BadRequestException(error.message);
    }
  }

  @Post('story/:storyId/chapter/:chapterId/comment')
  @RateLimit({ tier: 'WRITE' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a comment or reply on a chapter' })
  @ApiResponse({ status: 201, description: 'Comment created successfully' })
  async createComment(
    @Req() req: any,
    @Param('storyId') storyId: string,
    @Param('chapterId') chapterId: string,
    @Body() dto: CreateCommentDto,
  ) {
    try {
      return await this.createCommentUseCase.execute({
        userId: req.user.id,
        userRole: req.user.role,
        storyId,
        chapterId,
        content: dto.content,
        parentId: dto.parentId,
      });
    } catch (error: any) {
      if (error.message.includes('not found'))
        throw new NotFoundException(error.message);
      if (error.message.includes('draft chapter comment'))
        throw new ForbiddenException(error.message);
      throw new BadRequestException(error.message);
    }
  }

  @Patch('comment/:id')
  @RateLimit({ tier: 'WRITE' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Edit a comment' })
  @ApiResponse({ status: 200, description: 'Comment updated successfully' })
  async editComment(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: EditCommentDto,
  ) {
    try {
      return await this.editCommentUseCase.execute({
        commentId: id,
        userId: req.user.id,
        userRole: req.user.role,
        content: dto.content,
      });
    } catch (error: any) {
      if (error.message.includes('not found'))
        throw new NotFoundException(error.message);
      if (error.message.includes('owner of the comment'))
        throw new ForbiddenException(error.message);
      throw new BadRequestException(error.message);
    }
  }

  @Delete('comment/:id')
  @RateLimit({ tier: 'WRITE' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a comment' })
  @ApiResponse({ status: 200, description: 'Comment deleted successfully' })
  async deleteComment(@Req() req: any, @Param('id') id: string) {
    try {
      await this.deleteCommentUseCase.execute({
        commentId: id,
        userId: req.user.id,
        userRole: req.user.role,
      });
      return { message: 'Comment deleted successfully' };
    } catch (error: any) {
      if (error.message.includes('not found'))
        throw new NotFoundException(error.message);
      if (error.message.includes('delete this comment'))
        throw new ForbiddenException(error.message);
      throw new BadRequestException(error.message);
    }
  }
}
