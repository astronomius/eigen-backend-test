import { IStoryRepository } from '../ports/story.repository.interface';
import { ICacheService } from '../../common/ports/cache.interface';
import { Story } from '@domain/story/story.entity';

export class GetTrendingStoriesUseCase {
  constructor(
    private readonly storyRepository: IStoryRepository,
    private readonly cacheService: ICacheService,
  ) {}

  async execute(limit: number = 10): Promise<Story[]> {
    // Get top story IDs from Redis sorted set
    const storyIds = await this.cacheService.zrevrange('trending:scores', 0, limit - 1);
    
    if (storyIds.length === 0) {
      return [];
    }

    // Fetch stories from database
    const stories = await this.storyRepository.findManyByIds(storyIds);

    // Reorder stories to match the trending order
    const storyMap = new Map(stories.map(s => [s.id, s]));
    
    const trendingStories: Story[] = [];
    for (const id of storyIds) {
      const story = storyMap.get(id);
      if (story && (story.status === 'ONGOING' || story.status === 'COMPLETED')) {
        trendingStories.push(story);
      }
    }

    return trendingStories;
  }
}
