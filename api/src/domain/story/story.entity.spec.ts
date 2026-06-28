import { Story } from './story.entity';

describe('Story Domain Entity', () => {
  const validStoryParams = {
    id: 'story-uuid-1',
    title: 'The Wandering Star',
    description: 'An adventure in deep space.',
    coverUrl: 'https://example.com/cover.png',
    authorId: 'author-uuid-1',
    status: 'DRAFT' as const,
    language: 'en',
    isMature: false,
    viewCount: 0,
    voteCount: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    genres: ['sci-fi', 'adventure'],
  };

  it('should instantiate successfully with valid parameters', () => {
    const story = new Story(
      validStoryParams.id,
      validStoryParams.title,
      validStoryParams.description,
      validStoryParams.coverUrl,
      validStoryParams.authorId,
      validStoryParams.status,
      validStoryParams.language,
      validStoryParams.isMature,
      validStoryParams.viewCount,
      validStoryParams.voteCount,
      validStoryParams.createdAt,
      validStoryParams.updatedAt,
      validStoryParams.genres,
    );

    expect(story.id).toBe(validStoryParams.id);
    expect(story.title).toBe(validStoryParams.title);
    expect(story.description).toBe(validStoryParams.description);
    expect(story.genres).toEqual(validStoryParams.genres);
  });

  it('should throw an error if title is empty', () => {
    expect(() => {
      new Story(
        validStoryParams.id,
        '   ',
        validStoryParams.description,
        validStoryParams.coverUrl,
        validStoryParams.authorId,
        validStoryParams.status,
        validStoryParams.language,
        validStoryParams.isMature,
        validStoryParams.viewCount,
        validStoryParams.voteCount,
        validStoryParams.createdAt,
        validStoryParams.updatedAt,
        validStoryParams.genres,
      );
    }).toThrow('Story title must not be empty');
  });

  it('should update metadata successfully', () => {
    const story = new Story(
      validStoryParams.id,
      validStoryParams.title,
      validStoryParams.description,
      validStoryParams.coverUrl,
      validStoryParams.authorId,
      validStoryParams.status,
      validStoryParams.language,
      validStoryParams.isMature,
      validStoryParams.viewCount,
      validStoryParams.voteCount,
      validStoryParams.createdAt,
      validStoryParams.updatedAt,
      validStoryParams.genres,
    );

    story.updateMetadata({
      title: 'New Star',
      description: 'Updated space description.',
      coverUrl: 'https://example.com/newcover.png',
      language: 'fr',
      isMature: true,
      genres: ['fantasy'],
    });

    expect(story.title).toBe('New Star');
    expect(story.description).toBe('Updated space description.');
    expect(story.coverUrl).toBe('https://example.com/newcover.png');
    expect(story.language).toBe('fr');
    expect(story.isMature).toBe(true);
    expect(story.genres).toEqual(['fantasy']);
  });

  it('should transition status successfully', () => {
    const story = new Story(
      validStoryParams.id,
      validStoryParams.title,
      validStoryParams.description,
      validStoryParams.coverUrl,
      validStoryParams.authorId,
      validStoryParams.status,
      validStoryParams.language,
      validStoryParams.isMature,
      validStoryParams.viewCount,
      validStoryParams.voteCount,
      validStoryParams.createdAt,
      validStoryParams.updatedAt,
      validStoryParams.genres,
    );

    story.transitionStatus('ONGOING');
    expect(story.status).toBe('ONGOING');
  });

  it('should increment view count', () => {
    const story = new Story(
      validStoryParams.id,
      validStoryParams.title,
      validStoryParams.description,
      validStoryParams.coverUrl,
      validStoryParams.authorId,
      validStoryParams.status,
      validStoryParams.language,
      validStoryParams.isMature,
      validStoryParams.viewCount,
      validStoryParams.voteCount,
      validStoryParams.createdAt,
      validStoryParams.updatedAt,
      validStoryParams.genres,
    );

    story.incrementViews();
    expect(story.viewCount).toBe(1);
  });

  it('should identify owner correctly', () => {
    const story = new Story(
      validStoryParams.id,
      validStoryParams.title,
      validStoryParams.description,
      validStoryParams.coverUrl,
      validStoryParams.authorId,
      validStoryParams.status,
      validStoryParams.language,
      validStoryParams.isMature,
      validStoryParams.viewCount,
      validStoryParams.voteCount,
      validStoryParams.createdAt,
      validStoryParams.updatedAt,
      validStoryParams.genres,
    );

    expect(story.isOwnedBy('author-uuid-1')).toBe(true);
    expect(story.isOwnedBy('other-user')).toBe(false);
  });
});
