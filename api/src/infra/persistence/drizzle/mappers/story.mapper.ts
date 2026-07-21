import { Story, StoryStatus } from '@domain/story/story.entity';

export class StoryMapper {
  static toDomain(raw: any, genresSlugs: string[] = []): Story | null {
    if (!raw) return null;
    return new Story(
      raw.id,
      raw.title,
      raw.description,
      raw.coverUrl || null,
      raw.authorId,
      raw.status as StoryStatus,
      raw.language,
      raw.isMature,
      raw.viewCount,
      raw.voteCount,
      raw.createdAt,
      raw.updatedAt,
      genresSlugs,
    );
  }

  static toPersistence(domain: Story) {
    return {
      id: domain.id,
      title: domain.title,
      description: domain.description,
      coverUrl: domain.coverUrl,
      authorId: domain.authorId,
      status: domain.status,
      language: domain.language,
      isMature: domain.isMature,
      viewCount: domain.viewCount,
      voteCount: domain.voteCount,
      createdAt: domain.createdAt,
      updatedAt: domain.updatedAt,
    };
  }
}
