import { Injectable } from '@nestjs/common';
import { eq, and, sql } from 'drizzle-orm';
import { DbService } from '../drizzle.service';
import {
  IReadingProgressRepository,
  ReadingProgressWithMetadata,
} from '@application/reading-progress/ports/reading-progress.repository.interface';
import { ReadingProgress } from '@domain/reading-progress/reading-progress.entity';
import { ReadingProgressMapper } from '../mappers/reading-progress.mapper';
import { readingProgress, stories, chapters } from '../schema';
import { randomUUID } from 'crypto';

@Injectable()
export class DrizzleReadingProgressRepository implements IReadingProgressRepository {
  constructor(private readonly db: DbService) {}

  async upsert(
    userId: string,
    storyId: string,
    chapterId: string,
  ): Promise<ReadingProgress> {
    const progressId = randomUUID();
    const now = new Date();

    // AC 16.2: SQL Upsert with ON CONFLICT (user_id, story_id) DO UPDATE
    await this.db.db
      .insert(readingProgress)
      .values({
        id: progressId,
        userId,
        storyId,
        lastChapterId: chapterId,
        lastReadAt: now,
      })
      .onConflictDoUpdate({
        target: [readingProgress.userId, readingProgress.storyId],
        set: {
          lastChapterId: chapterId,
          lastReadAt: now,
        },
      });

    const row = await this.findByUserAndStory(userId, storyId);
    return row!;
  }

  async findByUserAndStory(
    userId: string,
    storyId: string,
  ): Promise<ReadingProgress | null> {
    const rows = await this.db.db
      .select()
      .from(readingProgress)
      .where(
        and(
          eq(readingProgress.userId, userId),
          eq(readingProgress.storyId, storyId),
        ),
      )
      .limit(1);
    if (rows.length === 0) return null;
    return ReadingProgressMapper.toDomain(rows[0]);
  }

  async getUserProgressList(
    userId: string,
  ): Promise<ReadingProgressWithMetadata[]> {
    // AC 17.1: Retrieve user progress items sorted by lastReadAt DESC, joined with story and chapter titles
    const rows = await this.db.db
      .select({
        id: readingProgress.id,
        userId: readingProgress.userId,
        storyId: readingProgress.storyId,
        lastChapterId: readingProgress.lastChapterId,
        lastReadAt: readingProgress.lastReadAt,
        storyTitle: stories.title,
        storyCoverUrl: stories.coverUrl,
        lastChapterTitle: chapters.title,
        lastChapterOrderIndex: chapters.orderIndex,
      })
      .from(readingProgress)
      .innerJoin(stories, eq(readingProgress.storyId, stories.id))
      .innerJoin(chapters, eq(readingProgress.lastChapterId, chapters.id))
      .where(eq(readingProgress.userId, userId))
      .orderBy(sql`${readingProgress.lastReadAt} DESC`);

    return rows.map((r) => {
      const progress = new ReadingProgress(
        r.id,
        r.userId,
        r.storyId,
        r.lastChapterId,
        r.lastReadAt,
      );
      return Object.assign(progress, {
        storyTitle: r.storyTitle,
        storyCoverUrl: r.storyCoverUrl,
        lastChapterTitle: r.lastChapterTitle,
        lastChapterOrderIndex: r.lastChapterOrderIndex,
      });
    });
  }
}
