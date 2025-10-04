import {
  Controller,
  Post,
  Body,
  UseGuards,
  Req,
  Get,
  HttpCode,
  HttpStatus,
  Res,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { LocalAuthGuard } from './guards/local-auth.guard';
import { AuthenticatedGuard } from './guards/authenticated.guard';
import { AuthGuard } from '@nestjs/passport';
import type { Request, Response } from 'express';
import { User } from '../users/entities/user.entity';
import type { AuthResponse } from './types/auth-response.interface';
import type { VerificationResponse } from './types/verification.interface';
import type { LoginResponse } from './types/auth-response.interface';
import type { ProfileResponse } from './types/auth-response.interface';
import type { LogoutResponse } from './types/logout-response.interface';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  async register(@Body() registerDto: RegisterDto): Promise<AuthResponse> {
    return this.authService.register(registerDto);
  }

  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  async verifyEmail(
    @Body() verifyEmailDto: VerifyEmailDto,
  ): Promise<VerificationResponse> {
    return this.authService.verifyEmail(verifyEmailDto);
  }

  @UseGuards(LocalAuthGuard)
  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Req() req: Request): LoginResponse {
    return this.authService.login(req.user as User);
  }

  @Get('google')
  @UseGuards(AuthGuard('google'))
  googleAuth(@Req() req: Request): void {
    void req;
  }

  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  googleAuthRedirect(@Req() req: Request, @Res() res: Response): void {
    const user = req.user as User;

    req.login(user, (err) => {
      if (err) {
        return res.redirect(`${process.env.FRONTEND_URL}/auth/error`);
      }
      return res.redirect(`${process.env.FRONTEND_URL}/auth/success`);
    });
  }

  @UseGuards(AuthenticatedGuard)
  @Get('profile')
  getProfile(@Req() req: Request): ProfileResponse {
    const user = req.user as User;
    const { password, verificationToken, verificationTokenExpiry, ...result } =
      user;
    void password;
    void verificationToken;
    void verificationTokenExpiry;
    return result;
  }

  @UseGuards(AuthenticatedGuard)
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  logout(@Req() req: Request): LogoutResponse {
    req.logout((err) => {
      if (err) {
        return { message: 'Logout failed' };
      }
    });
    req.session.destroy((err) => {
      if (err) {
        return { message: 'Session destruction failed' };
      }
    });
    return { message: 'Logged out successfully' };
  }
}
