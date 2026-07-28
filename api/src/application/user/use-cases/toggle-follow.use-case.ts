import { IUserRepository } from '../ports/user.repository.interface';
import { Follow } from '@domain/user/follow.entity';
import { ICacheService } from '../../common/ports/cache.interface';
import { IEventPublisher } from '@domain/core/events/event-publisher.interface';
import { randomUUID } from 'crypto';

export class ToggleFollowUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly cacheService: ICacheService,
    private readonly eventPublisher: IEventPublisher,
  ) {}

  async execute(
    followerId: string,
    followingId: string,
  ): Promise<{ isFollowing: boolean }> {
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

    const alreadyFollowing = await this.userRepository.isFollowing(
      followerId,
      followingId,
    );

    let isFollowing = false;

    if (alreadyFollowing) {
      await this.userRepository.deleteFollow(followerId, followingId);
      isFollowing = false;
    } else {
      await this.userRepository.saveFollow(followerId, followingId);
      isFollowing = true;
    }

    // Evict profile caches for both users
    await this.cacheService.del(`user:profile:${followerId}`);
    await this.cacheService.del(`user:profile:${followingId}`);

    if (isFollowing) {
      // Get updated follow count
      const followCounts = await this.userRepository.getFollowCounts(followingId);

      // Emit new-follower event
      await this.eventPublisher.publish('notifications', 'notification.user.followed', {
        eventType: 'notification.user.followed',
        timestamp: new Date().toISOString(),
        payload: {
          followingId,
          followerId,
          followerUsername: follower.username,
          followersCount: followCounts.followers,
        },
        metadata: { correlationId: randomUUID(), producerId: 'ToggleFollowUseCase' }
      });
    }

    return { isFollowing };
  }
}

