import { Comment } from '@domain/comment/comment.entity';

export type CommentWithReplies = Comment & { replies: Comment[] };

export interface ICommentRepository {
  save(comment: Comment): Promise<Comment>;
  findById(id: string): Promise<Comment | null>;
  delete(id: string): Promise<void>;
  findChapterComments(
    chapterId: string,
    limit: number,
    cursor?: string,
  ): Promise<{
    comments: CommentWithReplies[];
    nextCursor: string | null;
    hasNextPage: boolean;
  }>;
}
