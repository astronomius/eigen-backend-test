import { Injectable } from '@nestjs/common';
import { eq, and, sql } from 'drizzle-orm';
import { DbService } from '../drizzle.service';
import { IChapterRepository } from '@application/story/ports/chapter.repository.interface';
import { Chapter } from '@domain/story/chapter.entity';
import { ChapterMapper } from '../mappers/chapter.mapper';
import { chapters } from '../schema';

@Injectable()
export class DrizzleChapterRepository implements IChapterRepository {
  constructor(private readonly db: DbService) {}

  async save(chapter: Chapter): Promise<Chapter> {
    const persistenceChapter = ChapterMapper.toPersistence(chapter);
    await this.db.db
      .insert(chapters)
      .values(persistenceChapter)
      .onConflictDoUpdate({
        target: chapters.id,
        set: {
          title: persistenceChapter.title,
          content: persistenceChapter.content,
          orderIndex: persistenceChapter.orderIndex,
          wordCount: persistenceChapter.wordCount,
          viewCount: persistenceChapter.viewCount,
          status: persistenceChapter.status,
          publishedAt: persistenceChapter.publishedAt,
          updatedAt: persistenceChapter.updatedAt,
        },
      });
    return chapter;
  }

  async findById(storyId: string, chapterId: string): Promise<Chapter | null> {
    const rows = await this.db.db
      .select()
      .from(chapters)
      .where(and(eq(chapters.id, chapterId), eq(chapters.storyId, storyId)))
      .limit(1);

    if (rows.length === 0) return null;
    return ChapterMapper.toDomain(rows[0]);
  }

  async findManyByStoryId(
    storyId: string,
    includeDrafts: boolean,
  ): Promise<Chapter[]> {
    const query = this.db.db
      .select()
      .from(chapters)
      .where(
        includeDrafts
          ? eq(chapters.storyId, storyId)
          : and(
              eq(chapters.storyId, storyId),
              eq(chapters.status, 'PUBLISHED'),
            ),
      )
      .orderBy(chapters.orderIndex);

    const rows = await query;
    return rows.map((r) => ChapterMapper.toDomain(r) as Chapter);
  }

  async getNextOrderIndex(storyId: string): Promise<number> {
    const rows = await this.db.db
      .select({ maxIndex: sql<number>`max(${chapters.orderIndex})` })
      .from(chapters)
      .where(eq(chapters.storyId, storyId));

    const maxVal = rows[0]?.maxIndex;
    if (maxVal === null || maxVal === undefined) {
      return 0; // Start at 0 or 1, let's start at 0 (or 1, let's return 0)
    }
    return Number(maxVal) + 1;
  }

  async delete(id: string): Promise<void> {
    await this.db.db.delete(chapters).where(eq(chapters.id, id));
  }
}
