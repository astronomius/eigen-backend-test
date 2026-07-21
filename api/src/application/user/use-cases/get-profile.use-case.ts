import { IUserRepository } from '../ports/user.repository.interface';
import { ICacheService } from '../../common/ports/cache.interface';
import { User } from '@domain/user/user.entity';

export interface GetProfileResult {
  user: User;
  followersCount: number;
  followingCount: number;
}

export class GetProfileUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly cacheService: ICacheService,
  ) {}

  async execute(userId: string): Promise<GetProfileResult> {
    const cacheKey = `user:profile:${userId}`;
    const cached = await this.cacheService.get<{ user: any; followersCount: number; followingCount: number }>(cacheKey);

    if (cached) {
      const user = new User(
        cached.user.id,
        cached.user.username,
        cached.user.email,
        cached.user.passwordHash,
        cached.user.displayName,
        cached.user.bio,
        cached.user.avatarUrl,
        cached.user.role,
        new Date(cached.user.createdAt),
        new Date(cached.user.updatedAt),
      );
      return {
        user,
        followersCount: cached.followersCount,
        followingCount: cached.followingCount,
      };
    }

    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    const { followers, following } =
      await this.userRepository.getFollowCounts(userId);

    const result = {
      user,
      followersCount: followers,
      followingCount: following,
    };

    await this.cacheService.set(cacheKey, result, 600);

    return result;
  }
}

