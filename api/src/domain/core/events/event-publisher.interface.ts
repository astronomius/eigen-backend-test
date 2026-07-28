import { DomainEvent } from './domain-event.interface';

export const EVENT_PUBLISHER = Symbol('IEventPublisher');

export interface IEventPublisher {
  /**
   * Publishes an event to the configured message broker (RabbitMQ).
   * @param exchange The target exchange (e.g., 'notifications', 'search-indexing', 'analytics')
   * @param routingKey The specific routing key (e.g., 'notification.chapter.published')
   * @param event The wrapped domain event
   */
  publish<T>(exchange: string, routingKey: string, event: DomainEvent<T>): Promise<void>;
}
