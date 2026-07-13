import { Injectable } from '@nestjs/common';
import { eq, and, sql } from 'drizzle-orm';
import { DbService } from '../drizzle.service';
import { IVoteRepository } from '@application/vote/ports/vote.repository.interface';
import { Vote } from '@domain/vote/vote.entity';
import { VoteMapper } from '../mappers/vote.mapper';
import { votes, stories } from '../schema';

@Injectable()
export class DrizzleVoteRepository implements IVoteRepository {
  constructor(private readonly db: DbService) {}

  async save(vote: Vote): Promise<Vote> {
    const persistenceVote = VoteMapper.toPersistence(vote);

    // AC 7.3: Runs both operations inside an ACID transaction
    await this.db.db.transaction(async (tx) => {
      const existing = await tx
        .select()
        .from(votes)
        .where(
          and(eq(votes.storyId, vote.storyId), eq(votes.userId, vote.userId)),
        )
        .limit(1);

      if (existing.length === 0) {
        await tx.insert(votes).values(persistenceVote);

        // Increment story's voteCount by 1
        await tx
          .update(stories)
          .set({
            voteCount: sql`vote_count + 1`,
            updatedAt: new Date(),
          })
          .where(eq(stories.id, vote.storyId));
      }
    });

    return vote;
  }

  async delete(storyId: string, userId: string): Promise<boolean> {
    let deleted = false;

    // AC 7.3: Runs inside transaction, ensures vote_count never falls below 0
    await this.db.db.transaction(async (tx) => {
      const existing = await tx
        .select()
        .from(votes)
        .where(and(eq(votes.storyId, storyId), eq(votes.userId, userId)))
        .limit(1);

      if (existing.length > 0) {
        await tx
          .delete(votes)
          .where(and(eq(votes.storyId, storyId), eq(votes.userId, userId)));
        deleted = true;

        await tx
          .update(stories)
          .set({
            voteCount: sql`GREATEST(vote_count - 1, 0)`,
            updatedAt: new Date(),
          })
          .where(eq(stories.id, storyId));
      }
    });

    return deleted;
  }

  async findByStoryAndUser(
    storyId: string,
    userId: string,
  ): Promise<Vote | null> {
    const rows = await this.db.db
      .select()
      .from(votes)
      .where(and(eq(votes.storyId, storyId), eq(votes.userId, userId)))
      .limit(1);
    if (rows.length === 0) return null;
    return VoteMapper.toDomain(rows[0]);
  }

  async exists(storyId: string, userId: string): Promise<boolean> {
    const rows = await this.db.db
      .select({ id: votes.id })
      .from(votes)
      .where(and(eq(votes.storyId, storyId), eq(votes.userId, userId)))
      .limit(1);
    return rows.length > 0;
  }
}
