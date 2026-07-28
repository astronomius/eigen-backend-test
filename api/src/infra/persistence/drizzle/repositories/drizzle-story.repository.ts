import { Injectable } from '@nestjs/common';
import { eq, and, inArray, sql } from 'drizzle-orm';
import { DbService } from '../drizzle.service';
import { IStoryRepository } from '@application/story/ports/story.repository.interface';
import { Story } from '@domain/story/story.entity';
import { Genre } from '@domain/story/genre.entity';
import { StoryMapper } from '../mappers/story.mapper';
import { stories, genres, storyGenres, users } from '../schema';

@Injectable()
export class DrizzleStoryRepository implements IStoryRepository {
  constructor(private readonly db: DbService) {}

  async save(story: Story): Promise<Story> {
    const persistenceStory = StoryMapper.toPersistence(story);
    await this.db.db
      .insert(stories)
      .values(persistenceStory)
      .onConflictDoUpdate({
        target: stories.id,
        set: {
          title: persistenceStory.title,
          description: persistenceStory.description,
          coverUrl: persistenceStory.coverUrl,
          status: persistenceStory.status,
          language: persistenceStory.language,
          isMature: persistenceStory.isMature,
          viewCount: persistenceStory.viewCount,
          voteCount: persistenceStory.voteCount,
          updatedAt: persistenceStory.updatedAt,
        },
      });

    // Sync story_genres
    // Wrap within a transaction to maintain data integrity
    await this.db.db.transaction(async (tx) => {
      // First, delete existing
      await tx.delete(storyGenres).where(eq(storyGenres.storyId, story.id));

      // Resolve slugs to IDs and insert
      if (story.genres && story.genres.length > 0) {
        const dbGenres = await tx
          .select()
          .from(genres)
          .where(inArray(genres.slug, story.genres));

        if (dbGenres.length > 0) {
          const genreValues = dbGenres.map((g) => ({
            storyId: story.id,
            genreId: g.id,
          }));
          await tx.insert(storyGenres).values(genreValues);
        }
      }
    });

    return story;
  }

  async findById(id: string): Promise<Story | null> {
    const rows = await this.db.db
      .select()
      .from(stories)
      .where(eq(stories.id, id))
      .limit(1);
    if (rows.length === 0) return null;

    // Get genres
    const genreRows = await this.db.db
      .select({ slug: genres.slug })
      .from(storyGenres)
      .innerJoin(genres, eq(storyGenres.genreId, genres.id))
      .where(eq(storyGenres.storyId, id));

    const genreSlugs = genreRows.map((r) => r.slug);
    return StoryMapper.toDomain(rows[0], genreSlugs);
  }

  async findManyByIds(ids: string[]): Promise<Story[]> {
    if (ids.length === 0) return [];
    
    const rows = await this.db.db
      .select()
      .from(stories)
      .where(inArray(stories.id, ids));
      
    if (rows.length === 0) return [];

    // Get genres for these stories
    const allStoryGenres = await this.db.db
      .select({
        storyId: storyGenres.storyId,
        slug: genres.slug,
      })
      .from(storyGenres)
      .innerJoin(genres, eq(storyGenres.genreId, genres.id))
      .where(inArray(storyGenres.storyId, ids));

    const genresByStoryId: Record<string, string[]> = {};
    for (const sg of allStoryGenres) {
      if (!genresByStoryId[sg.storyId]) {
        genresByStoryId[sg.storyId] = [];
      }
      genresByStoryId[sg.storyId].push(sg.slug);
    }

    return rows.map((row) => StoryMapper.toDomain(row, genresByStoryId[row.id] || []) as Story);
  }

  async delete(id: string): Promise<void> {
    await this.db.db.delete(stories).where(eq(stories.id, id));
  }

  async findAll(filters: {
    limit: number;
    page: number;
    genreSlug?: string;
    status?: string;
    language?: string;
  }): Promise<{ stories: Story[]; total: number }> {
    const limit = filters.limit;
    const offset = (filters.page - 1) * limit;

    const conditions: any[] = [];

    if (filters.language) {
      conditions.push(eq(stories.language, filters.language));
    }

    if (filters.status) {
      if (filters.status === 'PUBLIC') {
        conditions.push(inArray(stories.status, ['ONGOING', 'COMPLETED']));
      } else {
        conditions.push(eq(stories.status, filters.status as any));
      }
    }

    // Filter by genreSlug requires joining storyGenres and genres
    let storyIdsInGenre: string[] | null = null;
    if (filters.genreSlug) {
      const storyGenreRows = await this.db.db
        .select({ storyId: storyGenres.storyId })
        .from(storyGenres)
        .innerJoin(genres, eq(storyGenres.genreId, genres.id))
        .where(eq(genres.slug, filters.genreSlug));

      storyIdsInGenre = storyGenreRows.map((r) => r.storyId);
      if (storyIdsInGenre.length === 0) {
        return { stories: [], total: 0 };
      }
      conditions.push(inArray(stories.id, storyIdsInGenre));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    // Get total count
    const countResult = await this.db.db
      .select({ count: sql<number>`count(*)` })
      .from(stories)
      .where(whereClause);

    const total = Number(countResult[0]?.count || 0);

    // Get stories
    const storyRows = await this.db.db
      .select()
      .from(stories)
      .where(whereClause)
      .limit(limit)
      .offset(offset)
      .orderBy(sql`created_at DESC`);

    if (storyRows.length === 0) {
      return { stories: [], total };
    }

    // Get genre slugs for these stories
    const storyIds = storyRows.map((s) => s.id);
    const allStoryGenres = await this.db.db
      .select({
        storyId: storyGenres.storyId,
        slug: genres.slug,
      })
      .from(storyGenres)
      .innerJoin(genres, eq(storyGenres.genreId, genres.id))
      .where(inArray(storyGenres.storyId, storyIds));

    // Group genre slugs by storyId
    const genresByStoryId: Record<string, string[]> = {};
    for (const sg of allStoryGenres) {
      if (!genresByStoryId[sg.storyId]) {
        genresByStoryId[sg.storyId] = [];
      }
      genresByStoryId[sg.storyId].push(sg.slug);
    }

    const storiesMapped = storyRows.map(
      (row) =>
        StoryMapper.toDomain(row, genresByStoryId[row.id] || []) as Story,
    );

    return {
      stories: storiesMapped,
      total,
    };
  }

  async findGenresBySlugs(slugs: string[]): Promise<Genre[]> {
    if (slugs.length === 0) return [];
    const rows = await this.db.db
      .select()
      .from(genres)
      .where(inArray(genres.slug, slugs));
    return rows.map((r) => new Genre(r.id, r.name, r.slug));
  }

  async getAllGenres(): Promise<Genre[]> {
    const rows = await this.db.db.select().from(genres);
    return rows.map((r) => new Genre(r.id, r.name, r.slug));
  }
}
