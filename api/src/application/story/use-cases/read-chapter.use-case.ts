import { IStoryRepository } from '../ports/story.repository.interface';
import { IChapterRepository } from '../ports/chapter.repository.interface';
import { IReadingProgressRepository } from '../../reading-progress/ports/reading-progress.repository.interface';
import { IEventPublisher } from '@domain/core/events/event-publisher.interface';
import { Chapter } from '@domain/story/chapter.entity';
import { randomUUID } from 'crypto';

export class ReadChapterUseCase {
  constructor(
    private readonly storyRepository: IStoryRepository,
    private readonly chapterRepository: IChapterRepository,
    private readonly readingProgressRepository: IReadingProgressRepository,
    private readonly eventPublisher: IEventPublisher,
  ) {}

  async execute(
    userId: string | null,
    storyId: string,
    chapterId: string,
  ): Promise<Chapter> {
    const story = await this.storyRepository.findById(storyId);
    if (!story) {
      throw new Error('Story not found');
    }

    if (story.status === 'DRAFT' && (!userId || !story.isOwnedBy(userId))) {
      throw new Error('Story not found');
    }

    const chapter = await this.chapterRepository.findById(storyId, chapterId);
    if (!chapter) {
      throw new Error('Chapter not found');
    }

    if (chapter.status === 'DRAFT') {
      if (!userId || !story.isOwnedBy(userId)) {
        throw new Error('You do not have access to this draft chapter');
      }
    } else {
      // Increment view count on both chapter and story
      chapter.incrementViews();
      story.incrementViews();

      await this.chapterRepository.save(chapter);
      await this.storyRepository.save(story);

      await this.eventPublisher.publish('analytics', 'analytics.event.viewed', {
        eventType: 'analytics.event.viewed',
        timestamp: new Date().toISOString(),
        payload: { storyId },
        metadata: {
          correlationId: randomUUID(),
          producerId: 'ReadChapterUseCase',
        }
      });

      // AC 16.1 & 16.3: Asynchronous non-blocking reading progress update
      if (userId) {
        this.readingProgressRepository
          .upsert(userId, storyId, chapterId)
          .catch((err) => {
            // Log errors to prevent silent database exceptions from breaking the main reader request flow
            console.error(`Failed to track reading progress: ${err.message}`);
          });
      }
    }

    return chapter;
  }
}
