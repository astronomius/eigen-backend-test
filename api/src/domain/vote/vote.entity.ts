export class Vote {
  constructor(
    public readonly id: string,
    public readonly storyId: string,
    public readonly userId: string,
    public readonly createdAt: Date = new Date(),
  ) {
    if (!id || id.trim() === '') {
      throw new Error('Vote ID must not be empty');
    }
    if (!storyId || storyId.trim() === '') {
      throw new Error('Story ID must not be empty');
    }
    if (!userId || userId.trim() === '') {
      throw new Error('User ID must not be empty');
    }
  }
}
