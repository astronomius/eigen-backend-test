import { IStoryRepository } from '../ports/story.repository.interface';
import { IChapterRepository } from '../ports/chapter.repository.interface';
import { IUserRepository } from '../../user/ports/user.repository.interface';
import { ICacheService } from '../../common/ports/cache.interface';
import { IEventPublisher } from '../../common/ports/event-publisher.interface';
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

    // Publish event
    await this.eventPublisher.publishNewChapter({
      storyId,
      storyTitle: story.title,
      chapterId,
      chapterTitle: chapter.title,
      authorName,
      followerIds,
    });

    return savedChapter;
  }
}

