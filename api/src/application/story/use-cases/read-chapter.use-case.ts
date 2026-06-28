import { IStoryRepository } from '../ports/story.repository.interface';
import { IChapterRepository } from '../ports/chapter.repository.interface';
import { Chapter } from '@domain/story/chapter.entity';

export class ReadChapterUseCase {
  constructor(
    private readonly storyRepository: IStoryRepository,
    private readonly chapterRepository: IChapterRepository,
  ) {}

  async execute(userId: string | null, storyId: string, chapterId: string): Promise<Chapter> {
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
    }

    return chapter;
  }
}
