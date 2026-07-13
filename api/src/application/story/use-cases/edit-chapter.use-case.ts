import { IStoryRepository } from '../ports/story.repository.interface';
import { IChapterRepository } from '../ports/chapter.repository.interface';
import { Chapter } from '@domain/story/chapter.entity';
import { ICacheService } from '../../common/ports/cache.interface';

export interface EditChapterInput {
  title: string;
  content: string;
}

export class EditChapterUseCase {
  constructor(
    private readonly storyRepository: IStoryRepository,
    private readonly chapterRepository: IChapterRepository,
    private readonly cacheService: ICacheService,
  ) {}

  async execute(
    userId: string,
    storyId: string,
    chapterId: string,
    input: EditChapterInput,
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

    chapter.updateContent(input.title, input.content);

    const savedChapter = await this.chapterRepository.save(chapter);

    // Evict story detail cache
    await this.cacheService.del(`story:detail:${storyId}`);

    return savedChapter;
  }
}

