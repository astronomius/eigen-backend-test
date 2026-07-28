import { Module } from '@nestjs/common';
import { MeilisearchSearchService } from '../../infra/services/meilisearch-search.service';
import { UserModule } from '../user/user.module';
import { SearchIndexConsumer } from '../../infra/messaging/consumers/search-index.consumer';

@Module({
  imports: [UserModule],
  providers: [
    {
      provide: 'ISearchService',
      useClass: MeilisearchSearchService,
    },
    SearchIndexConsumer,
  ],
  exports: ['ISearchService'],
})
export class MeilisearchModule {}
