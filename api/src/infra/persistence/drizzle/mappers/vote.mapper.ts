import { Vote } from '@domain/vote/vote.entity';

interface RawVote {
  id: string;
  storyId: string;
  userId: string;
  createdAt: Date;
}

export class VoteMapper {
  static toDomain(raw: unknown): Vote | null {
    if (!raw) return null;
    const r = raw as RawVote;
    return new Vote(
      r.id,
      r.storyId,
      r.userId,
      r.createdAt,
    );
  }

  static toPersistence(domain: Vote) {
    return {
      id: domain.id,
      storyId: domain.storyId,
      userId: domain.userId,
      createdAt: domain.createdAt,
    };
  }
}
