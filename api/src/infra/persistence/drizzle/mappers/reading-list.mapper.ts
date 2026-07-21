import { ReadingList } from '@domain/reading-list/reading-list.entity';

interface RawReadingList {
  id: string;
  userId: string;
  name: string;
  description: string | null;
  isPublic: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class ReadingListMapper {
  static toDomain(raw: unknown, storyIds: string[] = []): ReadingList | null {
    if (!raw) return null;
    const r = raw as RawReadingList;
    return new ReadingList(
      r.id,
      r.userId,
      r.name,
      r.description || null,
      r.isPublic,
      r.createdAt,
      r.updatedAt,
      storyIds,
    );
  }

  static toPersistence(domain: ReadingList) {
    return {
      id: domain.id,
      userId: domain.userId,
      name: domain.name,
      description: domain.description,
      isPublic: domain.isPublic,
      createdAt: domain.createdAt,
      updatedAt: domain.updatedAt,
    };
  }
}
