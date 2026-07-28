import { Injectable, Inject } from '@nestjs/common';
import { INotificationRepository } from '../../../../domain/notification/repositories/notification.repository.interface';
import { Notification } from '../../../../domain/notification/entities/notification.entity';
import { DbService } from '../drizzle.service';
import { notifications } from '../schema';
import { eq, desc, and, count } from 'drizzle-orm';

@Injectable()
export class NotificationRepositoryImpl implements INotificationRepository {
  constructor(private readonly dbService: DbService) {}

  async save(notification: Notification): Promise<void> {
    await this.dbService.db.insert(notifications).values({
      id: notification.id,
      userId: notification.userId,
      type: notification.type,
      title: notification.title,
      body: notification.body,
      referenceId: notification.referenceId,
      referenceType: notification.referenceType,
      isRead: notification.isRead,
      createdAt: notification.createdAt,
    });
  }

  async saveBulk(notificationsList: Notification[]): Promise<void> {
    if (notificationsList.length === 0) return;
    const values = notificationsList.map(n => ({
      id: n.id,
      userId: n.userId,
      type: n.type,
      title: n.title,
      body: n.body,
      referenceId: n.referenceId,
      referenceType: n.referenceType,
      isRead: n.isRead,
      createdAt: n.createdAt,
    }));
    await this.dbService.db.insert(notifications).values(values);
  }

  async findById(id: string): Promise<Notification | null> {
    const [record] = await this.dbService.db
      .select()
      .from(notifications)
      .where(eq(notifications.id, id));

    if (!record) return null;

    return Notification.reconstruct({
      id: record.id,
      userId: record.userId,
      type: record.type,
      title: record.title,
      body: record.body,
      referenceId: record.referenceId,
      referenceType: record.referenceType,
      isRead: record.isRead,
      createdAt: record.createdAt,
    });
  }

  async findPaginatedByUserId(
    userId: string,
    page: number,
    limit: number,
  ): Promise<{ data: Notification[]; total: number }> {
    const offset = (page - 1) * limit;

    const [totalRecord] = await this.dbService.db
      .select({ count: count() })
      .from(notifications)
      .where(eq(notifications.userId, userId));

    const records = await this.dbService.db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt))
      .limit(limit)
      .offset(offset);

    const data = records.map((record) =>
      Notification.reconstruct({
        id: record.id,
        userId: record.userId,
        type: record.type,
        title: record.title,
        body: record.body,
        referenceId: record.referenceId,
        referenceType: record.referenceType,
        isRead: record.isRead,
        createdAt: record.createdAt,
      }),
    );

    return {
      data,
      total: Number(totalRecord.count),
    };
  }

  async countUnreadByUserId(userId: string): Promise<number> {
    const [record] = await this.dbService.db
      .select({ count: count() })
      .from(notifications)
      .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));

    return Number(record.count);
  }

  async markAllAsReadByUserId(userId: string): Promise<number> {
    const result = await this.dbService.db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)))
      .returning({ id: notifications.id });

    return result.length;
  }

  async update(notification: Notification): Promise<void> {
    await this.dbService.db
      .update(notifications)
      .set({
        isRead: notification.isRead,
      })
      .where(eq(notifications.id, notification.id));
  }
}
