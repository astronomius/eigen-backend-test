import { IStoryRepository } from '../ports/story.repository.interface';
import { IUserRepository } from '../../user/ports/user.repository.interface';
import { IEventPublisher } from '@domain/core/events/event-publisher.interface';
import { Story } from '@domain/story/story.entity';
import { randomUUID } from 'crypto';

export interface CreateStoryInput {
  authorId: string;
  title: string;
  description: string;
  coverUrl?: string | null;
  language?: string;
  isMature?: boolean;
  genres?: string[]; // array of genre slugs
}

export class CreateStoryUseCase {
  constructor(
    private readonly storyRepository: IStoryRepository,
    private readonly userRepository: IUserRepository,
    private readonly eventPublisher: IEventPublisher,
  ) {}

  async execute(input: CreateStoryInput): Promise<Story> {
    const author = await this.userRepository.findById(input.authorId);
    if (!author) {
      throw new Error('Author not found');
    }

    if (!author.isWriter()) {
      throw new Error('Only writers or admins can create stories');
    }

    let genreSlugs: string[] = [];
    if (input.genres && input.genres.length > 0) {
      const dbGenres = await this.storyRepository.findGenresBySlugs(
        input.genres,
      );
      if (dbGenres.length !== input.genres.length) {
        throw new Error('One or more invalid genres specified');
      }
      genreSlugs = dbGenres.map((g) => g.slug);
    }

    const storyId = randomUUID();
    const story = new Story(
      storyId,
      input.title,
      input.description,
      input.coverUrl || null,
      input.authorId,
      'DRAFT',
      input.language || 'en',
      input.isMature || false,
      0,
      0,
      new Date(),
      new Date(),
      genreSlugs,
    );

    const savedStory = await this.storyRepository.save(story);
    await this.eventPublisher.publish('search-indexing', 'search.story.created', {
      eventType: 'search.story.created',
      timestamp: new Date().toISOString(),
      payload: {
        id: savedStory.id,
        title: savedStory.title,
        description: savedStory.description,
        authorName: author.username,
        genres: savedStory.genres,
        isMature: savedStory.isMature,
        status: savedStory.status,
      },
      metadata: {
        correlationId: randomUUID(),
        producerId: 'CreateStoryUseCase',
      }
    });
    return savedStory;
  }
}

