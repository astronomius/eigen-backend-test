import { Module } from '@nestjs/common';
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
import { DrizzleStoryRepository } from '@infra/persistence/drizzle/repositories/drizzle-story.repository';
import { DrizzleChapterRepository } from '@infra/persistence/drizzle/repositories/drizzle-chapter.repository';
import { UserModule } from '../user/user.module';
import { DbModule } from '@infra/persistence/drizzle/drizzle.module';
import { IStoryRepository } from '@application/story/ports/story.repository.interface';
import { IChapterRepository } from '@application/story/ports/chapter.repository.interface';
import { IUserRepository } from '@application/user/ports/user.repository.interface';

@Module({
  imports: [UserModule, DbModule],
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
      useFactory: (storyRepo: IStoryRepository, userRepo: IUserRepository) =>
        new CreateStoryUseCase(storyRepo, userRepo),
      inject: ['IStoryRepository', 'IUserRepository'],
    },
    {
      provide: UpdateStoryUseCase,
      useFactory: (storyRepo: IStoryRepository) =>
        new UpdateStoryUseCase(storyRepo),
      inject: ['IStoryRepository'],
    },
    {
      provide: DeleteStoryUseCase,
      useFactory: (storyRepo: IStoryRepository) =>
        new DeleteStoryUseCase(storyRepo),
      inject: ['IStoryRepository'],
    },
    {
      provide: BrowseStoriesUseCase,
      useFactory: (storyRepo: IStoryRepository) =>
        new BrowseStoriesUseCase(storyRepo),
      inject: ['IStoryRepository'],
    },
    {
      provide: GetStoryDetailUseCase,
      useFactory: (storyRepo: IStoryRepository, chapterRepo: IChapterRepository) =>
        new GetStoryDetailUseCase(storyRepo, chapterRepo),
      inject: ['IStoryRepository', 'IChapterRepository'],
    },
    {
      provide: AddChapterUseCase,
      useFactory: (storyRepo: IStoryRepository, chapterRepo: IChapterRepository) =>
        new AddChapterUseCase(storyRepo, chapterRepo),
      inject: ['IStoryRepository', 'IChapterRepository'],
    },
    {
      provide: EditChapterUseCase,
      useFactory: (storyRepo: IStoryRepository, chapterRepo: IChapterRepository) =>
        new EditChapterUseCase(storyRepo, chapterRepo),
      inject: ['IStoryRepository', 'IChapterRepository'],
    },
    {
      provide: PublishChapterUseCase,
      useFactory: (storyRepo: IStoryRepository, chapterRepo: IChapterRepository) =>
        new PublishChapterUseCase(storyRepo, chapterRepo),
      inject: ['IStoryRepository', 'IChapterRepository'],
    },
    {
      provide: ReadChapterUseCase,
      useFactory: (storyRepo: IStoryRepository, chapterRepo: IChapterRepository) =>
        new ReadChapterUseCase(storyRepo, chapterRepo),
      inject: ['IStoryRepository', 'IChapterRepository'],
    },
  ],
})
export class StoryModule { }
