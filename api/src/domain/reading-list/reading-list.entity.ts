import { Story } from '../story/story.entity';

export class ReadingList {
  constructor(
    public readonly id: string,
    public readonly userId: string,
    public name: string,
    public description: string | null,
    public isPublic: boolean,
    public readonly createdAt: Date,
    public updatedAt: Date,
    public storyIds: string[] = [],
  ) {
    this.validateName(name);
    this.validateDescription(description);
  }

  public updateMetadata(data: {
    name?: string;
    description?: string | null;
    isPublic?: boolean;
  }): void {
    if (data.name !== undefined) {
      this.validateName(data.name);
      this.name = data.name;
    }
    if (data.description !== undefined) {
      this.validateDescription(data.description);
      this.description = data.description;
    }
    if (data.isPublic !== undefined) {
      this.isPublic = data.isPublic;
    }
    this.updatedAt = new Date();
  }

  public addStory(story: Story): void {
    if (story.status === 'DRAFT') {
      throw new Error('Only published stories can be added to reading lists');
    }
    if (!this.storyIds.includes(story.id)) {
      this.storyIds.push(story.id);
    }
    this.updatedAt = new Date();
  }

  public removeStory(storyId: string): void {
    const index = this.storyIds.indexOf(storyId);
    if (index !== -1) {
      this.storyIds.splice(index, 1);
    }
    this.updatedAt = new Date();
  }

  private validateName(name: string): void {
    if (!name || name.trim() === '') {
      throw new Error('Reading list name must not be empty');
    }
    if (name.length > 255) {
      throw new Error('Reading list name must not exceed 255 characters');
    }
  }

  private validateDescription(desc: string | null): void {
    if (desc && desc.length > 1000) {
      throw new Error(
        'Reading list description must not exceed 1000 characters',
      );
    }
  }
}
