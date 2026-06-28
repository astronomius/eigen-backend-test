import { IUserRepository } from '../ports/user.repository.interface';
import { Follow } from '@domain/user/follow.entity';

export class ToggleFollowUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
  ) {}

  async execute(followerId: string, followingId: string): Promise<{ isFollowing: boolean }> {
    // Instantiate Follow to enforce self-follow invariant
    new Follow(followerId, followingId);

    // Verify both users exist
    const follower = await this.userRepository.findById(followerId);
    if (!follower) {
      throw new Error('Follower user not found');
    }

    const following = await this.userRepository.findById(followingId);
    if (!following) {
      throw new Error('Following user not found');
    }

    const alreadyFollowing = await this.userRepository.isFollowing(followerId, followingId);
    if (alreadyFollowing) {
      await this.userRepository.deleteFollow(followerId, followingId);
      return { isFollowing: false };
    } else {
      await this.userRepository.saveFollow(followerId, followingId);
      return { isFollowing: true };
    }
  }
}
