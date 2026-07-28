import { Injectable, Logger, Inject } from '@nestjs/common';
import { RabbitSubscribe, Nack } from '@golevelup/nestjs-rabbitmq';
import type { DomainEvent } from '../../../domain/core/events/domain-event.interface';
import type { ISearchService } from '../../../application/story/ports/story-search.interface';
import { Story } from '../../../domain/story/story.entity';

@Injectable()
export class SearchIndexConsumer {
  private readonly logger = new Logger(SearchIndexConsumer.name);

  constructor(
    @Inject('ISearchService')
    private readonly searchService: ISearchService,
  ) {}

  @RabbitSubscribe({
    exchange: 'search-indexing',
    routingKey: 'search.story.*',
    queue: 'search.story-sync',
    queueOptions: {
      deadLetterExchange: 'search-indexing.dlx',
      deadLetterRoutingKey: 'search.story.dead-letter',
    },
  })
  public async handleStorySync(msg: DomainEvent<any>) {
    this.logger.log(`Handling search index event: ${msg.eventType} - ${msg.metadata?.correlationId}`);
    
    let attempt = 0;
    const maxAttempts = 3;

    while (attempt < maxAttempts) {
      try {
        switch (msg.eventType) {
          case 'search.story.created':
          case 'search.story.updated': {
            if (msg.eventType === 'search.story.created') {
              await this.searchService.indexStory(msg.payload as unknown as Story);
            } else {
              await this.searchService.updateStory(msg.payload as unknown as Story);
            }
            break;
          }
          case 'search.story.deleted': {
            const { id } = msg.payload;
            await this.searchService.deleteStory(id);
            break;
          }
          default:
            this.logger.warn(`Unknown search index event type: ${msg.eventType}`);
        }
        return; // Success, implicit Ack
      } catch (error) {
        attempt++;
        this.logger.error(`Error syncing to Meilisearch (attempt ${attempt}/${maxAttempts})`, error instanceof Error ? error.stack : 'Unknown error');
        if (attempt >= maxAttempts) {
          return new Nack(false); // Send to DLQ
        }
        // Exponential backoff
        const delay = Math.pow(2, attempt) * 1000;
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }
}
