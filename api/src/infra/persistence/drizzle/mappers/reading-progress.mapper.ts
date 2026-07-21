import { ReadingProgress } from '@domain/reading-progress/reading-progress.entity';

interface RawReadingProgress {
  id: string;
  userId: string;
  storyId: string;
  lastChapterId: string;
  lastReadAt: Date;
}

export class ReadingProgressMapper {
  static toDomain(raw: unknown): ReadingProgress | null {
    if (!raw) return null;
    const r = raw as RawReadingProgress;
    return new ReadingProgress(
      r.id,
      r.userId,
      r.storyId,
      r.lastChapterId,
      r.lastReadAt,
    );
  }

  static toPersistence(domain: ReadingProgress) {
    return {
      id: domain.id,
      userId: domain.userId,
      storyId: domain.storyId,
      lastChapterId: domain.lastChapterId,
      lastReadAt: domain.lastReadAt,
    };
  }
}
