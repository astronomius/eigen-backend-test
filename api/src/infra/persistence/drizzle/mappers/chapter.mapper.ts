import { Chapter, ChapterStatus } from '@domain/story/chapter.entity';

export class ChapterMapper {
  static toDomain(raw: any): Chapter | null {
    if (!raw) return null;
    return new Chapter(
      raw.id,
      raw.storyId,
      raw.title,
      raw.content,
      raw.orderIndex,
      raw.viewCount,
      raw.status as ChapterStatus,
      raw.publishedAt || null,
      raw.createdAt,
      raw.updatedAt,
    );
  }

  static toPersistence(domain: Chapter) {
    return {
      id: domain.id,
      storyId: domain.storyId,
      title: domain.title,
      content: domain.content,
      orderIndex: domain.orderIndex,
      wordCount: domain.wordCount,
      viewCount: domain.viewCount,
      status: domain.status,
      publishedAt: domain.publishedAt,
      createdAt: domain.createdAt,
      updatedAt: domain.updatedAt,
    };
  }
}
