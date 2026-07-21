import { IReadingListRepository } from '../ports/reading-list.repository.interface';
import { ReadingList } from '@domain/reading-list/reading-list.entity';
import { randomUUID } from 'crypto';

export interface CreateReadingListInput {
  userId: string;
  name: string;
  description?: string | null;
  isPublic?: boolean;
}

export class CreateReadingListUseCase {
  constructor(private readonly readingListRepository: IReadingListRepository) {}

  async execute(input: CreateReadingListInput): Promise<ReadingList> {
    const list = new ReadingList(
      randomUUID(),
      input.userId,
      input.name,
      input.description || null,
      input.isPublic !== undefined ? input.isPublic : true,
      new Date(),
      new Date(),
      [],
    );

    return await this.readingListRepository.save(list);
  }
}
