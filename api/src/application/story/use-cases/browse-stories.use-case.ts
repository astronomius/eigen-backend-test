import { IStoryRepository } from '../ports/story.repository.interface';
import { Story } from '@domain/story/story.entity';

export interface BrowseStoriesInput {
  limit?: number;
  page?: number;
  genreSlug?: string;
  language?: string;
}

export interface BrowseStoriesResult {
  stories: Story[];
  total: number;
  page: number;
  limit: number;
}

export class BrowseStoriesUseCase {
  constructor(
    private readonly storyRepository: IStoryRepository,
  ) {}

  async execute(input: BrowseStoriesInput): Promise<BrowseStoriesResult> {
    const limit = input.limit && input.limit > 0 ? input.limit : 10;
    const page = input.page && input.page > 0 ? input.page : 1;

    // Hardcode status to ONGOING/COMPLETED for public browsing (omit DRAFT)
    const { stories, total } = await this.storyRepository.findAll({
      limit,
      page,
      genreSlug: input.genreSlug,
      language: input.language,
      status: 'PUBLIC', // repo should handle this to fetch ONGOING & COMPLETED
    });

    return {
      stories,
      total,
      page,
      limit,
    };
  }
}
