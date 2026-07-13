import { Module, forwardRef } from '@nestjs/common';
import { UserController } from '@infra/http/controllers/user.controller';
import { GetProfileUseCase } from '@application/user/use-cases/get-profile.use-case';
import { UpdateProfileUseCase } from '@application/user/use-cases/update-profile.use-case';
import { ToggleFollowUseCase } from '@application/user/use-cases/toggle-follow.use-case';
import { DrizzleUserRepository } from '@infra/persistence/drizzle/repositories/drizzle-user.repository';
import { IUserRepository } from '@application/user/ports/user.repository.interface';
import { DbModule } from '@infra/persistence/drizzle/drizzle.module';
import { RedisModule } from '../redis/redis.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { ICacheService } from '@application/common/ports/cache.interface';
import { IEventPublisher } from '@application/common/ports/event-publisher.interface';

@Module({
  imports: [DbModule, RedisModule, forwardRef(() => RealtimeModule)],
  controllers: [UserController],
  providers: [
    {
      provide: 'IUserRepository',
      useClass: DrizzleUserRepository,
    },
    {
      provide: GetProfileUseCase,
      useFactory: (userRepo: IUserRepository, cacheService: ICacheService) =>
        new GetProfileUseCase(userRepo, cacheService),
      inject: ['IUserRepository', 'ICacheService'],
    },
    {
      provide: UpdateProfileUseCase,
      useFactory: (userRepo: IUserRepository, cacheService: ICacheService) =>
        new UpdateProfileUseCase(userRepo, cacheService),
      inject: ['IUserRepository', 'ICacheService'],
    },
    {
      provide: ToggleFollowUseCase,
      useFactory: (
        userRepo: IUserRepository,
        cacheService: ICacheService,
        eventPublisher: IEventPublisher,
      ) => new ToggleFollowUseCase(userRepo, cacheService, eventPublisher),
      inject: ['IUserRepository', 'ICacheService', 'IEventPublisher'],
    },
  ],
  exports: [
    'IUserRepository',
    GetProfileUseCase,
    UpdateProfileUseCase,
    ToggleFollowUseCase,
  ],
})
export class UserModule {}
