import { Module } from '@nestjs/common';
import { UserController } from '@infra/http/controllers/user.controller';
import { GetProfileUseCase } from '@application/user/use-cases/get-profile.use-case';
import { UpdateProfileUseCase } from '@application/user/use-cases/update-profile.use-case';
import { ToggleFollowUseCase } from '@application/user/use-cases/toggle-follow.use-case';
import { DrizzleUserRepository } from '@infra/persistence/drizzle/repositories/drizzle-user.repository';
import { IUserRepository } from '@application/user/ports/user.repository.interface';
import { DbModule } from '@infra/persistence/drizzle/drizzle.module';

@Module({
  imports: [DbModule],
  controllers: [UserController],
  providers: [
    {
      provide: 'IUserRepository',
      useClass: DrizzleUserRepository,
    },
    {
      provide: GetProfileUseCase,
      useFactory: (userRepo: IUserRepository) => new GetProfileUseCase(userRepo),
      inject: ['IUserRepository'],
    },
    {
      provide: UpdateProfileUseCase,
      useFactory: (userRepo: IUserRepository) => new UpdateProfileUseCase(userRepo),
      inject: ['IUserRepository'],
    },
    {
      provide: ToggleFollowUseCase,
      useFactory: (userRepo: IUserRepository) => new ToggleFollowUseCase(userRepo),
      inject: ['IUserRepository'],
    },
  ],
  exports: [
    'IUserRepository',
    GetProfileUseCase,
    UpdateProfileUseCase,
    ToggleFollowUseCase,
  ],
})
export class UserModule { }
