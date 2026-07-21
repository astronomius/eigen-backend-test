import { IReadingListRepository } from '../ports/reading-list.repository.interface';

export class DeleteReadingListUseCase {
  constructor(private readonly readingListRepository: IReadingListRepository) {}

  async execute(userId: string, listId: string): Promise<void> {
    const list = await this.readingListRepository.findById(listId);
    if (!list) {
      throw new Error('Reading list not found');
    }

    if (list.userId !== userId) {
      throw new Error('Only the owner of the reading list can delete it');
    }

    await this.readingListRepository.delete(listId);
  }
}
