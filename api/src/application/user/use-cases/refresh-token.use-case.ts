import { IUserRepository } from '../ports/user.repository.interface';
import { ITokenService } from '../../common/ports/token-service.interface';

export interface RefreshTokenInput {
  userId: string;
  refreshToken: string;
}

export interface RefreshTokenResult {
  accessToken: string;
  refreshToken: string;
}

export class RefreshTokenUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly tokenService: ITokenService,
  ) {}

  async execute(input: RefreshTokenInput): Promise<RefreshTokenResult> {
    if (!input.userId || !input.refreshToken) {
      throw new Error('User ID and refresh token are required');
    }

    const isValid = await this.tokenService.validateRefreshToken(
      input.userId,
      input.refreshToken,
    );
    if (!isValid) {
      throw new Error('Invalid or expired refresh token');
    }

    const user = await this.userRepository.findById(input.userId);
    if (!user) {
      throw new Error('User not found');
    }

    // Token rotation: invalidate old one
    await this.tokenService.invalidateRefreshToken(
      input.userId,
      input.refreshToken,
    );

    // Generate new pair
    const newAccessToken = await this.tokenService.generateAccessToken(
      user.id,
      user.role,
    );
    const newRefreshToken = await this.tokenService.generateRefreshToken();

    // Save new token
    await this.tokenService.saveRefreshToken(user.id, newRefreshToken);

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    };
  }
}
