import { ReadingProgress } from '@domain/reading-progress/reading-progress.entity';

export interface ReadingProgressWithMetadata extends ReadingProgress {
  storyTitle: string;
  storyCoverUrl: string | null;
  lastChapterTitle: string;
  lastChapterOrderIndex: number;
}

export interface IReadingProgressRepository {
  upsert(
    userId: string,
    storyId: string,
    chapterId: string,
  ): Promise<ReadingProgress>;
  findByUserAndStory(
    userId: string,
    storyId: string,
  ): Promise<ReadingProgress | null>;
  getUserProgressList(userId: string): Promise<ReadingProgressWithMetadata[]>;
}
