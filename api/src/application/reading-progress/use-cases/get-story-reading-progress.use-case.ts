import { IReadingProgressRepository } from '../ports/reading-progress.repository.interface';
import { ReadingProgress } from '@domain/reading-progress/reading-progress.entity';

export class GetStoryReadingProgressUseCase {
  constructor(
    private readonly readingProgressRepository: IReadingProgressRepository,
  ) {}

  async execute(userId: string, storyId: string): Promise<ReadingProgress> {
    const progress = await this.readingProgressRepository.findByUserAndStory(
      userId,
      storyId,
    );
    if (!progress) {
      throw new Error('Reading progress not found');
    }
    return progress;
  }
}
