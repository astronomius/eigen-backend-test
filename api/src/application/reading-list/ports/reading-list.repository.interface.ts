import { ReadingList } from '@domain/reading-list/reading-list.entity';

export interface IReadingListRepository {
  save(list: ReadingList): Promise<ReadingList>;
  findById(id: string): Promise<ReadingList | null>;
  delete(id: string): Promise<void>;
  findByUserId(userId: string, currentUserId?: string): Promise<ReadingList[]>;
  addStoryToList(listId: string, storyId: string): Promise<boolean>;
  removeStoryFromList(listId: string, storyId: string): Promise<boolean>;
  containsStory(listId: string, storyId: string): Promise<boolean>;
  countByStoryId(storyId: string): Promise<number>;
}
