import { IStoryRepository } from '../ports/story.repository.interface';
import { IChapterRepository } from '../ports/chapter.repository.interface';
import { Story } from '@domain/story/story.entity';
import { Chapter } from '@domain/story/chapter.entity';

export interface StoryDetailResult {
  story: Story;
  chapters: Chapter[];
  averageWordCount: number;
}

export class GetStoryDetailUseCase {
  constructor(
    private readonly storyRepository: IStoryRepository,
    private readonly chapterRepository: IChapterRepository,
  ) {}

  async execute(userId: string | null, storyId: string): Promise<StoryDetailResult> {
    const story = await this.storyRepository.findById(storyId);
    if (!story) {
      throw new Error('Story not found');
    }

    if (story.status === 'DRAFT' && (!userId || !story.isOwnedBy(userId))) {
      throw new Error('Story not found');
    }

    const includeDrafts = userId !== null && story.isOwnedBy(userId);
    const chapters = await this.chapterRepository.findManyByStoryId(storyId, includeDrafts);

    // Calculate average word count of chapters
    const publishedChapters = chapters.filter(c => c.status === 'PUBLISHED');
    const wordCounts = publishedChapters.map(c => c.wordCount);
    const totalWordCount = wordCounts.reduce((sum, count) => sum + count, 0);
    const averageWordCount = publishedChapters.length > 0 ? Math.round(totalWordCount / publishedChapters.length) : 0;

    return {
      story,
      chapters,
      averageWordCount,
    };
  }
}
