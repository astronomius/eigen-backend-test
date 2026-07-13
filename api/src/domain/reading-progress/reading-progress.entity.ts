export class ReadingProgress {
  constructor(
    public readonly id: string,
    public readonly userId: string,
    public readonly storyId: string,
    public lastChapterId: string,
    public lastReadAt: Date = new Date(),
  ) {
    if (!id || id.trim() === '') {
      throw new Error('Reading progress ID must not be empty');
    }
    if (!userId || userId.trim() === '') {
      throw new Error('User ID must not be empty');
    }
    if (!storyId || storyId.trim() === '') {
      throw new Error('Story ID must not be empty');
    }
    if (!lastChapterId || lastChapterId.trim() === '') {
      throw new Error('Last chapter ID must not be empty');
    }
  }

  public updateProgress(chapterId: string): void {
    if (!chapterId || chapterId.trim() === '') {
      throw new Error('Last chapter ID must not be empty');
    }
    this.lastChapterId = chapterId;
    this.lastReadAt = new Date();
  }
}
