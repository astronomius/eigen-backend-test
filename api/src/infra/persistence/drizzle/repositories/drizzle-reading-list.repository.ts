import { Injectable } from '@nestjs/common';
import { eq, and, sql, inArray } from 'drizzle-orm';
import { DbService } from '../drizzle.service';
import { IReadingListRepository } from '@application/reading-list/ports/reading-list.repository.interface';
import { ReadingList } from '@domain/reading-list/reading-list.entity';
import { ReadingListMapper } from '../mappers/reading-list.mapper';
import { readingLists, readingListStories } from '../schema';

@Injectable()
export class DrizzleReadingListRepository implements IReadingListRepository {
  constructor(private readonly db: DbService) {}

  async save(list: ReadingList): Promise<ReadingList> {
    const persistenceList = ReadingListMapper.toPersistence(list);
    await this.db.db
      .insert(readingLists)
      .values(persistenceList)
      .onConflictDoUpdate({
        target: readingLists.id,
        set: {
          name: persistenceList.name,
          description: persistenceList.description,
          isPublic: persistenceList.isPublic,
          updatedAt: persistenceList.updatedAt,
        },
      });
    return list;
  }

  async findById(id: string): Promise<ReadingList | null> {
    const rows = await this.db.db
      .select()
      .from(readingLists)
      .where(eq(readingLists.id, id))
      .limit(1);
    if (rows.length === 0) return null;

    const storyRows = await this.db.db
      .select({ storyId: readingListStories.storyId })
      .from(readingListStories)
      .where(eq(readingListStories.readingListId, id));

    const storyIds = storyRows.map((s) => s.storyId);
    return ReadingListMapper.toDomain(rows[0], storyIds);
  }

  async delete(id: string): Promise<void> {
    await this.db.db.delete(readingLists).where(eq(readingLists.id, id));
  }

  async findByUserId(
    userId: string,
    currentUserId?: string,
  ): Promise<ReadingList[]> {
    const isOwner = userId === currentUserId;
    const conditions = [eq(readingLists.userId, userId)];

    if (!isOwner) {
      conditions.push(eq(readingLists.isPublic, true));
    }

    const rows = await this.db.db
      .select()
      .from(readingLists)
      .where(and(...conditions))
      .orderBy(readingLists.createdAt);

    if (rows.length === 0) return [];

    const listIds = rows.map((r) => r.id);
    const storyRows = await this.db.db
      .select({
        readingListId: readingListStories.readingListId,
        storyId: readingListStories.storyId,
      })
      .from(readingListStories)
      .where(inArray(readingListStories.readingListId, listIds));

    const storiesByListId = storyRows.reduce((acc, row) => {
      if (!acc[row.readingListId]) {
        acc[row.readingListId] = [];
      }
      acc[row.readingListId].push(row.storyId);
      return acc;
    }, {} as Record<string, string[]>);

    const lists: ReadingList[] = [];
    for (const r of rows) {
      const storyIds = storiesByListId[r.id] || [];
      const domainList = ReadingListMapper.toDomain(r, storyIds);
      if (domainList) {
        lists.push(domainList);
      }
    }
    return lists;
  }

  async addStoryToList(listId: string, storyId: string): Promise<boolean> {
    await this.db.db
      .insert(readingListStories)
      .values({
        readingListId: listId,
        storyId,
        addedAt: new Date(),
      })
      .onConflictDoNothing();
    return true;
  }

  async removeStoryFromList(listId: string, storyId: string): Promise<boolean> {
    await this.db.db
      .delete(readingListStories)
      .where(
        and(
          eq(readingListStories.readingListId, listId),
          eq(readingListStories.storyId, storyId),
        ),
      );
    return true;
  }

  async containsStory(listId: string, storyId: string): Promise<boolean> {
    const rows = await this.db.db
      .select({ count: sql<number>`count(*)` })
      .from(readingListStories)
      .where(
        and(
          eq(readingListStories.readingListId, listId),
          eq(readingListStories.storyId, storyId),
        ),
      );
    return Number(rows[0]?.count || 0) > 0;
  }

  async countByStoryId(storyId: string): Promise<number> {
    const rows = await this.db.db
      .select({ count: sql<number>`count(*)` })
      .from(readingListStories)
      .where(eq(readingListStories.storyId, storyId));
    return Number(rows[0]?.count || 0);
  }
}
