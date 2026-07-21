import { Injectable } from '@nestjs/common';
import { eq, and, or, gt, isNull, inArray, asc } from 'drizzle-orm';
import { DbService } from '../drizzle.service';
import {
  ICommentRepository,
  CommentWithReplies,
} from '@application/comment/ports/comment.repository.interface';
import { Comment } from '@domain/comment/comment.entity';
import { CommentMapper } from '../mappers/comment.mapper';
import { comments } from '../schema';

@Injectable()
export class DrizzleCommentRepository implements ICommentRepository {
  constructor(private readonly db: DbService) {}

  async save(comment: Comment): Promise<Comment> {
    const persistenceComment = CommentMapper.toPersistence(comment);
    await this.db.db
      .insert(comments)
      .values(persistenceComment)
      .onConflictDoUpdate({
        target: comments.id,
        set: {
          content: persistenceComment.content,
          updatedAt: persistenceComment.updatedAt,
        },
      });
    return comment;
  }

  async findById(id: string): Promise<Comment | null> {
    const rows = await this.db.db
      .select()
      .from(comments)
      .where(eq(comments.id, id))
      .limit(1);
    if (rows.length === 0) return null;
    return CommentMapper.toDomain(rows[0]);
  }

  async delete(id: string): Promise<void> {
    await this.db.db.delete(comments).where(eq(comments.id, id));
  }

  async findChapterComments(
    chapterId: string,
    limit: number,
    cursor?: string,
  ): Promise<{
    comments: CommentWithReplies[];
    nextCursor: string | null;
    hasNextPage: boolean;
  }> {
    const rootConditions = [
      eq(comments.chapterId, chapterId),
      isNull(comments.parentId),
    ];

    if (cursor) {
      try {
        const decoded = Buffer.from(cursor, 'base64').toString('utf-8');
        const parts = decoded.split('_');
        if (parts.length === 2) {
          const cursorCreatedAt = new Date(parts[0]);
          const cursorId = parts[1];
          rootConditions.push(
            or(
              gt(comments.createdAt, cursorCreatedAt),
              and(
                eq(comments.createdAt, cursorCreatedAt),
                gt(comments.id, cursorId),
              ),
            )!,
          );
        }
      } catch {
        // Ignore malformed cursor and return standard first page
      }
    }

    const rootRows = await this.db.db
      .select()
      .from(comments)
      .where(and(...rootConditions))
      .orderBy(asc(comments.createdAt), asc(comments.id))
      .limit(limit + 1);

    const hasNextPage = rootRows.length > limit;
    if (hasNextPage) {
      rootRows.pop();
    }

    if (rootRows.length === 0) {
      return {
        comments: [],
        nextCursor: null,
        hasNextPage: false,
      };
    }

    const rootIds = rootRows.map((r) => r.id);
    const repliesRows = await this.db.db
      .select()
      .from(comments)
      .where(
        and(
          eq(comments.chapterId, chapterId),
          inArray(comments.parentId, rootIds),
        ),
      )
      .orderBy(asc(comments.createdAt));

    const repliesByParentId: Record<string, Comment[]> = {};
    for (const row of repliesRows) {
      const parentId = row.parentId!;
      if (!repliesByParentId[parentId]) {
        repliesByParentId[parentId] = [];
      }
      const domainReply = CommentMapper.toDomain(row);
      if (domainReply) {
        repliesByParentId[parentId].push(domainReply);
      }
    }

    const commentsWithReplies: CommentWithReplies[] = rootRows.map((row) => {
      const domainComment = CommentMapper.toDomain(row) as Comment;
      const replies = repliesByParentId[row.id] || [];
      return Object.assign(domainComment, { replies });
    });

    let nextCursor: string | null = null;
    if (hasNextPage && rootRows.length > 0) {
      const lastRoot = rootRows[rootRows.length - 1];
      nextCursor = Buffer.from(
        lastRoot.createdAt.toISOString() + '_' + lastRoot.id,
      ).toString('base64');
    }

    return {
      comments: commentsWithReplies,
      nextCursor,
      hasNextPage,
    };
  }
}
