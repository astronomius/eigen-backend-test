import { IReadingListRepository } from '../ports/reading-list.repository.interface';
import { IStoryRepository } from '@application/story/ports/story.repository.interface';

export class AddStoryToReadingListUseCase {
  constructor(
    private readonly readingListRepository: IReadingListRepository,
    private readonly storyRepository: IStoryRepository,
  ) {}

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
      throw new Error('Only the owner of the reading list can add stories');
    }

    const story = await this.storyRepository.findById(storyId);
    if (!story) {
      throw new Error('Story not found');
    }

    // AC 12.2: Enforce story state (using ReadingList domain invariants, e.g. status !== 'DRAFT')
    list.addStory(story);

    // AC 12.3: Idempotency check
    const contains = await this.readingListRepository.containsStory(
      listId,
      storyId,
    );
    if (contains) {
      return;
    }

    await this.readingListRepository.addStoryToList(listId, storyId);
    await this.readingListRepository.save(list);
  }
}
