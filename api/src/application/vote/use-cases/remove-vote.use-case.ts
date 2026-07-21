import { IVoteRepository } from '../ports/vote.repository.interface';
import { IStoryRepository } from '@application/story/ports/story.repository.interface';
import { ISearchService } from '@application/story/ports/story-search.interface';
import { ICacheService } from '@application/common/ports/cache.interface';

export class RemoveVoteUseCase {
  constructor(
    private readonly voteRepository: IVoteRepository,
    private readonly storyRepository: IStoryRepository,
    private readonly searchService: ISearchService,
    private readonly cacheService: ICacheService,
  ) {}

  async execute(userId: string, storyId: string): Promise<void> {
    const story = await this.storyRepository.findById(storyId);
    if (!story) {
      throw new Error('Story not found');
    }

    // AC 7.2: Idempotent unvote
    const exists = await this.voteRepository.exists(storyId, userId);
    if (!exists) {
      return;
    }

    await this.voteRepository.delete(storyId, userId);

    // Evict cache
    await this.cacheService.del(`story:detail:${storyId}`);

    // Reload story and update search index
    const updatedStory = await this.storyRepository.findById(storyId);
    if (updatedStory) {
      await this.searchService.updateStory(updatedStory);
    }
  }
}

