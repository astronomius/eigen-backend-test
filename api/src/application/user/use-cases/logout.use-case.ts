import { ITokenService } from '../../common/ports/token-service.interface';

export interface LogoutInput {
  userId: string;
  refreshToken: string;
}

export class LogoutUseCase {
  constructor(private readonly tokenService: ITokenService) {}

  async execute(input: LogoutInput): Promise<void> {
    if (!input.userId || !input.refreshToken) {
      throw new Error('User ID and refresh token are required');
    }
    await this.tokenService.invalidateRefreshToken(
      input.userId,
      input.refreshToken,
    );
  }
}
