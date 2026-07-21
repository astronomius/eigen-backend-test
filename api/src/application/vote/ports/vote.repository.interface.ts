import { Vote } from '@domain/vote/vote.entity';

export interface IVoteRepository {
  save(vote: Vote): Promise<Vote>;
  delete(storyId: string, userId: string): Promise<boolean>;
  findByStoryAndUser(storyId: string, userId: string): Promise<Vote | null>;
  exists(storyId: string, userId: string): Promise<boolean>;
}
