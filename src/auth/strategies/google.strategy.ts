import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, VerifyCallback } from 'passport-google-oauth20';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../auth.service';
import type { GoogleProfile } from '../types/google-profile.interface';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(
    configService: ConfigService,
    private readonly authService: AuthService,
  ) {
    super({
      clientID: configService.get('GOOGLE_CLIENT_ID') || '',
      clientSecret: configService.get('GOOGLE_CLIENT_SECRET') || '',
      callbackURL: configService.get('GOOGLE_CALLBACK_URL') || '',
      scope: ['email', 'profile'],
    });
  }

  async validate(profile: GoogleProfile, done: VerifyCallback): Promise<void> {
    const { id, emails, photos } = profile;
    const email = emails[0].value;
    const picture = photos[0]?.value;

    try {
      const user = await this.authService.validateGoogleUser(
        id,
        email,
        picture,
      );
      done(null, user);
    } catch (error) {
      done(error, false);
    }
  }
}
