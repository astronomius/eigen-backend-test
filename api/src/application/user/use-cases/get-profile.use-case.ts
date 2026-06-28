import { IUserRepository } from '../ports/user.repository.interface';
import { User } from '@domain/user/user.entity';

export interface GetProfileResult {
  user: User;
  followersCount: number;
  followingCount: number;
}

export class GetProfileUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
  ) {}

  async execute(userId: string): Promise<GetProfileResult> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    const { followers, following } = await this.userRepository.getFollowCounts(userId);

    return {
      user,
      followersCount: followers,
      followingCount: following,
    };
  }
}
