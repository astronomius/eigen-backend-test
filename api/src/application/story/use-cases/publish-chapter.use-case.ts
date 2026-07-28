import { IStoryRepository } from '../ports/story.repository.interface';
import { IChapterRepository } from '../ports/chapter.repository.interface';
import { IUserRepository } from '../../user/ports/user.repository.interface';
import { ICacheService } from '../../common/ports/cache.interface';
import { IEventPublisher } from '@domain/core/events/event-publisher.interface';
import { randomUUID } from 'crypto';
import { Chapter } from '@domain/story/chapter.entity';

export class PublishChapterUseCase {
  constructor(
    private readonly storyRepository: IStoryRepository,
    private readonly chapterRepository: IChapterRepository,
    private readonly userRepository: IUserRepository,
    private readonly cacheService: ICacheService,
    private readonly eventPublisher: IEventPublisher,
  ) {}

  async execute(
    userId: string,
    storyId: string,
    chapterId: string,
  ): Promise<Chapter> {
    const story = await this.storyRepository.findById(storyId);
    if (!story) {
      throw new Error('Story not found');
    }

    if (!story.isOwnedBy(userId)) {
      throw new Error('You do not own this story');
    }

    const chapter = await this.chapterRepository.findById(storyId, chapterId);
    if (!chapter) {
      throw new Error('Chapter not found');
    }

    chapter.publish();

    const savedChapter = await this.chapterRepository.save(chapter);

    // Evict story detail cache
    await this.cacheService.del(`story:detail:${storyId}`);

    // Get author details
    const author = await this.userRepository.findById(story.authorId);
    const authorName = author ? (author.displayName || author.username) : 'Unknown';

    // Fetch followers
    const followerIds = await this.userRepository.getFollowerIds(story.authorId);

    await this.eventPublisher.publish('notifications', 'notification.chapter.published', {
      eventType: 'notification.chapter.published',
      timestamp: new Date().toISOString(),
      payload: {
        storyId,
        storyTitle: story.title,
        chapterId,
        chapterTitle: chapter.title,
        authorName,
        followerIds,
      },
      metadata: {
        correlationId: randomUUID(),
        producerId: 'PublishChapterUseCase',
      }
    });

    return savedChapter;
  }
}

