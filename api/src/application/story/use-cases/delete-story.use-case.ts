import { IStoryRepository } from '../ports/story.repository.interface';

export class DeleteStoryUseCase {
  constructor(
    private readonly storyRepository: IStoryRepository,
  ) {}

  async execute(userId: string, userRole: string, storyId: string): Promise<void> {
    const story = await this.storyRepository.findById(storyId);
    if (!story) {
      throw new Error('Story not found');
    }

    const isAdmin = userRole === 'ADMIN';
    if (!story.isOwnedBy(userId) && !isAdmin) {
      throw new Error('Only the owner or an admin can delete this story');
    }

    await this.storyRepository.delete(storyId);
  }
}
