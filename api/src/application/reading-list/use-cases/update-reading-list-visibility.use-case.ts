import { IReadingListRepository } from '../ports/reading-list.repository.interface';
import { ReadingList } from '@domain/reading-list/reading-list.entity';

export interface UpdateReadingListInput {
  userId: string;
  listId: string;
  name?: string;
  description?: string | null;
  isPublic?: boolean;
}

export class UpdateReadingListVisibilityUseCase {
  constructor(private readonly readingListRepository: IReadingListRepository) {}

  async execute(input: UpdateReadingListInput): Promise<ReadingList> {
    const list = await this.readingListRepository.findById(input.listId);
    if (!list) {
      throw new Error('Reading list not found');
    }

    // AC 14.1: Authorization check
    if (list.userId !== input.userId) {
      throw new Error('Only the owner of the reading list can update it');
    }

    list.updateMetadata({
      name: input.name,
      description: input.description,
      isPublic: input.isPublic,
    });

    return await this.readingListRepository.save(list);
  }
}
