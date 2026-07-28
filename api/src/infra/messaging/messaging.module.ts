import { Module } from '@nestjs/common';
import { RabbitMQModule } from '@golevelup/nestjs-rabbitmq';
import { RabbitMQEventPublisher } from './publishers/rabbitmq-event.publisher';
import { NotificationConsumer } from './consumers/notification.consumer';
import { SearchIndexConsumer } from './consumers/search-index.consumer';
import { TrendingConsumer } from './consumers/trending.consumer';
import { EVENT_PUBLISHER } from '../../domain/core/events/event-publisher.interface';
import { RealtimeModule } from '../../modules/realtime/realtime.module';

@Module({
  imports: [
    RabbitMQModule.forRootAsync({
      useFactory: () => ({
        exchanges: [
          { name: 'notifications', type: 'topic' },
          { name: 'search-indexing', type: 'topic' },
          { name: 'analytics', type: 'topic' },
          { name: 'notifications.dlx', type: 'direct' },
          { name: 'search-indexing.dlx', type: 'direct' },
          { name: 'analytics.dlx', type: 'direct' },
        ],
        uri: process.env.RABBITMQ_URI || 'amqp://eigen_user:eigen_password@localhost:5672',
        connectionInitOptions: { wait: false },
      }),
    }),
    RealtimeModule, // need to check if we can import this cleanly to get WebSocketGatewayImpl
  ],
  providers: [
    {
      provide: EVENT_PUBLISHER,
      useClass: RabbitMQEventPublisher,
    },
    // We will register consumers as providers here, but they require dependencies from other modules.
    // In a real application, they might be in feature modules. For now, we will add them here and assume
    // the necessary providers are available globally or we will import the required modules.
    // NotificationConsumer,
    // SearchIndexConsumer,
    // TrendingConsumer,
  ],
  exports: [EVENT_PUBLISHER, RabbitMQModule],
})
export class MessagingModule {}
