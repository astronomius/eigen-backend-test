import { Injectable, Logger } from '@nestjs/common';
import { AmqpConnection } from '@golevelup/nestjs-rabbitmq';
import { IEventPublisher } from '../../../domain/core/events/event-publisher.interface';
import { DomainEvent } from '../../../domain/core/events/domain-event.interface';

@Injectable()
export class RabbitMQEventPublisher implements IEventPublisher {
  private readonly logger = new Logger(RabbitMQEventPublisher.name);

  constructor(private readonly amqpConnection: AmqpConnection) {}

  async publish<T>(
    exchange: string,
    routingKey: string,
    event: DomainEvent<T>,
  ): Promise<void> {
    try {
      await Promise.race([
        this.amqpConnection.publish(exchange, routingKey, event),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('RabbitMQ publish timeout')), 1000)
        ),
      ]);
      this.logger.log(
        `Event published to exchange "${exchange}" with routing key "${routingKey}"`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to publish event to exchange "${exchange}" with routing key "${routingKey}"`,
        error instanceof Error ? error.stack : 'Unknown error',
      );
      // Depending on requirements, we could rethrow the error here so the use case knows
      // the event failed to publish. For now, we will log it.
    }
  }
}
