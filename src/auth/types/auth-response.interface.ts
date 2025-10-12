import { User } from '../../users/entities/user.entity';

export interface AuthResponse {
  message: string;
  user: Omit<
    User,
    'password' | 'verificationToken' | 'verificationTokenExpiry'
  >;
}

export interface LoginResponse {
  id: string;
  email: string;
  verified: boolean;
  googleId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProfileResponse {
  id: string;
  email: string;
  verified: boolean;
  googleId: string | null;
  createdAt: Date;
  updatedAt: Date;
}
