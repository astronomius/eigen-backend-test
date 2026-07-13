import { IReadingListRepository } from '../ports/reading-list.repository.interface';
import { ReadingList } from '@domain/reading-list/reading-list.entity';

export class GetUserReadingListsUseCase {
  constructor(private readonly readingListRepository: IReadingListRepository) {}

  async execute(
    targetUserId: string,
    currentUserId?: string,
  ): Promise<ReadingList[]> {
    return await this.readingListRepository.findByUserId(
      targetUserId,
      currentUserId,
    );
  }
}
