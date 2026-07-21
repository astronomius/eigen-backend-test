export class Comment {
  constructor(
    public readonly id: string,
    public readonly chapterId: string,
    public readonly userId: string,
    public content: string,
    public readonly parentId: string | null,
    public readonly createdAt: Date,
    public updatedAt: Date,
  ) {
    this.content = this.sanitizeContent(content);
    if (
      !this.content ||
      this.content.length < 1 ||
      this.content.length > 2000
    ) {
      throw new Error('Comment content must be between 1 and 2000 characters');
    }
  }

  public updateContent(content: string): void {
    const sanitized = this.sanitizeContent(content);
    if (!sanitized || sanitized.length < 1 || sanitized.length > 2000) {
      throw new Error('Comment content must be between 1 and 2000 characters');
    }
    this.content = sanitized;
    this.updatedAt = new Date();
  }

  private sanitizeContent(text: string): string {
    if (!text) return '';
    return text.replace(/<[^>]*>/g, '').trim();
  }
}
