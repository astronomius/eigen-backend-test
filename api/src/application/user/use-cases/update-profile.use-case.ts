import { IUserRepository } from '../ports/user.repository.interface';
import { User } from '@domain/user/user.entity';

export interface UpdateProfileInput {
  displayName?: string | null;
  bio?: string | null;
  avatarUrl?: string | null;
}

export class UpdateProfileUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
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

    return this.userRepository.save(user);
  }
}
