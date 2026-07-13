import { IStoryRepository } from '../ports/story.repository.interface';
import { Story, StoryStatus } from '@domain/story/story.entity';
import { ISearchService } from '../ports/story-search.interface';
import { ICacheService } from '../../common/ports/cache.interface';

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
    private readonly searchService: ISearchService,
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
    
    // Sync to search index
    await this.searchService.updateStory(savedStory);

    // Evict story detail cache
    await this.cacheService.del(`story:detail:${storyId}`);

    return savedStory;
  }
}

