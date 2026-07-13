export type UserRole = 'READER' | 'WRITER' | 'ADMIN';

export class User {
  constructor(
    public readonly id: string,
    public username: string,
    public email: string,
    public passwordHash: string,
    public displayName: string | null,
    public bio: string | null,
    public avatarUrl: string | null,
    public role: UserRole,
    public readonly createdAt: Date,
    public updatedAt: Date,
  ) {
    this.validateEmail(email);
    this.validateUsername(username);
  }

  public updateProfile(data: {
    displayName?: string | null;
    bio?: string | null;
    avatarUrl?: string | null;
  }): void {
    if (data.displayName !== undefined) this.displayName = data.displayName;
    if (data.bio !== undefined) this.bio = data.bio;
    if (data.avatarUrl !== undefined) {
      if (
        data.avatarUrl &&
        !data.avatarUrl.startsWith('http://') &&
        !data.avatarUrl.startsWith('https://')
      ) {
        throw new Error('Invalid avatar URL format');
      }
      this.avatarUrl = data.avatarUrl;
    }
    this.updatedAt = new Date();
  }

  public isWriter(): boolean {
    return this.role === 'WRITER' || this.role === 'ADMIN';
  }

  public isAdmin(): boolean {
    return this.role === 'ADMIN';
  }

  private validateEmail(email: string): void {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      throw new Error('Invalid email address format');
    }
  }

  private validateUsername(username: string): void {
    if (!username || username.trim().length < 3) {
      throw new Error('Username must be at least 3 characters long');
    }
  }
}
