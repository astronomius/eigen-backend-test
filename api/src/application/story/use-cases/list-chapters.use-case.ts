import { IStoryRepository } from '../ports/story.repository.interface';
import { IChapterRepository } from '../ports/chapter.repository.interface';
import { Chapter } from '@domain/story/chapter.entity';

export class ListChaptersUseCase {
  constructor(
    private readonly storyRepository: IStoryRepository,
    private readonly chapterRepository: IChapterRepository,
  ) {}

  async execute(userId: string | null, storyId: string): Promise<Chapter[]> {
    const story = await this.storyRepository.findById(storyId);
    if (!story) {
      throw new Error('Story not found');
    }

    const isAuthor = userId !== null && story.isOwnedBy(userId);

    if (story.status === 'DRAFT' && !isAuthor) {
      throw new Error('Story not found');
    }

    const chapters = await this.chapterRepository.findManyByStoryId(storyId, true);

    return isAuthor ? chapters : chapters.filter((c) => c.status === 'PUBLISHED');
  }
}
