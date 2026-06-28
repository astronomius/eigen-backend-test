export class Follow {
  constructor(
    public readonly followerId: string,
    public readonly followingId: string,
    public readonly createdAt: Date = new Date(),
  ) {
    if (followerId === followingId) {
      throw new Error('A user cannot follow themselves');
    }
  }
}
