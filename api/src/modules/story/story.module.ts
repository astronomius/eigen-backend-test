import { Module, forwardRef } from '@nestjs/common';
import { StoryController } from '@infra/http/controllers/story.controller';
import { CreateStoryUseCase } from '@application/story/use-cases/create-story.use-case';
import { UpdateStoryUseCase } from '@application/story/use-cases/update-story.use-case';
import { DeleteStoryUseCase } from '@application/story/use-cases/delete-story.use-case';
import { BrowseStoriesUseCase } from '@application/story/use-cases/browse-stories.use-case';
import { GetStoryDetailUseCase } from '@application/story/use-cases/get-story-detail.use-case';
import { AddChapterUseCase } from '@application/story/use-cases/add-chapter.use-case';
import { EditChapterUseCase } from '@application/story/use-cases/edit-chapter.use-case';
import { PublishChapterUseCase } from '@application/story/use-cases/publish-chapter.use-case';
import { ReadChapterUseCase } from '@application/story/use-cases/read-chapter.use-case';
import { ListChaptersUseCase } from '@application/story/use-cases/list-chapters.use-case';
import { GetTrendingStoriesUseCase } from '@application/story/use-cases/get-trending-stories.use-case';
import { DrizzleStoryRepository } from '@infra/persistence/drizzle/repositories/drizzle-story.repository';
import { DrizzleChapterRepository } from '@infra/persistence/drizzle/repositories/drizzle-chapter.repository';
import { UserModule } from '../user/user.module';
import { DbModule } from '@infra/persistence/drizzle/drizzle.module';
import { SocialModule } from '../social/social.module';
import { MeilisearchModule } from '../meilisearch/meilisearch.module';
import { RedisModule } from '../redis/redis.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { AuthModule } from '../auth/auth.module';

// Interface types
import { IStoryRepository } from '@application/story/ports/story.repository.interface';
import { IChapterRepository } from '@application/story/ports/chapter.repository.interface';
import { IUserRepository } from '@application/user/ports/user.repository.interface';
import { IVoteRepository } from '@application/vote/ports/vote.repository.interface';
import { IReadingListRepository } from '@application/reading-list/ports/reading-list.repository.interface';
import { IReadingProgressRepository } from '@application/reading-progress/ports/reading-progress.repository.interface';
import { ICacheService } from '@application/common/ports/cache.interface';
import { IEventPublisher, EVENT_PUBLISHER } from '@domain/core/events/event-publisher.interface';
import { MessagingModule } from '@infra/messaging/messaging.module';

@Module({
  imports: [
    UserModule,
    DbModule,
    MeilisearchModule,
    RedisModule,
    RealtimeModule,
    AuthModule,
    MessagingModule,
    forwardRef(() => SocialModule),
  ],
  controllers: [StoryController],
  providers: [
    {
      provide: 'IStoryRepository',
      useClass: DrizzleStoryRepository,
    },
    {
      provide: 'IChapterRepository',
      useClass: DrizzleChapterRepository,
    },
    {
      provide: CreateStoryUseCase,
      useFactory: (
        storyRepo: IStoryRepository,
        userRepo: IUserRepository,
        eventPublisher: IEventPublisher,
      ) => new CreateStoryUseCase(storyRepo, userRepo, eventPublisher),
      inject: ['IStoryRepository', 'IUserRepository', EVENT_PUBLISHER],
    },
    {
      provide: UpdateStoryUseCase,
      useFactory: (
        storyRepo: IStoryRepository,
        eventPublisher: IEventPublisher,
        cacheService: ICacheService,
      ) => new UpdateStoryUseCase(storyRepo, eventPublisher, cacheService),
      inject: ['IStoryRepository', EVENT_PUBLISHER, 'ICacheService'],
    },
    {
      provide: DeleteStoryUseCase,
      useFactory: (
        storyRepo: IStoryRepository,
        eventPublisher: IEventPublisher,
        cacheService: ICacheService,
      ) => new DeleteStoryUseCase(storyRepo, eventPublisher, cacheService),
      inject: ['IStoryRepository', EVENT_PUBLISHER, 'ICacheService'],
    },
    {
      provide: BrowseStoriesUseCase,
      useFactory: (storyRepo: IStoryRepository) =>
        new BrowseStoriesUseCase(storyRepo),
      inject: ['IStoryRepository'],
    },
    {
      provide: GetStoryDetailUseCase,
      useFactory: (
        storyRepo: IStoryRepository,
        chapterRepo: IChapterRepository,
        voteRepo: IVoteRepository,
        readingListRepo: IReadingListRepository,
        cacheService: ICacheService,
      ) =>
        new GetStoryDetailUseCase(
          storyRepo,
          chapterRepo,
          voteRepo,
          readingListRepo,
          cacheService,
        ),
      inject: [
        'IStoryRepository',
        'IChapterRepository',
        'IVoteRepository',
        'IReadingListRepository',
        'ICacheService',
      ],
    },
    {
      provide: ListChaptersUseCase,
      useFactory: (
        storyRepo: IStoryRepository,
        chapterRepo: IChapterRepository,
      ) => new ListChaptersUseCase(storyRepo, chapterRepo),
      inject: ['IStoryRepository', 'IChapterRepository'],
    },
    {
      provide: GetTrendingStoriesUseCase,
      useFactory: (storyRepo: IStoryRepository, cacheService: ICacheService) =>
        new GetTrendingStoriesUseCase(storyRepo, cacheService),
      inject: ['IStoryRepository', 'ICacheService'],
    },
    {
      provide: AddChapterUseCase,
      useFactory: (
        storyRepo: IStoryRepository,
        chapterRepo: IChapterRepository,
        cacheService: ICacheService,
      ) => new AddChapterUseCase(storyRepo, chapterRepo, cacheService),
      inject: ['IStoryRepository', 'IChapterRepository', 'ICacheService'],
    },
    {
      provide: EditChapterUseCase,
      useFactory: (
        storyRepo: IStoryRepository,
        chapterRepo: IChapterRepository,
        cacheService: ICacheService,
      ) => new EditChapterUseCase(storyRepo, chapterRepo, cacheService),
      inject: ['IStoryRepository', 'IChapterRepository', 'ICacheService'],
    },
    {
      provide: PublishChapterUseCase,
      useFactory: (
        storyRepo: IStoryRepository,
        chapterRepo: IChapterRepository,
        userRepo: IUserRepository,
        cacheService: ICacheService,
        eventPublisher: IEventPublisher,
      ) =>
        new PublishChapterUseCase(
          storyRepo,
          chapterRepo,
          userRepo,
          cacheService,
          eventPublisher,
        ),
      inject: [
        'IStoryRepository',
        'IChapterRepository',
        'IUserRepository',
        'ICacheService',
        EVENT_PUBLISHER,
      ],
    },
    {
      provide: ReadChapterUseCase,
      useFactory: (
        storyRepo: IStoryRepository,
        chapterRepo: IChapterRepository,
        progressRepo: IReadingProgressRepository,
        eventPublisher: IEventPublisher,
      ) => new ReadChapterUseCase(storyRepo, chapterRepo, progressRepo, eventPublisher),
      inject: [
        'IStoryRepository',
        'IChapterRepository',
        'IReadingProgressRepository',
        EVENT_PUBLISHER,
      ],
    },
  ],
  exports: ['IStoryRepository', 'IChapterRepository'],
})
export class StoryModule {}
