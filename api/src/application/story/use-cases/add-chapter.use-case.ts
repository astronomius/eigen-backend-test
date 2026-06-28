import { IStoryRepository } from '../ports/story.repository.interface';
import { IChapterRepository } from '../ports/chapter.repository.interface';
import { Chapter } from '@domain/story/chapter.entity';
import { randomUUID } from 'crypto';

export interface AddChapterInput {
  title: string;
  content: string;
}

export class AddChapterUseCase {
  constructor(
    private readonly storyRepository: IStoryRepository,
    private readonly chapterRepository: IChapterRepository,
  ) {}

  async execute(userId: string, storyId: string, input: AddChapterInput): Promise<Chapter> {
    const story = await this.storyRepository.findById(storyId);
    if (!story) {
      throw new Error('Story not found');
    }

    if (!story.isOwnedBy(userId)) {
      throw new Error('You do not own this story');
    }

    const nextOrderIndex = await this.chapterRepository.getNextOrderIndex(storyId);
    const chapterId = randomUUID();
    const chapter = new Chapter(
      chapterId,
      storyId,
      input.title,
      input.content,
      nextOrderIndex,
      0, // viewCount
      'DRAFT',
      null,
      new Date(),
      new Date(),
    );

    return this.chapterRepository.save(chapter);
  }
}
