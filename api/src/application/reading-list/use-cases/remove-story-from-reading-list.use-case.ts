import { IReadingListRepository } from '../ports/reading-list.repository.interface';

export class RemoveStoryFromReadingListUseCase {
  constructor(private readonly readingListRepository: IReadingListRepository) {}

  async execute(
    userId: string,
    listId: string,
    storyId: string,
  ): Promise<void> {
    const list = await this.readingListRepository.findById(listId);
    if (!list) {
      throw new Error('Reading list not found');
    }

    // AC 12.1: Authorization check
    if (list.userId !== userId) {
      throw new Error('Only the owner of the reading list can remove stories');
    }

    // AC 12.3: Idempotency check
    const contains = await this.readingListRepository.containsStory(
      listId,
      storyId,
    );
    if (!contains) {
      return;
    }

    await this.readingListRepository.removeStoryFromList(listId, storyId);
  }
}
