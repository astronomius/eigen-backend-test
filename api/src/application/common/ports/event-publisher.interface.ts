export interface IEventPublisher {
  publishNewChapter(payload: {
    storyId: string;
    storyTitle: string;
    chapterId: string;
    chapterTitle: string;
    authorName: string;
    followerIds: string[];
  }): Promise<void>;
  
  publishNewComment(
    chapterId: string, 
    payload: {
      id: string;
      content: string;
      username: string;
      createdAt: Date;
    }
  ): Promise<void>;
  
  publishNewVote(
    authorId: string,
    payload: {
      storyId: string;
      storyTitle: string;
      voterName: string;
      newVoteCount: number;
    },
  ): Promise<void>;
  
  publishNewFollower(
    followingId: string,
    payload: {
      followerId: string;
      followerUsername: string;
      followersCount: number;
    },
  ): Promise<void>;
}
