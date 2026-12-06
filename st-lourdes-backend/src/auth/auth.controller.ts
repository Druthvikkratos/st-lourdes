import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ConfigService } from '@nestjs/config';
import type { CookieOptions, Response } from 'express';
import { Throttle } from '@nestjs/throttler';
import { RegisterDto } from './dto/register.dto';

export const AUTH_COOKIE = 'stl_token';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly config: ConfigService,
  ) {}

  private cookieOptions(): CookieOptions {
    return {
      httpOnly: true, // JavaScript can never read this cookie
      secure: this.config.get('NODE_ENV') === 'production', // HTTPS only in prod
      sameSite: 'lax', // blocks cross-site POST/PATCH/DELETE (CSRF)
      path: '/',
    };
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('login')
  @HttpCode(200)
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { accessToken, user } = await this.authService.login(dto);
    res.cookie(AUTH_COOKIE, accessToken, {
      ...this.cookieOptions(),
      maxAge: 24 * 60 * 60 * 1000,
    });
    return { user };
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('register')
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { accessToken, user } =
      await this.authService.registerPublicUser(dto);
    res.cookie(AUTH_COOKIE, accessToken, {
      ...this.cookieOptions(),
      maxAge: 24 * 60 * 60 * 1000,
    });
    return { user };
  }

  @Post('logout')
  @HttpCode(200)
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(AUTH_COOKIE, this.cookieOptions());
    return { message: 'Logged out' };
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  getProfile(@CurrentUser() user: any) {
    return user;
  }
}
