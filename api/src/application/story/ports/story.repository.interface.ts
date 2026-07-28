import { Story } from '@domain/story/story.entity';
import { Genre } from '@domain/story/genre.entity';

export interface IStoryRepository {
  save(story: Story): Promise<Story>;
  findById(id: string): Promise<Story | null>;
  findManyByIds(ids: string[]): Promise<Story[]>;
  delete(id: string): Promise<void>;
  findAll(filters: {
    limit: number;
    page: number;
    genreSlug?: string;
    status?: string;
    language?: string;
  }): Promise<{ stories: Story[]; total: number }>;
  findGenresBySlugs(slugs: string[]): Promise<Genre[]>;
  getAllGenres(): Promise<Genre[]>;
}
