import { Vote } from './vote.entity';

describe('Vote Domain Entity', () => {
  it('should instantiate successfully with valid parameters', () => {
    const vote = new Vote('vote-id', 'story-id', 'user-id');
    expect(vote.id).toBe('vote-id');
    expect(vote.storyId).toBe('story-id');
    expect(vote.userId).toBe('user-id');
  });

  it('should throw an error with empty id', () => {
    expect(() => new Vote('', 'story-id', 'user-id')).toThrow(
      'Vote ID must not be empty',
    );
  });

  it('should throw an error with empty storyId', () => {
    expect(() => new Vote('vote-id', '', 'user-id')).toThrow(
      'Story ID must not be empty',
    );
  });

  it('should throw an error with empty userId', () => {
    expect(() => new Vote('vote-id', 'story-id', '')).toThrow(
      'User ID must not be empty',
    );
  });
});
