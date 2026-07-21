import { User, UserRole } from '@domain/user/user.entity';

export class UserMapper {
  static toDomain(raw: any): User | null {
    if (!raw) return null;
    return new User(
      raw.id,
      raw.username,
      raw.email,
      raw.passwordHash,
      raw.displayName || null,
      raw.bio || null,
      raw.avatarUrl || null,
      raw.role as UserRole,
      raw.createdAt,
      raw.updatedAt,
    );
  }

  static toPersistence(domain: User) {
    return {
      id: domain.id,
      username: domain.username,
      email: domain.email,
      passwordHash: domain.passwordHash,
      displayName: domain.displayName,
      bio: domain.bio,
      avatarUrl: domain.avatarUrl,
      role: domain.role,
      createdAt: domain.createdAt,
      updatedAt: domain.updatedAt,
    };
  }
}
