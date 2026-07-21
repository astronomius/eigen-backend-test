import { IUserRepository } from '../ports/user.repository.interface';
import { IHashService } from '../../common/ports/hash-service.interface';
import { ITokenService } from '../../common/ports/token-service.interface';
import { User } from '@domain/user/user.entity';

export interface LoginInput {
  email?: string;
  password?: string;
}

export interface LoginResult {
  accessToken: string;
  refreshToken: string;
  user: User;
}

export class LoginUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly hashService: IHashService,
    private readonly tokenService: ITokenService,
  ) {}

  async execute(input: LoginInput): Promise<LoginResult> {
    if (!input.email || !input.password) {
      throw new Error('Email and password are required');
    }

    const user = await this.userRepository.findByEmail(input.email);
    if (!user) {
      throw new Error('Invalid email or password');
    }

    const isPasswordValid = await this.hashService.compare(
      input.password,
      user.passwordHash,
    );
    if (!isPasswordValid) {
      throw new Error('Invalid email or password');
    }

    const accessToken = await this.tokenService.generateAccessToken(
      user.id,
      user.role,
    );
    const refreshToken = await this.tokenService.generateRefreshToken();

    await this.tokenService.saveRefreshToken(user.id, refreshToken);

    return {
      accessToken,
      refreshToken,
      user,
    };
  }
}
