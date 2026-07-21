export type StoryStatus = 'DRAFT' | 'ONGOING' | 'COMPLETED';

export class Story {
  constructor(
    public readonly id: string,
    public title: string,
    public description: string,
    public coverUrl: string | null,
    public readonly authorId: string,
    public status: StoryStatus,
    public language: string,
    public isMature: boolean,
    public viewCount: number,
    public voteCount: number,
    public readonly createdAt: Date,
    public updatedAt: Date,
    public genres: string[] = [], // List of genre slugs or names - we use slugs as per blueprint
  ) {
    if (!title || title.trim() === '') {
      throw new Error('Story title must not be empty');
    }
  }

  public updateMetadata(data: {
    title?: string;
    description?: string;
    coverUrl?: string | null;
    language?: string;
    isMature?: boolean;
    genres?: string[];
  }): void {
    if (data.title !== undefined) {
      if (!data.title || data.title.trim() === '')
        throw new Error('Story title must not be empty');
      this.title = data.title;
    }
    if (data.description !== undefined) {
      if (!data.description || data.description.trim() === '')
        throw new Error('Story description must not be empty');
      this.description = data.description;
    }
    if (data.coverUrl !== undefined) this.coverUrl = data.coverUrl;
    if (data.language !== undefined) this.language = data.language;
    if (data.isMature !== undefined) this.isMature = data.isMature;
    if (data.genres !== undefined) this.genres = data.genres;
    this.updatedAt = new Date();
  }

  public transitionStatus(newStatus: StoryStatus): void {
    this.status = newStatus;
    this.updatedAt = new Date();
  }

  public incrementViews(): void {
    this.viewCount++;
    this.updatedAt = new Date();
  }

  public isOwnedBy(userId: string): boolean {
    return this.authorId === userId;
  }
}
