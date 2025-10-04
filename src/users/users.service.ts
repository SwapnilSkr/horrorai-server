import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async create(email: string, password?: string): Promise<User> {
    const userData: Partial<User> = {
      email,
      verified: false,
      verificationToken: crypto.randomBytes(32).toString('hex'),
      verificationTokenExpiry: new Date(Date.now() + 24 * 60 * 60 * 1000),
    };

    if (password) {
      userData.password = await bcrypt.hash(password, 10);
    }

    const user = this.userRepository.create(userData);
    return this.userRepository.save(user);
  }

  async createGoogleUser(email: string, googleId: string): Promise<User> {
    const user = this.userRepository.create({
      email,
      googleId,
      verified: true,
    });
    return this.userRepository.save(user);
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { email } });
  }

  async findByGoogleId(googleId: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { googleId } });
  }

  async findById(id: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { id } });
  }

  async findByVerificationToken(token: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: {
        verificationToken: token,
        verificationTokenExpiry: new Date(Date.now()),
      },
    });
  }

  async verifyUser(userId: string): Promise<User> {
    await this.userRepository.update(userId, {
      verified: true,
      verificationToken: undefined,
      verificationTokenExpiry: undefined,
    });
    const user = await this.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }
    return user;
  }

  async linkGoogleAccount(userId: string, googleId: string): Promise<User> {
    await this.userRepository.update(userId, {
      googleId,
      verified: true,
    });
    const user = await this.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }
    return user;
  }

  async validatePassword(
    plainPassword: string,
    hashedPassword: string,
  ): Promise<boolean> {
    return bcrypt.compare(plainPassword, hashedPassword);
  }
}
