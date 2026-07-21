import {
  ICommentRepository,
  CommentWithReplies,
} from '../ports/comment.repository.interface';
import { IStoryRepository } from '@application/story/ports/story.repository.interface';
import { IChapterRepository } from '@application/story/ports/chapter.repository.interface';

export interface GetChapterCommentsInput {
  userId: string | null;
  userRole?: string | null;
  storyId: string;
  chapterId: string;
  limit: number;
  cursor?: string;
}

export class GetChapterCommentsUseCase {
  constructor(
    private readonly commentRepository: ICommentRepository,
    private readonly storyRepository: IStoryRepository,
    private readonly chapterRepository: IChapterRepository,
  ) {}

  async execute(input: GetChapterCommentsInput): Promise<{
    comments: CommentWithReplies[];
    nextCursor: string | null;
    hasNextPage: boolean;
  }> {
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

    // AC 1.2: Strict access control on draft chapters
    if (chapter.status === 'DRAFT') {
      const isOwner = input.userId ? story.isOwnedBy(input.userId) : false;
      const isAdmin = input.userRole === 'ADMIN';
      if (!isOwner && !isAdmin) {
        throw new Error('Cannot access to this draft chapter comment');
      }
    }

    return await this.commentRepository.findChapterComments(
      input.chapterId,
      input.limit,
      input.cursor,
    );
  }
}
