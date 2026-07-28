import { Injectable, Logger, Inject } from '@nestjs/common';
import { RabbitSubscribe, Nack } from '@golevelup/nestjs-rabbitmq';
import type { DomainEvent } from '../../../domain/core/events/domain-event.interface';
import type { ICacheService } from '../../../application/common/ports/cache.interface';

@Injectable()
export class TrendingConsumer {
  private readonly logger = new Logger(TrendingConsumer.name);

  constructor(
    @Inject('ICacheService')
    private readonly cacheService: ICacheService,
  ) {}

  @RabbitSubscribe({
    exchange: 'analytics',
    routingKey: 'analytics.event.*',
    queue: 'analytics.trending',
    queueOptions: {
      deadLetterExchange: 'analytics.dlx',
      deadLetterRoutingKey: 'analytics.event.dead-letter',
    },
  })
  public async handleAnalyticsEvent(msg: DomainEvent<any>) {
    this.logger.log(`Handling analytics event: ${msg.eventType} - ${msg.metadata?.correlationId}`);
    try {
      switch (msg.eventType) {
        case 'analytics.event.voted':
          await this.cacheService.zincrby('trending:scores', 3, msg.payload.storyId);
          break;
        case 'analytics.event.unvoted':
          await this.cacheService.zincrby('trending:scores', -3, msg.payload.storyId);
          break;
        case 'analytics.event.viewed':
          await this.cacheService.zincrby('trending:scores', 1, msg.payload.storyId);
          break;
        case 'analytics.event.commented':
          await this.cacheService.zincrby('trending:scores', 2, msg.payload.storyId);
          break;
        default:
          this.logger.warn(`Unknown analytics event type: ${msg.eventType}`);
      }
    } catch (error) {
      this.logger.error(`Error processing analytics event`, error instanceof Error ? error.stack : 'Unknown error');
      return new Nack(false); // Send to DLQ
    }
  }
}
