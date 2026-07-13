import { Story } from '@domain/story/story.entity';

export interface ISearchFilters {
  genre?: string | string[];
  status?: 'DRAFT' | 'ONGOING' | 'COMPLETED';
  currentUserId?: string | null;
}


export interface ISearchService {
  indexStory(story: Story): Promise<void>;
  updateStory(story: Story): Promise<void>;
  deleteStory(storyId: string): Promise<void>;
  searchStories(
    query: string,
    filters?: ISearchFilters,
    limit?: number,
    offset?: number,
  ): Promise<{ hits: any[]; total: number }>;
}
