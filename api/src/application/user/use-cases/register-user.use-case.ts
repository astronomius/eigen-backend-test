import { User } from '@domain/user/user.entity';
import { IUserRepository } from '../ports/user.repository.interface';
import { IHashService } from '../../common/ports/hash-service.interface';
import { randomUUID } from 'crypto';

export interface RegisterUserInput {
  username: string;
  email: string;
  password?: string;
  displayName?: string;
  bio?: string;
  avatarUrl?: string;
}

export class RegisterUserUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly hashService: IHashService,
  ) {}

  async execute(dto: RegisterUserInput): Promise<User> {
    if (!dto.password || dto.password.length < 8) {
      throw new Error('Password must be at least 8 characters long');
    }

    const existingEmail = await this.userRepository.findByEmail(dto.email);
    if (existingEmail) {
      throw new Error('Email is already registered');
    }

    const existingUsername = await this.userRepository.findByUsername(
      dto.username,
    );
    if (existingUsername) {
      throw new Error('Username is already taken');
    }

    const passwordHash = await this.hashService.hash(dto.password);
    const id = randomUUID();
    const user = new User(
      id,
      dto.username,
      dto.email,
      passwordHash,
      dto.displayName || null,
      dto.bio || null,
      dto.avatarUrl || null,
      'READER',
      new Date(),
      new Date(),
    );

    return this.userRepository.save(user);
  }
}
