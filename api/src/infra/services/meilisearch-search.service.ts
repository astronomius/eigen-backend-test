import { Injectable, Inject, OnModuleInit } from '@nestjs/common';
import { Meilisearch } from 'meilisearch';
import { ISearchService, ISearchFilters } from '@application/story/ports/story-search.interface';
import { Story } from '@domain/story/story.entity';
import type { IUserRepository } from '@application/user/ports/user.repository.interface';


@Injectable()
export class MeilisearchSearchService implements ISearchService, OnModuleInit {
  private client: Meilisearch;

  constructor(
    @Inject('IUserRepository')
    private readonly userRepository: IUserRepository,
  ) {
    this.client = new Meilisearch({
      host: process.env.MEILI_HOST || 'http://localhost:7700',
      apiKey: process.env.MEILI_MASTER_KEY || 'masterKey',
    });
  }

  async onModuleInit() {
    try {
      try {
        await this.client.createIndex('stories', { primaryKey: 'id' });
      } catch {
        // Index may already exist, ignore error
      }
      const index = this.client.index('stories');

      await index.updateSettings({
        searchableAttributes: ['title', 'description', 'authorName'],
        filterableAttributes: ['genres', 'status', 'authorId'],
        sortableAttributes: ['voteCount', 'viewCount', 'createdAt'],
      });
    } catch (error) {
      console.warn('Failed to initialize Meilisearch client during module init:', error);
    }
  }

  private async mapStoryToDoc(story: Story) {
    const author = await this.userRepository.findById(story.authorId);
    const authorName = author ? (author.displayName || author.username) : 'Unknown';
    const createdAtTime = story.createdAt instanceof Date ? story.createdAt.getTime() : new Date(story.createdAt).getTime();
    return {
      id: story.id,
      title: story.title,
      description: story.description,
      authorId: story.authorId,
      authorName,
      genres: story.genres,
      status: story.status,
      voteCount: story.voteCount,
      viewCount: story.viewCount,
      createdAt: createdAtTime,
    };
  }

  async indexStory(story: Story): Promise<void> {
    const doc = await this.mapStoryToDoc(story);
    await this.client.index('stories').addDocuments([doc]);
  }

  async updateStory(story: Story): Promise<void> {
    const doc = await this.mapStoryToDoc(story);
    await this.client.index('stories').updateDocuments([doc]);
  }

  async deleteStory(storyId: string): Promise<void> {
    await this.client.index('stories').deleteDocument(storyId);
  }

  async searchStories(
    query: string,
    filters?: ISearchFilters,
    limit = 10,
    offset = 0,
  ): Promise<{ hits: any[]; total: number }> {
    const filterArray: string[] = [];
    if (filters) {
      if (filters.genre) {
        if (Array.isArray(filters.genre)) {
          const genreFilters = filters.genre.map((g) => `genres = "${g}"`).join(' OR ');
          filterArray.push(`(${genreFilters})`);
        } else {
          filterArray.push(`genres = "${filters.genre}"`);
        }
      }

      if (filters.currentUserId) {
        filterArray.push(`(status = "ONGOING" OR status = "COMPLETED" OR (status = "DRAFT" AND authorId = "${filters.currentUserId}"))`);
      } else {
        filterArray.push(`(status = "ONGOING" OR status = "COMPLETED")`);
      }

      if (filters.status) {
        filterArray.push(`status = "${filters.status}"`);
      }
    } else {
      filterArray.push(`(status = "ONGOING" OR status = "COMPLETED")`);
    }

    const searchParams: any = {
      limit,
      offset,
    };
    if (filterArray.length > 0) {
      searchParams.filter = filterArray.join(' AND ');
    }

    const result = await this.client.index('stories').search(query, searchParams);
    return {
      hits: result.hits,
      total: result.estimatedTotalHits !== undefined ? result.estimatedTotalHits : result.hits.length,
    };
  }
}

