import { IUserRepository } from '../ports/user.repository.interface';
import { ICacheService } from '../../common/ports/cache.interface';
import { User } from '@domain/user/user.entity';

export interface UpdateProfileInput {
  displayName?: string | null;
  bio?: string | null;
  avatarUrl?: string | null;
}

export class UpdateProfileUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly cacheService: ICacheService,
  ) {}

  async execute(userId: string, input: UpdateProfileInput): Promise<User> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    user.updateProfile({
      displayName: input.displayName,
      bio: input.bio,
      avatarUrl: input.avatarUrl,
    });

    const savedUser = await this.userRepository.save(user);

    // Evict profile cache
    await this.cacheService.del(`user:profile:${userId}`);

    return savedUser;
  }
}

