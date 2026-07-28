export class Notification {
  private constructor(
    public readonly id: string,
    public readonly userId: string,
    public readonly type: 'NEW_CHAPTER' | 'NEW_VOTE' | 'NEW_COMMENT' | 'NEW_FOLLOWER' | 'COMMENT_REPLY',
    public readonly title: string,
    public readonly body: string,
    public readonly referenceId: string,
    public readonly referenceType: 'story' | 'chapter' | 'comment' | 'user',
    public isRead: boolean,
    public readonly createdAt: Date,
  ) {}

  static create(props: {
    id: string;
    userId: string;
    type: 'NEW_CHAPTER' | 'NEW_VOTE' | 'NEW_COMMENT' | 'NEW_FOLLOWER' | 'COMMENT_REPLY';
    title: string;
    body: string;
    referenceId: string;
    referenceType: 'story' | 'chapter' | 'comment' | 'user';
  }): Notification {
    if (!props.userId || !props.title || !props.body) {
      throw new Error('Invalid notification data: Missing required fields');
    }
    
    return new Notification(
      props.id,
      props.userId,
      props.type,
      props.title,
      props.body,
      props.referenceId,
      props.referenceType,
      false,
      new Date(),
    );
  }

  static reconstruct(props: any): Notification {
    return new Notification(
      props.id,
      props.userId,
      props.type,
      props.title,
      props.body,
      props.referenceId,
      props.referenceType,
      props.isRead,
      props.createdAt,
    );
  }

  markAsRead(): void {
    if (!this.isRead) {
      this.isRead = true;
    }
  }
}
