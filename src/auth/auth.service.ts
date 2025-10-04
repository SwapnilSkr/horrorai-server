import {
  Injectable,
  ConflictException,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { EmailService } from '../email/email.service';
import { RegisterDto } from './dto/register.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { User } from '../users/entities/user.entity';
import type { AuthResponse } from './types/auth-response.interface';
import type { VerificationResponse } from './types/verification.interface';
import type { LoginResponse } from './types/auth-response.interface';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly emailService: EmailService,
  ) {}

  async register(registerDto: RegisterDto): Promise<AuthResponse> {
    const existingUser = await this.usersService.findByEmail(registerDto.email);

    if (existingUser) {
      throw new ConflictException('Email already exists');
    }

    const user = await this.usersService.create(
      registerDto.email,
      registerDto.password,
    );

    await this.emailService.sendVerificationEmail(
      user.email,
      user.verificationToken,
    );

    const { password, ...result } = user;
    void password;
    return {
      message:
        'Registration successful. Please check your email for verification link.',
      user: result,
    };
  }

  async verifyEmail(
    verifyEmailDto: VerifyEmailDto,
  ): Promise<VerificationResponse> {
    const user = await this.usersService.findByVerificationToken(
      verifyEmailDto.token,
    );

    if (!user) {
      throw new BadRequestException('Invalid or expired verification token');
    }

    await this.usersService.verifyUser(user.id);
    return { message: 'Email verified successfully' };
  }

  async validateUser(email: string, password: string): Promise<User | null> {
    const user = await this.usersService.findByEmail(email);

    if (!user) {
      return null;
    }

    if (!user.verified) {
      throw new UnauthorizedException(
        'Please verify your email before logging in',
      );
    }

    if (!user.password) {
      throw new UnauthorizedException(
        'Please use Google Sign-In for this account',
      );
    }

    const isPasswordValid = await this.usersService.validatePassword(
      password,
      user.password,
    );

    if (!isPasswordValid) {
      return null;
    }

    return user;
  }

  async validateGoogleUser(
    googleId: string,
    email: string,
    picture?: string,
  ): Promise<User> {
    void picture;
    let user = await this.usersService.findByGoogleId(googleId);

    if (user) {
      return user;
    }

    user = await this.usersService.findByEmail(email);

    if (user) {
      if (user.googleId) {
        throw new ConflictException('Account already linked with Google');
      }

      if (user.password) {
        return this.usersService.linkGoogleAccount(user.id, googleId);
      } else {
        throw new ConflictException(
          'Account already exists with different authentication method',
        );
      }
    }

    return this.usersService.createGoogleUser(email, googleId);
  }

  login(user: User): LoginResponse {
    const { password, verificationToken, verificationTokenExpiry, ...result } =
      user;
    void password;
    void verificationToken;
    void verificationTokenExpiry;
    return result;
  }
}
