import { IStoryRepository } from '../ports/story.repository.interface';
import { IEventPublisher } from '@domain/core/events/event-publisher.interface';
import { ICacheService } from '../../common/ports/cache.interface';
import { randomUUID } from 'crypto';

export class DeleteStoryUseCase {
  constructor(
    private readonly storyRepository: IStoryRepository,
    private readonly eventPublisher: IEventPublisher,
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
    await this.eventPublisher.publish('search-indexing', 'search.story.deleted', {
      eventType: 'search.story.deleted',
      timestamp: new Date().toISOString(),
      payload: {
        id: storyId,
      },
      metadata: {
        correlationId: randomUUID(),
        producerId: 'DeleteStoryUseCase',
      }
    });

    // Evict story detail cache
    await this.cacheService.del(`story:detail:${storyId}`);

    await this.storyRepository.delete(storyId);
  }
}

