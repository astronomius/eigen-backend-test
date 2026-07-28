import { Module } from '@nestjs/common';
import { GetNotificationsUseCase } from './use-cases/get-notifications.use-case';
import { GetUnreadNotificationCountUseCase } from './use-cases/get-unread-notification-count.use-case';
import { MarkNotificationReadUseCase } from './use-cases/mark-notification-read.use-case';
import { MarkAllNotificationsReadUseCase } from './use-cases/mark-all-notifications-read.use-case';
import { NotificationController } from '../../presentation/notification/notification.controller';
import { NOTIFICATION_REPOSITORY } from '../../domain/notification/repositories/notification.repository.interface';
import { NotificationRepositoryImpl } from '../../infra/persistence/drizzle/repositories/notification.repository.impl';
import { DbModule } from '../../infra/persistence/drizzle/drizzle.module';
import { RealtimeModule } from '../../modules/realtime/realtime.module';
import { NotificationConsumer } from '../../infra/messaging/consumers/notification.consumer';

@Module({
  imports: [DbModule, RealtimeModule],
  controllers: [NotificationController],
  providers: [
    {
      provide: NOTIFICATION_REPOSITORY,
      useClass: NotificationRepositoryImpl,
    },
    {
      provide: GetNotificationsUseCase,
      useFactory: (repo) => new GetNotificationsUseCase(repo),
      inject: [NOTIFICATION_REPOSITORY],
    },
    {
      provide: GetUnreadNotificationCountUseCase,
      useFactory: (repo) => new GetUnreadNotificationCountUseCase(repo),
      inject: [NOTIFICATION_REPOSITORY],
    },
    {
      provide: MarkNotificationReadUseCase,
      useFactory: (repo) => new MarkNotificationReadUseCase(repo),
      inject: [NOTIFICATION_REPOSITORY],
    },
    {
      provide: MarkAllNotificationsReadUseCase,
      useFactory: (repo) => new MarkAllNotificationsReadUseCase(repo),
      inject: [NOTIFICATION_REPOSITORY],
    },
    NotificationConsumer,
  ],
  exports: [
    NOTIFICATION_REPOSITORY, // Depending on if it's needed elsewhere
  ],
})
export class NotificationModule {}
