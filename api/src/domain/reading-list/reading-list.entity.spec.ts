import { ReadingList } from './reading-list.entity';
import { Story } from '../story/story.entity';

describe('ReadingList Domain Entity', () => {
  const listParams = {
    id: 'list-uuid-1',
    userId: 'user-uuid-1',
    name: 'My Favorite Stories',
    description: 'A collection of space adventures.',
    isPublic: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const createMockStory = (
    id: string,
    status: 'DRAFT' | 'ONGOING' | 'COMPLETED',
  ) => {
    return new Story(
      id,
      'Mock Story',
      'Mock description',
      null,
      'author-id',
      status,
      'en',
      false,
      0,
      0,
      new Date(),
      new Date(),
    );
  };

  it('should instantiate successfully with valid parameters', () => {
    const list = new ReadingList(
      listParams.id,
      listParams.userId,
      listParams.name,
      listParams.description,
      listParams.isPublic,
      listParams.createdAt,
      listParams.updatedAt,
    );

    expect(list.id).toBe(listParams.id);
    expect(list.userId).toBe(listParams.userId);
    expect(list.name).toBe(listParams.name);
    expect(list.description).toBe(listParams.description);
    expect(list.isPublic).toBe(listParams.isPublic);
    expect(list.storyIds).toEqual([]);
  });

  it('should throw an error if name is empty or only whitespace', () => {
    expect(() => {
      new ReadingList(
        listParams.id,
        listParams.userId,
        '',
        listParams.description,
        listParams.isPublic,
        listParams.createdAt,
        listParams.updatedAt,
      );
    }).toThrow('Reading list name must not be empty');
  });

  it('should throw an error if name exceeds 255 characters', () => {
    const longName = 'a'.repeat(256);
    expect(() => {
      new ReadingList(
        listParams.id,
        listParams.userId,
        longName,
        listParams.description,
        listParams.isPublic,
        listParams.createdAt,
        listParams.updatedAt,
      );
    }).toThrow('Reading list name must not exceed 255 characters');
  });

  it('should throw an error if description exceeds 1000 characters', () => {
    const longDesc = 'a'.repeat(1001);
    expect(() => {
      new ReadingList(
        listParams.id,
        listParams.userId,
        listParams.name,
        longDesc,
        listParams.isPublic,
        listParams.createdAt,
        listParams.updatedAt,
      );
    }).toThrow('Reading list description must not exceed 1000 characters');
  });

  it('should update metadata successfully', () => {
    const list = new ReadingList(
      listParams.id,
      listParams.userId,
      listParams.name,
      listParams.description,
      listParams.isPublic,
      listParams.createdAt,
      listParams.updatedAt,
    );

    list.updateMetadata({
      name: 'New Name',
      description: 'New Description',
      isPublic: false,
    });

    expect(list.name).toBe('New Name');
    expect(list.description).toBe('New Description');
    expect(list.isPublic).toBe(false);
  });

  it('should add published stories successfully and ignore duplicates', () => {
    const list = new ReadingList(
      listParams.id,
      listParams.userId,
      listParams.name,
      listParams.description,
      listParams.isPublic,
      listParams.createdAt,
      listParams.updatedAt,
    );

    const story1 = createMockStory('story-1', 'ONGOING');
    const story2 = createMockStory('story-2', 'COMPLETED');

    list.addStory(story1);
    list.addStory(story2);
    expect(list.storyIds).toEqual(['story-1', 'story-2']);

    // Attempt to add duplicate
    list.addStory(story1);
    expect(list.storyIds).toEqual(['story-1', 'story-2']);
  });

  it('should throw an error when adding a DRAFT story', () => {
    const list = new ReadingList(
      listParams.id,
      listParams.userId,
      listParams.name,
      listParams.description,
      listParams.isPublic,
      listParams.createdAt,
      listParams.updatedAt,
    );

    const draftStory = createMockStory('story-draft', 'DRAFT');
    expect(() => {
      list.addStory(draftStory);
    }).toThrow('Only published stories can be added to reading lists');
  });

  it('should remove stories successfully', () => {
    const list = new ReadingList(
      listParams.id,
      listParams.userId,
      listParams.name,
      listParams.description,
      listParams.isPublic,
      listParams.createdAt,
      listParams.updatedAt,
      ['story-1', 'story-2'],
    );

    list.removeStory('story-1');
    expect(list.storyIds).toEqual(['story-2']);

    // Attempt to remove non-existent
    list.removeStory('story-1');
    expect(list.storyIds).toEqual(['story-2']);
  });
});
