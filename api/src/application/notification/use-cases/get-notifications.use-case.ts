import type { INotificationRepository } from '../../../domain/notification/repositories/notification.repository.interface';
import { NotificationDto } from '../dtos/notification.dto';

export class GetNotificationsUseCase {
  constructor(
    private readonly notificationRepository: INotificationRepository,
  ) {}

  async execute(userId: string, page: number = 1, limit: number = 20): Promise<{ data: NotificationDto[]; total: number }> {
    const { data, total } = await this.notificationRepository.findPaginatedByUserId(userId, page, limit);
    return {
      data: data.map(n => ({
        id: n.id,
        userId: n.userId,
        type: n.type,
        title: n.title,
        body: n.body,
        referenceId: n.referenceId,
        referenceType: n.referenceType,
        isRead: n.isRead,
        createdAt: n.createdAt,
      })),
      total,
    };
  }
}
