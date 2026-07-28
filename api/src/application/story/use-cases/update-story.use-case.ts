import { IStoryRepository } from '../ports/story.repository.interface';
import { Story, StoryStatus } from '@domain/story/story.entity';
import { IEventPublisher } from '@domain/core/events/event-publisher.interface';
import { ICacheService } from '../../common/ports/cache.interface';
import { randomUUID } from 'crypto';

export interface UpdateStoryInput {
  title?: string;
  description?: string;
  coverUrl?: string | null;
  language?: string;
  isMature?: boolean;
  genres?: string[]; // array of genre slugs
  status?: StoryStatus;
}

export class UpdateStoryUseCase {
  constructor(
    private readonly storyRepository: IStoryRepository,
    private readonly eventPublisher: IEventPublisher,
    private readonly cacheService: ICacheService,
  ) {}

  async execute(
    userId: string,
    storyId: string,
    input: UpdateStoryInput,
  ): Promise<Story> {
    const story = await this.storyRepository.findById(storyId);
    if (!story) {
      throw new Error('Story not found');
    }

    if (!story.isOwnedBy(userId)) {
      throw new Error('You do not own this story');
    }

    let genreSlugs: string[] | undefined;
    if (input.genres !== undefined) {
      if (input.genres.length > 0) {
        const dbGenres = await this.storyRepository.findGenresBySlugs(
          input.genres,
        );
        if (dbGenres.length !== input.genres.length) {
          throw new Error('One or more invalid genres specified');
        }
        genreSlugs = dbGenres.map((g) => g.slug);
      } else {
        genreSlugs = [];
      }
    }

    story.updateMetadata({
      title: input.title,
      description: input.description,
      coverUrl: input.coverUrl,
      language: input.language,
      isMature: input.isMature,
      genres: genreSlugs,
    });

    if (input.status !== undefined) {
      story.transitionStatus(input.status);
    }

    const savedStory = await this.storyRepository.save(story);
    
    await this.eventPublisher.publish('search-indexing', 'search.story.updated', {
      eventType: 'search.story.updated',
      timestamp: new Date().toISOString(),
      payload: {
        id: savedStory.id,
        title: savedStory.title,
        description: savedStory.description,
        authorName: '', // Usually not updated here, or fetch author if needed by search
        genres: savedStory.genres,
        isMature: savedStory.isMature,
        status: savedStory.status,
      },
      metadata: {
        correlationId: randomUUID(),
        producerId: 'UpdateStoryUseCase',
      }
    });

    // Evict story detail cache
    await this.cacheService.del(`story:detail:${storyId}`);

    return savedStory;
  }
}

