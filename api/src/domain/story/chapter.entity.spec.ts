import { Chapter } from './chapter.entity';

describe('Chapter Domain Entity', () => {
  const validChapterParams = {
    id: 'chapter-uuid-1',
    storyId: 'story-uuid-1',
    title: 'Chapter 1: Genesis',
    content: '<p>In the beginning <b>there</b> was space.</p>',
    orderIndex: 0,
    viewCount: 0,
    status: 'DRAFT' as const,
    publishedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  it('should instantiate successfully and calculate word count stripping HTML tags', () => {
    const chapter = new Chapter(
      validChapterParams.id,
      validChapterParams.storyId,
      validChapterParams.title,
      validChapterParams.content,
      validChapterParams.orderIndex,
      validChapterParams.viewCount,
      validChapterParams.status,
      validChapterParams.publishedAt,
      validChapterParams.createdAt,
      validChapterParams.updatedAt,
    );

    expect(chapter.id).toBe(validChapterParams.id);
    expect(chapter.title).toBe(validChapterParams.title);
    expect(chapter.wordCount).toBe(6); // 'In the beginning there was space.' -> 6 words
  });

  it('should throw an error if title is empty', () => {
    expect(() => {
      new Chapter(
        validChapterParams.id,
        validChapterParams.storyId,
        '  ',
        validChapterParams.content,
        validChapterParams.orderIndex,
        validChapterParams.viewCount,
        validChapterParams.status,
        validChapterParams.publishedAt,
        validChapterParams.createdAt,
        validChapterParams.updatedAt,
      );
    }).toThrow('Chapter title must not be empty');
  });

  it('should update content and recalculate word count', () => {
    const chapter = new Chapter(
      validChapterParams.id,
      validChapterParams.storyId,
      validChapterParams.title,
      validChapterParams.content,
      validChapterParams.orderIndex,
      validChapterParams.viewCount,
      validChapterParams.status,
      validChapterParams.publishedAt,
      validChapterParams.createdAt,
      validChapterParams.updatedAt,
    );

    chapter.updateContent('New Chapter Title', '<p>Hello <b>World</b></p>');
    expect(chapter.title).toBe('New Chapter Title');
    expect(chapter.content).toBe('<p>Hello <b>World</b></p>');
    expect(chapter.wordCount).toBe(2); // 'Hello World' -> 2 words
  });

  it('should publish successfully', () => {
    const chapter = new Chapter(
      validChapterParams.id,
      validChapterParams.storyId,
      validChapterParams.title,
      validChapterParams.content,
      validChapterParams.orderIndex,
      validChapterParams.viewCount,
      validChapterParams.status,
      validChapterParams.publishedAt,
      validChapterParams.createdAt,
      validChapterParams.updatedAt,
    );

    chapter.publish();
    expect(chapter.status).toBe('PUBLISHED');
    expect(chapter.publishedAt).toBeInstanceOf(Date);
  });

  it('should increment view count', () => {
    const chapter = new Chapter(
      validChapterParams.id,
      validChapterParams.storyId,
      validChapterParams.title,
      validChapterParams.content,
      validChapterParams.orderIndex,
      validChapterParams.viewCount,
      validChapterParams.status,
      validChapterParams.publishedAt,
      validChapterParams.createdAt,
      validChapterParams.updatedAt,
    );

    chapter.incrementViews();
    expect(chapter.viewCount).toBe(1);
  });
});
