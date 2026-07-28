import { Notification } from '../entities/notification.entity';

export const NOTIFICATION_REPOSITORY = Symbol('INotificationRepository');

export interface INotificationRepository {
  save(notification: Notification): Promise<void>;
  saveBulk(notifications: Notification[]): Promise<void>;
  findById(id: string): Promise<Notification | null>;
  findPaginatedByUserId(userId: string, page: number, limit: number): Promise<{ data: Notification[]; total: number }>;
  countUnreadByUserId(userId: string): Promise<number>;
  markAllAsReadByUserId(userId: string): Promise<number>;
  update(notification: Notification): Promise<void>;
}
