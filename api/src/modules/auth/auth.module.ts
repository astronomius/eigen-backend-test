import { Module, forwardRef } from '@nestjs/common';
import { AuthController } from '@infra/http/controllers/auth.controller';
import { RegisterUserUseCase } from '@application/user/use-cases/register-user.use-case';
import { LoginUseCase } from '@application/user/use-cases/login.use-case';
import { RefreshTokenUseCase } from '@application/user/use-cases/refresh-token.use-case';
import { LogoutUseCase } from '@application/user/use-cases/logout.use-case';
import { BcryptHashService } from '@infra/services/bcrypt-hash.service';
import { JwtTokenService } from '@infra/services/jwt-token.service';
import { UserModule } from '../user/user.module';
import { IUserRepository } from '@application/user/ports/user.repository.interface';
import { IHashService } from '@application/common/ports/hash-service.interface';
import { ITokenService } from '@application/common/ports/token-service.interface';

@Module({
  imports: [forwardRef(() => UserModule)],
  controllers: [AuthController],
  providers: [
    {
      provide: 'IHashService',
      useClass: BcryptHashService,
    },
    {
      provide: 'ITokenService',
      useClass: JwtTokenService,
    },
    {
      provide: RegisterUserUseCase,
      useFactory: (userRepo: IUserRepository, hashService: IHashService) =>
        new RegisterUserUseCase(userRepo, hashService),
      inject: ['IUserRepository', 'IHashService'],
    },
    {
      provide: LoginUseCase,
      useFactory: (
        userRepo: IUserRepository,
        hashService: IHashService,
        tokenService: ITokenService,
      ) => new LoginUseCase(userRepo, hashService, tokenService),
      inject: ['IUserRepository', 'IHashService', 'ITokenService'],
    },
    {
      provide: RefreshTokenUseCase,
      useFactory: (userRepo: IUserRepository, tokenService: ITokenService) =>
        new RefreshTokenUseCase(userRepo, tokenService),
      inject: ['IUserRepository', 'ITokenService'],
    },
    {
      provide: LogoutUseCase,
      useFactory: (tokenService: ITokenService) =>
        new LogoutUseCase(tokenService),
      inject: ['ITokenService'],
    },
  ],
  exports: ['ITokenService'],
})
export class AuthModule {}

