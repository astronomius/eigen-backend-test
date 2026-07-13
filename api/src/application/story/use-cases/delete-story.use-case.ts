import { IStoryRepository } from '../ports/story.repository.interface';
import { ISearchService } from '../ports/story-search.interface';
import { ICacheService } from '../../common/ports/cache.interface';

export class DeleteStoryUseCase {
  constructor(
    private readonly storyRepository: IStoryRepository,
    private readonly searchService: ISearchService,
    private readonly cacheService: ICacheService,
  ) {}

  async execute(
    userId: string,
    userRole: string,
    storyId: string,
  ): Promise<void> {
    const story = await this.storyRepository.findById(storyId);
    if (!story) {
      throw new Error('Story not found');
    }

    const isAdmin = userRole === 'ADMIN';
    if (!story.isOwnedBy(userId) && !isAdmin) {
      throw new Error('Only the owner or an admin can delete this story');
    }

    // Sync to search index (delete from search)
    await this.searchService.deleteStory(storyId);

    // Evict story detail cache
    await this.cacheService.del(`story:detail:${storyId}`);

    await this.storyRepository.delete(storyId);
  }
}

