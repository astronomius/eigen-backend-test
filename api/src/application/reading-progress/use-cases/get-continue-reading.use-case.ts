import {
  IReadingProgressRepository,
  ReadingProgressWithMetadata,
} from '../ports/reading-progress.repository.interface';

export class GetContinueReadingUseCase {
  constructor(
    private readonly readingProgressRepository: IReadingProgressRepository,
  ) {}

  async execute(userId: string): Promise<ReadingProgressWithMetadata[]> {
    return await this.readingProgressRepository.getUserProgressList(userId);
  }
}
