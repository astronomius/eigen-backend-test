import { IStoryRepository } from '../ports/story.repository.interface';
import { IChapterRepository } from '../ports/chapter.repository.interface';
import { IVoteRepository } from '../../vote/ports/vote.repository.interface';
import { IReadingListRepository } from '../../reading-list/ports/reading-list.repository.interface';
import { ICacheService } from '../../common/ports/cache.interface';
import { Story } from '@domain/story/story.entity';
import { Chapter } from '@domain/story/chapter.entity';

export interface StoryDetailResult {
  story: Story;
  chapters: Chapter[];
  averageWordCount: number;
  voteCount: number;
  hasVoted: boolean;
  readingListCount?: number;
}

export class GetStoryDetailUseCase {
  constructor(
    private readonly storyRepository: IStoryRepository,
    private readonly chapterRepository: IChapterRepository,
    private readonly voteRepository: IVoteRepository,
    private readonly readingListRepository: IReadingListRepository,
    private readonly cacheService: ICacheService,
  ) {}

  async execute(
    userId: string | null,
    storyId: string,
  ): Promise<StoryDetailResult> {
    const cacheKey = `story:detail:${storyId}`;
    let cachedData = await this.cacheService.get<{ story: any; chapters: any[] }>(cacheKey);

    let story: Story;
    let chapters: Chapter[];

    if (cachedData) {
      story = new Story(
        cachedData.story.id,
        cachedData.story.title,
        cachedData.story.description,
        cachedData.story.coverUrl,
        cachedData.story.authorId,
        cachedData.story.status,
        cachedData.story.language,
        cachedData.story.isMature,
        cachedData.story.viewCount,
        cachedData.story.voteCount,
        new Date(cachedData.story.createdAt),
        new Date(cachedData.story.updatedAt),
        cachedData.story.genres,
      );

      chapters = cachedData.chapters.map(
        (c) =>
          new Chapter(
            c.id,
            c.storyId,
            c.title,
            c.content,
            c.orderIndex,
            c.viewCount,
            c.status,
            c.publishedAt ? new Date(c.publishedAt) : null,
            new Date(c.createdAt),
            new Date(c.updatedAt),
          ),
      );
    } else {
      const dbStory = await this.storyRepository.findById(storyId);
      if (!dbStory) {
        throw new Error('Story not found');
      }
      story = dbStory;

      chapters = await this.chapterRepository.findManyByStoryId(storyId, true);

      await this.cacheService.set(cacheKey, { story, chapters }, 300);
    }

    const isAuthor = userId !== null && story.isOwnedBy(userId);

    if (story.status === 'DRAFT' && !isAuthor) {
      throw new Error('Story not found');
    }

    const filteredChapters = isAuthor
      ? chapters
      : chapters.filter((c) => c.status === 'PUBLISHED');

    const publishedChapters = filteredChapters.filter((c) => c.status === 'PUBLISHED');
    const wordCounts = publishedChapters.map((c) => c.wordCount);
    const totalWordCount = wordCounts.reduce((sum, count) => sum + count, 0);
    const averageWordCount =
      publishedChapters.length > 0
        ? Math.round(totalWordCount / publishedChapters.length)
        : 0;

    let hasVoted = false;
    if (userId) {
      hasVoted = await this.voteRepository.exists(storyId, userId);
    }

    let readingListCount = 0;
    if (isAuthor) {
      readingListCount =
        await this.readingListRepository.countByStoryId(storyId);
    }

    return {
      story,
      chapters: filteredChapters,
      averageWordCount,
      voteCount: story.voteCount,
      hasVoted,
      readingListCount: isAuthor ? readingListCount : undefined,
    };
  }
}

