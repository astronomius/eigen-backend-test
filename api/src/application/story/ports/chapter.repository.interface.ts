import { Chapter } from '@domain/story/chapter.entity';

export interface IChapterRepository {
  save(chapter: Chapter): Promise<Chapter>;
  findById(storyId: string, chapterId: string): Promise<Chapter | null>;
  findManyByStoryId(
    storyId: string,
    includeDrafts: boolean,
  ): Promise<Chapter[]>;
  getNextOrderIndex(storyId: string): Promise<number>;
  delete(id: string): Promise<void>;
}
