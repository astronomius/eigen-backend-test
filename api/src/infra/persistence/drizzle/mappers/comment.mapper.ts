import { Comment } from '@domain/comment/comment.entity';

interface RawComment {
  id: string;
  chapterId: string;
  userId: string;
  content: string;
  parentId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export class CommentMapper {
  static toDomain(raw: unknown): Comment | null {
    if (!raw) return null;
    const r = raw as RawComment;
    return new Comment(
      r.id,
      r.chapterId,
      r.userId,
      r.content,
      r.parentId,
      r.createdAt,
      r.updatedAt,
    );
  }

  static toPersistence(domain: Comment) {
    return {
      id: domain.id,
      chapterId: domain.chapterId,
      userId: domain.userId,
      content: domain.content,
      parentId: domain.parentId,
      createdAt: domain.createdAt,
      updatedAt: domain.updatedAt,
    };
  }
}
