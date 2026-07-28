import { Module, forwardRef } from '@nestjs/common';
import { CommentController } from '@infra/http/controllers/comment.controller';
import { VoteController } from '@infra/http/controllers/vote.controller';
import { ReadingListController } from '@infra/http/controllers/reading-list.controller';
import { ReadingProgressController } from '@infra/http/controllers/reading-progress.controller';
import { DbModule } from '@infra/persistence/drizzle/drizzle.module';
import { UserModule } from '../user/user.module';
import { StoryModule } from '../story/story.module';
import { MeilisearchModule } from '../meilisearch/meilisearch.module';
import { RedisModule } from '../redis/redis.module';
import { RealtimeModule } from '../realtime/realtime.module';

// Repositories
import { DrizzleCommentRepository } from '@infra/persistence/drizzle/repositories/drizzle-comment.repository';
import { DrizzleVoteRepository } from '@infra/persistence/drizzle/repositories/drizzle-vote.repository';
import { DrizzleReadingListRepository } from '@infra/persistence/drizzle/repositories/drizzle-reading-list.repository';
import { DrizzleReadingProgressRepository } from '@infra/persistence/drizzle/repositories/drizzle-reading-progress.repository';

// Interface types
import { ICommentRepository } from '@application/comment/ports/comment.repository.interface';
import { IVoteRepository } from '@application/vote/ports/vote.repository.interface';
import { IReadingListRepository } from '@application/reading-list/ports/reading-list.repository.interface';
import { IReadingProgressRepository } from '@application/reading-progress/ports/reading-progress.repository.interface';
import { IStoryRepository } from '@application/story/ports/story.repository.interface';
import { IChapterRepository } from '@application/story/ports/chapter.repository.interface';
import { IUserRepository } from '@application/user/ports/user.repository.interface';
import { ISearchService } from '@application/story/ports/story-search.interface';
import { ICacheService } from '@application/common/ports/cache.interface';
import { IEventPublisher, EVENT_PUBLISHER } from '@domain/core/events/event-publisher.interface';
import { MessagingModule } from '@infra/messaging/messaging.module';

// Use Cases
import { CreateCommentUseCase } from '@application/comment/use-cases/create-comment.use-case';
import { EditCommentUseCase } from '@application/comment/use-cases/edit-comment.use-case';
import { DeleteCommentUseCase } from '@application/comment/use-cases/delete-comment.use-case';
import { GetChapterCommentsUseCase } from '@application/comment/use-cases/get-chapter-comments.use-case';

import { CastVoteUseCase } from '@application/vote/use-cases/cast-vote.use-case';
import { RemoveVoteUseCase } from '@application/vote/use-cases/remove-vote.use-case';

import { CreateReadingListUseCase } from '@application/reading-list/use-cases/create-reading-list.use-case';
import { AddStoryToReadingListUseCase } from '@application/reading-list/use-cases/add-story-to-reading-list.use-case';
import { RemoveStoryFromReadingListUseCase } from '@application/reading-list/use-cases/remove-story-from-reading-list.use-case';
import { UpdateReadingListVisibilityUseCase } from '@application/reading-list/use-cases/update-reading-list-visibility.use-case';
import { DeleteReadingListUseCase } from '@application/reading-list/use-cases/delete-reading-list.use-case';
import { GetUserReadingListsUseCase } from '@application/reading-list/use-cases/get-user-reading-lists.use-case';

import { TrackReadingProgressUseCase } from '@application/reading-progress/use-cases/track-reading-progress.use-case';
import { GetContinueReadingUseCase } from '@application/reading-progress/use-cases/get-continue-reading.use-case';
import { GetStoryReadingProgressUseCase } from '@application/reading-progress/use-cases/get-story-reading-progress.use-case';

