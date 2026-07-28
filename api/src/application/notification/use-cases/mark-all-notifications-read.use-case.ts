import type { INotificationRepository } from '../../../domain/notification/repositories/notification.repository.interface';

export class MarkAllNotificationsReadUseCase {
  constructor(
    private readonly notificationRepository: INotificationRepository,
  ) {}

  async execute(userId: string): Promise<number> {
    return this.notificationRepository.markAllAsReadByUserId(userId);
  }
}
