import { Injectable } from '@nestjs/common';
import { eq, and, sql } from 'drizzle-orm';
import { DbService } from '../drizzle.service';
import { IUserRepository } from '@application/user/ports/user.repository.interface';
import { User } from '@domain/user/user.entity';
import { UserMapper } from '../mappers/user.mapper';
import { users, follows } from '../schema';

@Injectable()
export class DrizzleUserRepository implements IUserRepository {
  constructor(private readonly db: DbService) {}

  async save(user: User): Promise<User> {
    const persistenceUser = UserMapper.toPersistence(user);
    await this.db.db
      .insert(users)
      .values(persistenceUser)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          username: persistenceUser.username,
          email: persistenceUser.email,
          passwordHash: persistenceUser.passwordHash,
          displayName: persistenceUser.displayName,
          bio: persistenceUser.bio,
          avatarUrl: persistenceUser.avatarUrl,
          role: persistenceUser.role,
          updatedAt: persistenceUser.updatedAt,
        },
      });
    return user;
  }

  async findById(id: string): Promise<User | null> {
    const rows = await this.db.db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);
    if (rows.length === 0) return null;
    return UserMapper.toDomain(rows[0]);
  }

  async findByEmail(email: string): Promise<User | null> {
    const rows = await this.db.db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    if (rows.length === 0) return null;
    return UserMapper.toDomain(rows[0]);
  }

  async findByUsername(username: string): Promise<User | null> {
    const rows = await this.db.db
      .select()
      .from(users)
      .where(eq(users.username, username))
      .limit(1);
    if (rows.length === 0) return null;
    return UserMapper.toDomain(rows[0]);
  }

  async saveFollow(followerId: string, followingId: string): Promise<void> {
    await this.db.db
      .insert(follows)
      .values({
        followerId,
        followingId,
        createdAt: new Date(),
      })
      .onConflictDoNothing();
  }

  async deleteFollow(followerId: string, followingId: string): Promise<void> {
    await this.db.db
      .delete(follows)
      .where(
        and(
          eq(follows.followerId, followerId),
          eq(follows.followingId, followingId),
        ),
      );
  }

  async isFollowing(followerId: string, followingId: string): Promise<boolean> {
    const rows = await this.db.db
      .select()
      .from(follows)
      .where(
        and(
          eq(follows.followerId, followerId),
          eq(follows.followingId, followingId),
        ),
      )
      .limit(1);
    return rows.length > 0;
  }

  async getFollowCounts(
    userId: string,
  ): Promise<{ followers: number; following: number }> {
    const followersResult = await this.db.db
      .select({ count: sql<number>`count(*)` })
      .from(follows)
      .where(eq(follows.followingId, userId));

    const followingResult = await this.db.db
      .select({ count: sql<number>`count(*)` })
      .from(follows)
      .where(eq(follows.followerId, userId));

    return {
      followers: Number(followersResult[0]?.count || 0),
      following: Number(followingResult[0]?.count || 0),
    };
  }

  async getFollowerIds(userId: string): Promise<string[]> {
    const rows = await this.db.db
      .select({ followerId: follows.followerId })
      .from(follows)
      .where(eq(follows.followingId, userId));
    return rows.map((r) => r.followerId);
  }
}

