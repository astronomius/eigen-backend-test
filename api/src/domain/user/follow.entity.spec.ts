import { Follow } from './follow.entity';

describe('Follow Relation Entity', () => {
  it('should instantiate successfully with distinct user IDs', () => {
    const follow = new Follow('follower-uuid', 'following-uuid');
    expect(follow.followerId).toBe('follower-uuid');
    expect(follow.followingId).toBe('following-uuid');
    expect(follow.createdAt).toBeInstanceOf(Date);
  });

  it('should throw an error if a user tries to follow themselves', () => {
    expect(() => {
      new Follow('user-uuid', 'user-uuid');
    }).toThrow('A user cannot follow themselves');
  });
});
