export type ChapterStatus = 'DRAFT' | 'PUBLISHED';

export class Chapter {
  public wordCount: number;

  constructor(
    public readonly id: string,
    public readonly storyId: string,
    public title: string,
    public content: string,
    public orderIndex: number,
    public viewCount: number,
    public status: ChapterStatus,
    public publishedAt: Date | null,
    public readonly createdAt: Date,
    public updatedAt: Date,
  ) {
    if (!title || title.trim() === '') {
      throw new Error('Chapter title must not be empty');
    }
    this.wordCount = this.calculateWordCount(content);
  }

  public updateContent(title: string, content: string): void {
    if (!title || title.trim() === '') {
      throw new Error('Chapter title must not be empty');
    }
    this.title = title;
    this.content = content;
    this.wordCount = this.calculateWordCount(content);
    this.updatedAt = new Date();
  }

  public publish(): void {
    this.status = 'PUBLISHED';
    this.publishedAt = new Date();
    this.updatedAt = new Date();
  }

  public incrementViews(): void {
    this.viewCount++;
    this.updatedAt = new Date();
  }

  private calculateWordCount(text: string): number {
    if (!text || text.trim() === '') return 0;
    // Strip HTML tags, collapse multiple whitespace characters, split on spaces
    const cleanText = text
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (cleanText === '') return 0;
    return cleanText.split(' ').length;
  }
}
