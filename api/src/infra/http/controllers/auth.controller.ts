import {
  Controller,
  Post,
  Body,
  UseGuards,
  Req,
  HttpCode,
  HttpStatus,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { RegisterUserUseCase } from '@application/user/use-cases/register-user.use-case';
import { LoginUseCase } from '@application/user/use-cases/login.use-case';
import { RefreshTokenUseCase } from '@application/user/use-cases/refresh-token.use-case';
import { LogoutUseCase } from '@application/user/use-cases/logout.use-case';
import { RegisterUserDto, LoginDto, RefreshTokenDto } from '../dto/auth.dto';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RateLimit } from '../../security/rate-limit.decorator';


@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly registerUserUseCase: RegisterUserUseCase,
    private readonly loginUseCase: LoginUseCase,
    private readonly refreshTokenUseCase: RefreshTokenUseCase,
    private readonly logoutUseCase: LogoutUseCase,
  ) {}

  @Post('register')
  @RateLimit({ tier: 'AUTH' })
  @ApiOperation({ summary: 'Register a new user account' })
  @ApiResponse({ status: 201, description: 'User successfully registered' })
  @ApiResponse({ status: 409, description: 'Username or email already exists' })
  async register(@Body() dto: RegisterUserDto) {
    try {
      const user = await this.registerUserUseCase.execute(dto);
      return {
        id: user.id,
        username: user.username,
        email: user.email,
        displayName: user.displayName,
        bio: user.bio,
        avatarUrl: user.avatarUrl,
        role: user.role,
        createdAt: user.createdAt,
      };
    } catch (error: any) {
      if (
        error.message.includes('already registered') ||
        error.message.includes('already taken')
      ) {
        throw new ConflictException(error.message);
      }
      throw new BadRequestException(error.message);
    }
  }

  @Post('login')
  @RateLimit({ tier: 'AUTH' })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Log in with email and password' })
  @ApiResponse({ status: 200, description: 'Login successful' })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  async login(@Body() dto: LoginDto) {
    try {
      const result = await this.loginUseCase.execute(dto);
      return {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
        user: {
          id: result.user.id,
          username: result.user.username,
          email: result.user.email,
          displayName: result.user.displayName,
          bio: result.user.bio,
          avatarUrl: result.user.avatarUrl,
          role: result.user.role,
        },
      };
    } catch (error: any) {
      throw new UnauthorizedException(error.message);
    }
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Silent token refresh using refresh token' })
  @ApiResponse({ status: 200, description: 'Tokens successfully refreshed' })
  @ApiResponse({ status: 401, description: 'Invalid refresh token' })
  async refresh(@Body() dto: RefreshTokenDto) {
    try {
      return await this.refreshTokenUseCase.execute(dto);
    } catch (error: any) {
      throw new UnauthorizedException(error.message);
    }
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Log out and invalidate refresh token' })
  @ApiResponse({ status: 200, description: 'Logout successful' })
  async logout(@Req() req: any, @Body('refreshToken') refreshToken: string) {
    try {
      if (!refreshToken) {
        throw new BadRequestException(
          'Refresh token is required in the request body',
        );
      }
      await this.logoutUseCase.execute({
        userId: req.user.id,
        refreshToken,
      });
      return { message: 'Logged out successfully' };
    } catch (error: any) {
      throw new BadRequestException(error.message);
    }
  }
}
