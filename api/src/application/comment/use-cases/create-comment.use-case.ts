import { ICommentRepository } from '../ports/comment.repository.interface';
import { IStoryRepository } from '@application/story/ports/story.repository.interface';
import { IChapterRepository } from '@application/story/ports/chapter.repository.interface';
import { IUserRepository } from '../../user/ports/user.repository.interface';
import { IEventPublisher } from '@domain/core/events/event-publisher.interface';
import { Comment } from '@domain/comment/comment.entity';
import { randomUUID } from 'crypto';

export interface CreateCommentInput {
  userId: string;
  userRole: string;
  storyId: string;
  chapterId: string;
  content: string;
  parentId?: string | null;
}

export class CreateCommentUseCase {
  constructor(
    private readonly commentRepository: ICommentRepository,
    private readonly storyRepository: IStoryRepository,
    private readonly chapterRepository: IChapterRepository,
    private readonly userRepository: IUserRepository,
    private readonly eventPublisher: IEventPublisher,
  ) {}

  async execute(input: CreateCommentInput): Promise<Comment> {
    const story = await this.storyRepository.findById(input.storyId);
    if (!story) {
      throw new Error('Story not found');
    }

    const chapter = await this.chapterRepository.findById(
      input.storyId,
      input.chapterId,
    );
    if (!chapter) {
      throw new Error('Chapter not found');
    }

    // AC 1.2: Check if draft and restrict access
    if (chapter.status === 'DRAFT') {
      const isOwner = story.isOwnedBy(input.userId);
      const isAdmin = input.userRole === 'ADMIN';
      if (!isOwner && !isAdmin) {
        throw new Error('Cannot access to this draft chapter comment');
      }
    }

    let resolvedParentId: string | null = null;
    let parentAuthorId: string | null = null;
    
    if (input.parentId) {
      const parentComment = await this.commentRepository.findById(
        input.parentId,
      );
      if (!parentComment) {
        throw new Error('Parent comment not found');
      }
      if (parentComment.chapterId !== input.chapterId) {
        throw new Error('Parent comment must belong to the same chapter');
      }

      parentAuthorId = parentComment.userId;

      // AC 2.2: Nesting folding rule (limit depth <= 1)
      resolvedParentId = parentComment.parentId
        ? parentComment.parentId
        : parentComment.id;
    }

    const comment = new Comment(
      randomUUID(),
      input.chapterId,
      input.userId,
      input.content,
      resolvedParentId,
      new Date(),
      new Date(),
    );

    const savedComment = await this.commentRepository.save(comment);

    // Fetch commenter details
    const commenter = await this.userRepository.findById(input.userId);
    const username = commenter ? commenter.username : 'Unknown';

    // Publish events
    await this.eventPublisher.publish('analytics', 'analytics.event.commented', {
      eventType: 'analytics.event.commented',
      timestamp: new Date().toISOString(),
      payload: { storyId: input.storyId },
      metadata: { correlationId: randomUUID(), producerId: 'CreateCommentUseCase' }
    });

    await this.eventPublisher.publish('notifications', 'notification.chapter.commented', {
      eventType: 'notification.chapter.commented',
      timestamp: new Date().toISOString(),
      payload: {
        id: savedComment.id,
        chapterId: input.chapterId,
        content: savedComment.content,
        username,
        createdAt: savedComment.createdAt.toISOString(),
        authorId: story.authorId,
      },
      metadata: {
        correlationId: randomUUID(),
        producerId: 'CreateCommentUseCase',
      }
    });

    if (parentAuthorId && parentAuthorId !== input.userId) {
      await this.eventPublisher.publish('notifications', 'notification.comment.replied', {
        eventType: 'notification.comment.replied',
        timestamp: new Date().toISOString(),
        payload: {
          id: savedComment.id,
          chapterId: input.chapterId,
          content: savedComment.content,
          username,
          createdAt: savedComment.createdAt.toISOString(),
          parentAuthorId,
        },
        metadata: {
          correlationId: randomUUID(),
          producerId: 'CreateCommentUseCase',
        }
      });
    }

    return savedComment;
  }
}

