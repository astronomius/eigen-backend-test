import { Module } from '@nestjs/common';
import { MeilisearchSearchService } from '../../infra/services/meilisearch-search.service';
import { UserModule } from '../user/user.module';

@Module({
  imports: [UserModule],
  providers: [
    {
      provide: 'ISearchService',
      useClass: MeilisearchSearchService,
    },
  ],
  exports: ['ISearchService'],
})
export class MeilisearchModule {}
