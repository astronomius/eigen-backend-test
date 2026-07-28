import type { INotificationRepository } from '../../../domain/notification/repositories/notification.repository.interface';

export class MarkNotificationReadUseCase {
  constructor(
    private readonly notificationRepository: INotificationRepository,
  ) {}

  async execute(userId: string, notificationId: string): Promise<void> {
    const notification = await this.notificationRepository.findById(notificationId);
    
    if (!notification || notification.userId !== userId) {
      throw new Error('Notification not found');
    }

    notification.markAsRead();
    await this.notificationRepository.update(notification);
  }
}
