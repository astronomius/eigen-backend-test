import { IReadingProgressRepository } from '../ports/reading-progress.repository.interface';
import { ReadingProgress } from '@domain/reading-progress/reading-progress.entity';

export class TrackReadingProgressUseCase {
  constructor(
    private readonly readingProgressRepository: IReadingProgressRepository,
  ) {}

  async execute(
    userId: string,
    storyId: string,
    chapterId: string,
  ): Promise<ReadingProgress> {
    return await this.readingProgressRepository.upsert(
      userId,
      storyId,
      chapterId,
    );
  }
}
