import { ReadingProgress } from './reading-progress.entity';

describe('ReadingProgress Domain Entity', () => {
  it('should instantiate successfully with valid parameters', () => {
    const progress = new ReadingProgress(
      'progress-id',
      'user-id',
      'story-id',
      'chapter-id',
    );
    expect(progress.id).toBe('progress-id');
    expect(progress.userId).toBe('user-id');
    expect(progress.storyId).toBe('story-id');
    expect(progress.lastChapterId).toBe('chapter-id');
  });

  it('should throw an error with empty params', () => {
    expect(
      () => new ReadingProgress('', 'user-id', 'story-id', 'chapter-id'),
    ).toThrow('Reading progress ID must not be empty');
    expect(
      () => new ReadingProgress('id', '', 'story-id', 'chapter-id'),
    ).toThrow('User ID must not be empty');
    expect(
      () => new ReadingProgress('id', 'user-id', '', 'chapter-id'),
    ).toThrow('Story ID must not be empty');
    expect(() => new ReadingProgress('id', 'user-id', 'story-id', '')).toThrow(
      'Last chapter ID must not be empty',
    );
  });

  it('should update progress successfully', () => {
    const progress = new ReadingProgress(
      'progress-id',
      'user-id',
      'story-id',
      'chapter-1',
    );
    const oldReadAt = progress.lastReadAt;

    progress.updateProgress('chapter-2');
    expect(progress.lastChapterId).toBe('chapter-2');
    expect(progress.lastReadAt.getTime()).toBeGreaterThanOrEqual(
      oldReadAt.getTime(),
    );
  });

  it('should throw an error when updating progress to empty chapter id', () => {
    const progress = new ReadingProgress(
      'progress-id',
      'user-id',
      'story-id',
      'chapter-1',
    );
    expect(() => progress.updateProgress('')).toThrow(
      'Last chapter ID must not be empty',
    );
  });
});
