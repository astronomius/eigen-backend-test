import type { INotificationRepository } from '../../../domain/notification/repositories/notification.repository.interface';

export class GetUnreadNotificationCountUseCase {
  constructor(
    private readonly notificationRepository: INotificationRepository,
  ) {}

  async execute(userId: string): Promise<number> {
    return this.notificationRepository.countUnreadByUserId(userId);
  }
}
