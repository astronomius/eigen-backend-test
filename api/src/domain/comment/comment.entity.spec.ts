import { Comment } from './comment.entity';

describe('Comment Domain Entity', () => {
  const validParams = {
    id: 'comment-uuid-1',
    chapterId: 'chapter-uuid-1',
    userId: 'user-uuid-1',
    content: 'This is a valid comment content.',
    parentId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  it('should instantiate successfully with valid parameters', () => {
    const comment = new Comment(
      validParams.id,
      validParams.chapterId,
      validParams.userId,
      validParams.content,
      validParams.parentId,
      validParams.createdAt,
      validParams.updatedAt,
    );

    expect(comment.id).toBe(validParams.id);
    expect(comment.chapterId).toBe(validParams.chapterId);
    expect(comment.userId).toBe(validParams.userId);
    expect(comment.content).toBe(validParams.content);
    expect(comment.parentId).toBe(validParams.parentId);
  });

  it('should sanitize content and strip HTML tags', () => {
    const comment = new Comment(
      validParams.id,
      validParams.chapterId,
      validParams.userId,
      '<p>Hello <b>world</b>! <script>alert("test")</script></p>',
      validParams.parentId,
      validParams.createdAt,
      validParams.updatedAt,
    );

    expect(comment.content).toBe('Hello world! alert("test")');
  });

  it('should throw an error if content is empty or only whitespace', () => {
    expect(() => {
      new Comment(
        validParams.id,
        validParams.chapterId,
        validParams.userId,
        '    ',
        validParams.parentId,
        validParams.createdAt,
        validParams.updatedAt,
      );
    }).toThrow('Comment content must be between 1 and 2000 characters');
  });

  it('should throw an error if content is empty after stripping HTML tags', () => {
    expect(() => {
      new Comment(
        validParams.id,
        validParams.chapterId,
        validParams.userId,
        '<p></p><b></b>',
        validParams.parentId,
        validParams.createdAt,
        validParams.updatedAt,
      );
    }).toThrow('Comment content must be between 1 and 2000 characters');
  });

  it('should throw an error if content exceeds 2000 characters', () => {
    const longContent = 'a'.repeat(2001);
    expect(() => {
      new Comment(
        validParams.id,
        validParams.chapterId,
        validParams.userId,
        longContent,
        validParams.parentId,
        validParams.createdAt,
        validParams.updatedAt,
      );
    }).toThrow('Comment content must be between 1 and 2000 characters');
  });

  it('should update content successfully and update updatedAt timestamp', () => {
    const comment = new Comment(
      validParams.id,
      validParams.chapterId,
      validParams.userId,
      validParams.content,
      validParams.parentId,
      validParams.createdAt,
      validParams.updatedAt,
    );

    const oldUpdatedAt = comment.updatedAt;
    comment.updateContent('New edited comment content.');

    expect(comment.content).toBe('New edited comment content.');
    expect(comment.updatedAt.getTime()).toBeGreaterThanOrEqual(
      oldUpdatedAt.getTime(),
    );
  });

  it('should throw an error when updating content with invalid length or empty string', () => {
    const comment = new Comment(
      validParams.id,
      validParams.chapterId,
      validParams.userId,
      validParams.content,
      validParams.parentId,
      validParams.createdAt,
      validParams.updatedAt,
    );

    expect(() => {
      comment.updateContent('');
    }).toThrow('Comment content must be between 1 and 2000 characters');

    expect(() => {
      comment.updateContent('a'.repeat(2001));
    }).toThrow('Comment content must be between 1 and 2000 characters');
  });
});
