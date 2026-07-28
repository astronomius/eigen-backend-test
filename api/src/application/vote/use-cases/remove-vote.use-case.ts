import { IVoteRepository } from '../ports/vote.repository.interface';
import { IStoryRepository } from '@application/story/ports/story.repository.interface';
import { ICacheService } from '@application/common/ports/cache.interface';
import { IEventPublisher } from '@domain/core/events/event-publisher.interface';
import { randomUUID } from 'crypto';

export class RemoveVoteUseCase {
  constructor(
    private readonly voteRepository: IVoteRepository,
    private readonly storyRepository: IStoryRepository,
    private readonly cacheService: ICacheService,
    private readonly eventPublisher: IEventPublisher,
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
      await this.eventPublisher.publish('search-indexing', 'search.story.updated', {
        eventType: 'search.story.updated',
        timestamp: new Date().toISOString(),
        payload: {
          id: updatedStory.id,
          title: updatedStory.title,
          description: updatedStory.description,
          authorName: '', // Usually omitted or fetched separately
          genres: updatedStory.genres,
          isMature: updatedStory.isMature,
          status: updatedStory.status,
        },
        metadata: { correlationId: randomUUID(), producerId: 'RemoveVoteUseCase' }
      });

      await this.eventPublisher.publish('analytics', 'analytics.event.unvoted', {
        eventType: 'analytics.event.unvoted',
        timestamp: new Date().toISOString(),
        payload: { storyId },
        metadata: { correlationId: randomUUID(), producerId: 'RemoveVoteUseCase' }
      });
    }
  }
}

