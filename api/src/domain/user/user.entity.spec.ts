import { User } from './user.entity';

describe('User Domain Entity', () => {
  const validUserParams = {
    id: 'user-uuid-1',
    username: 'writer_jane',
    email: 'jane@example.com',
    passwordHash: 'hashed_password',
    displayName: 'Jane Doe',
    bio: 'Story writer',
    avatarUrl: 'https://example.com/avatar.png',
    role: 'WRITER' as const,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  it('should instantiate successfully with valid parameters', () => {
    const user = new User(
      validUserParams.id,
      validUserParams.username,
      validUserParams.email,
      validUserParams.passwordHash,
      validUserParams.displayName,
      validUserParams.bio,
      validUserParams.avatarUrl,
      validUserParams.role,
      validUserParams.createdAt,
      validUserParams.updatedAt,
    );

    expect(user.id).toBe(validUserParams.id);
    expect(user.username).toBe(validUserParams.username);
    expect(user.email).toBe(validUserParams.email);
    expect(user.role).toBe(validUserParams.role);
  });

  it('should throw an error if email format is invalid', () => {
    expect(() => {
      new User(
        validUserParams.id,
        validUserParams.username,
        'invalid-email',
        validUserParams.passwordHash,
        validUserParams.displayName,
        validUserParams.bio,
        validUserParams.avatarUrl,
        validUserParams.role,
        validUserParams.createdAt,
        validUserParams.updatedAt,
      );
    }).toThrow('Invalid email address format');
  });

  it('should throw an error if username is too short', () => {
    expect(() => {
      new User(
        validUserParams.id,
        'jo',
        validUserParams.email,
        validUserParams.passwordHash,
        validUserParams.displayName,
        validUserParams.bio,
        validUserParams.avatarUrl,
        validUserParams.role,
        validUserParams.createdAt,
        validUserParams.updatedAt,
      );
    }).toThrow('Username must be at least 3 characters long');
  });

  it('should update profile successfully', () => {
    const user = new User(
      validUserParams.id,
      validUserParams.username,
      validUserParams.email,
      validUserParams.passwordHash,
      validUserParams.displayName,
      validUserParams.bio,
      validUserParams.avatarUrl,
      validUserParams.role,
      validUserParams.createdAt,
      validUserParams.updatedAt,
    );

    user.updateProfile({
      displayName: 'Jane Smith',
      bio: 'New bio',
      avatarUrl: 'https://example.com/new.png',
    });

    expect(user.displayName).toBe('Jane Smith');
    expect(user.bio).toBe('New bio');
    expect(user.avatarUrl).toBe('https://example.com/new.png');
  });

  it('should throw an error on invalid avatar URL protocol during update', () => {
    const user = new User(
      validUserParams.id,
      validUserParams.username,
      validUserParams.email,
      validUserParams.passwordHash,
      validUserParams.displayName,
      validUserParams.bio,
      validUserParams.avatarUrl,
      validUserParams.role,
      validUserParams.createdAt,
      validUserParams.updatedAt,
    );

    expect(() => {
      user.updateProfile({
        avatarUrl: 'ftp://example.com/avatar.png',
      });
    }).toThrow('Invalid avatar URL format');
  });

  it('should correctly identify WRITER and ADMIN roles', () => {
    const reader = new User(
      validUserParams.id,
      validUserParams.username,
      validUserParams.email,
      validUserParams.passwordHash,
      validUserParams.displayName,
      validUserParams.bio,
      validUserParams.avatarUrl,
      'READER',
      validUserParams.createdAt,
      validUserParams.updatedAt,
    );

    const writer = new User(
      validUserParams.id,
      validUserParams.username,
      validUserParams.email,
      validUserParams.passwordHash,
      validUserParams.displayName,
      validUserParams.bio,
      validUserParams.avatarUrl,
      'WRITER',
      validUserParams.createdAt,
      validUserParams.updatedAt,
    );

    const admin = new User(
      validUserParams.id,
      validUserParams.username,
      validUserParams.email,
      validUserParams.passwordHash,
      validUserParams.displayName,
      validUserParams.bio,
      validUserParams.avatarUrl,
      'ADMIN',
      validUserParams.createdAt,
      validUserParams.updatedAt,
    );

    expect(reader.isWriter()).toBe(false);
    expect(reader.isAdmin()).toBe(false);

    expect(writer.isWriter()).toBe(true);
    expect(writer.isAdmin()).toBe(false);

    expect(admin.isWriter()).toBe(true);
    expect(admin.isAdmin()).toBe(true);
  });
});