@Module({
  imports: [
    UserModule,
    DbModule,
    MeilisearchModule,
    RedisModule,
    RealtimeModule,
    MessagingModule,
    forwardRef(() => StoryModule),
  ],
  controllers: [
    CommentController,
    VoteController,
    ReadingListController,
    ReadingProgressController,
  ],
  providers: [
    {
      provide: 'ICommentRepository',
      useClass: DrizzleCommentRepository,
    },
    {
      provide: 'IVoteRepository',
      useClass: DrizzleVoteRepository,
    },
    {
      provide: 'IReadingListRepository',
      useClass: DrizzleReadingListRepository,
    },
    {
      provide: 'IReadingProgressRepository',
      useClass: DrizzleReadingProgressRepository,
    },
    {
      provide: CreateCommentUseCase,
      useFactory: (
        commentRepo: ICommentRepository,
        storyRepo: IStoryRepository,
        chapterRepo: IChapterRepository,
        userRepo: IUserRepository,
        eventPublisher: IEventPublisher,
      ) => new CreateCommentUseCase(commentRepo, storyRepo, chapterRepo, userRepo, eventPublisher),
      inject: [
        'ICommentRepository',
        'IStoryRepository',
        'IChapterRepository',
        'IUserRepository',
        EVENT_PUBLISHER,
      ],
    },
    {
      provide: EditCommentUseCase,
      useFactory: (commentRepo: ICommentRepository) =>
        new EditCommentUseCase(commentRepo),
      inject: ['ICommentRepository'],
    },
    {
      provide: DeleteCommentUseCase,
      useFactory: (commentRepo: ICommentRepository) =>
        new DeleteCommentUseCase(commentRepo),
      inject: ['ICommentRepository'],
    },
    {
      provide: GetChapterCommentsUseCase,
      useFactory: (
        commentRepo: ICommentRepository,
        storyRepo: IStoryRepository,
        chapterRepo: IChapterRepository,
      ) => new GetChapterCommentsUseCase(commentRepo, storyRepo, chapterRepo),
      inject: ['ICommentRepository', 'IStoryRepository', 'IChapterRepository'],
    },
    {
      provide: CastVoteUseCase,
      useFactory: (
        voteRepo: IVoteRepository,
        storyRepo: IStoryRepository,
        userRepo: IUserRepository,
        cacheService: ICacheService,
        eventPublisher: IEventPublisher,
      ) =>
        new CastVoteUseCase(
          voteRepo,
          storyRepo,
          userRepo,
          cacheService,
          eventPublisher,
        ),
      inject: [
        'IVoteRepository',
        'IStoryRepository',
        'IUserRepository',
        'ICacheService',
        EVENT_PUBLISHER,
      ],
    },
    {
      provide: RemoveVoteUseCase,
      useFactory: (
        voteRepo: IVoteRepository,
        storyRepo: IStoryRepository,
        cacheService: ICacheService,
        eventPublisher: IEventPublisher,
      ) =>
        new RemoveVoteUseCase(
          voteRepo,
          storyRepo,
          cacheService,
          eventPublisher,
        ),
      inject: [
        'IVoteRepository',
        'IStoryRepository',
        'ICacheService',
        EVENT_PUBLISHER,
      ],
    },
    {
      provide: CreateReadingListUseCase,
      useFactory: (readingListRepo: IReadingListRepository) =>
        new CreateReadingListUseCase(readingListRepo),
      inject: ['IReadingListRepository'],
    },
    {
      provide: AddStoryToReadingListUseCase,
      useFactory: (
        readingListRepo: IReadingListRepository,
        storyRepo: IStoryRepository,
      ) => new AddStoryToReadingListUseCase(readingListRepo, storyRepo),
      inject: ['IReadingListRepository', 'IStoryRepository'],
    },
    {
      provide: RemoveStoryFromReadingListUseCase,
      useFactory: (readingListRepo: IReadingListRepository) =>
        new RemoveStoryFromReadingListUseCase(readingListRepo),
      inject: ['IReadingListRepository'],
    },
    {
      provide: UpdateReadingListVisibilityUseCase,
      useFactory: (readingListRepo: IReadingListRepository) =>
        new UpdateReadingListVisibilityUseCase(readingListRepo),
      inject: ['IReadingListRepository'],
    },
    {
      provide: DeleteReadingListUseCase,
      useFactory: (readingListRepo: IReadingListRepository) =>
        new DeleteReadingListUseCase(readingListRepo),
      inject: ['IReadingListRepository'],
    },
    {
      provide: GetUserReadingListsUseCase,
      useFactory: (readingListRepo: IReadingListRepository) =>
        new GetUserReadingListsUseCase(readingListRepo),
      inject: ['IReadingListRepository'],
    },
    {
      provide: TrackReadingProgressUseCase,
      useFactory: (progressRepo: IReadingProgressRepository) =>
        new TrackReadingProgressUseCase(progressRepo),
      inject: ['IReadingProgressRepository'],
    },
    {
      provide: GetContinueReadingUseCase,
      useFactory: (progressRepo: IReadingProgressRepository) =>
        new GetContinueReadingUseCase(progressRepo),
      inject: ['IReadingProgressRepository'],
    },
    {
      provide: GetStoryReadingProgressUseCase,
      useFactory: (progressRepo: IReadingProgressRepository) =>
        new GetStoryReadingProgressUseCase(progressRepo),
      inject: ['IReadingProgressRepository'],
    },
  ],
  exports: [
    'ICommentRepository',
    'IVoteRepository',
    'IReadingListRepository',
    'IReadingProgressRepository',
  ],
})
export class SocialModule {}
