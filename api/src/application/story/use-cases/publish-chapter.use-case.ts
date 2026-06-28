import { IStoryRepository } from '../ports/story.repository.interface';
import { IChapterRepository } from '../ports/chapter.repository.interface';
import { Chapter } from '@domain/story/chapter.entity';

export class PublishChapterUseCase {
  constructor(
    private readonly storyRepository: IStoryRepository,
    private readonly chapterRepository: IChapterRepository,
  ) {}

  async execute(userId: string, storyId: string, chapterId: string): Promise<Chapter> {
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

    return this.chapterRepository.save(chapter);
  }
}
