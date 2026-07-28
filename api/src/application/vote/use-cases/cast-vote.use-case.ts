import { IVoteRepository } from '../ports/vote.repository.interface';
import { IStoryRepository } from '@application/story/ports/story.repository.interface';
import { IUserRepository } from '@application/user/ports/user.repository.interface';
import { ICacheService } from '@application/common/ports/cache.interface';
import { IEventPublisher } from '@domain/core/events/event-publisher.interface';
import { Vote } from '@domain/vote/vote.entity';
import { randomUUID } from 'crypto';

export class CastVoteUseCase {
  constructor(
    private readonly voteRepository: IVoteRepository,
    private readonly storyRepository: IStoryRepository,
    private readonly userRepository: IUserRepository,
    private readonly cacheService: ICacheService,
    private readonly eventPublisher: IEventPublisher,
  ) {}

  async execute(userId: string, storyId: string): Promise<void> {
    const story = await this.storyRepository.findById(storyId);
    if (!story) {
      throw new Error('Story not found');
    }

    // AC 7.4: Only vote on published stories (ONGOING, COMPLETED)
    if (story.status === 'DRAFT') {
      throw new Error('Cannot vote on draft stories');
    }

    // AC 7.2: Idempotency (already voted returns success without double voting)
    const exists = await this.voteRepository.exists(storyId, userId);
    if (exists) {
      return;
    }

    const vote = new Vote(randomUUID(), storyId, userId, new Date());
    await this.voteRepository.save(vote);

    // Evict cache
    await this.cacheService.del(`story:detail:${storyId}`);

    // Reload story to get updated vote count
    const updatedStory = await this.storyRepository.findById(storyId);
    if (updatedStory) {
      // Sync to search index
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
        metadata: { correlationId: randomUUID(), producerId: 'CastVoteUseCase' }
      });

      // Fetch voter name
      const voter = await this.userRepository.findById(userId);
      const voterName = voter ? (voter.displayName || voter.username) : 'Someone';

      // Emit new-vote event
      await this.eventPublisher.publish('notifications', 'notification.story.voted', {
        eventType: 'notification.story.voted',
        timestamp: new Date().toISOString(),
        payload: {
          authorId: story.authorId,
          storyId,
          storyTitle: story.title,
          voterName,
          newVoteCount: updatedStory.voteCount,
        },
        metadata: { correlationId: randomUUID(), producerId: 'CastVoteUseCase' }
      });

      await this.eventPublisher.publish('analytics', 'analytics.event.voted', {
        eventType: 'analytics.event.voted',
        timestamp: new Date().toISOString(),
        payload: { storyId },
        metadata: { correlationId: randomUUID(), producerId: 'CastVoteUseCase' }
      });
    }
  }
}

