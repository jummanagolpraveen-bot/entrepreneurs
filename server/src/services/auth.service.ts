import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { AppError } from '../middleware/errorHandler.js';
import type { UserRepository } from '../repositories/interfaces.js';
import type { PublicUser, User } from '../types.js';

function toPublicUser(user: User): PublicUser {
  const { passwordHash: _ignored, ...rest } = user;
  return rest;
}

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly jwtSecret: string,
    private readonly bcryptCost: number = 12,
  ) {}

  private signToken(userId: string): string {
    return jwt.sign({ sub: userId }, this.jwtSecret, { expiresIn: '7d' });
  }

  async signup(params: {
    name: string;
    email: string;
    password: string;
  }): Promise<{ token: string; user: PublicUser }> {
    const existing = await this.users.findByEmail(params.email);
    if (existing) {
      throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists.', {
        email: 'Email is already registered.',
      });
    }

    const passwordHash = await bcrypt.hash(params.password, this.bcryptCost);
    const user = await this.users.create({
      name: params.name,
      email: params.email,
      passwordHash,
    });

    return {
      token: this.signToken(user.id),
      user: toPublicUser(user),
    };
  }

  async login(params: {
    email: string;
    password: string;
  }): Promise<{ token: string; user: PublicUser }> {
    const user = await this.users.findByEmail(params.email);
    if (!user) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    const valid = await bcrypt.compare(params.password, user.passwordHash);
    if (!valid) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    return {
      token: this.signToken(user.id),
      user: toPublicUser(user),
    };
  }

  async getMe(userId: string): Promise<PublicUser> {
    const user = await this.users.findById(userId);
    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User account not found.');
    }
    return toPublicUser(user);
  }

  async updateLanguage(
    userId: string,
    language: 'en' | 'hi' | 'kn',
  ): Promise<PublicUser> {
    const updated = await this.users.updateLanguage(userId, language);
    if (!updated) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User account not found.');
    }
    return toPublicUser(updated);
  }

  async deleteMe(userId: string, password: string): Promise<void> {
    const user = await this.users.findById(userId);
    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User account not found.');
    }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }
    await this.users.deleteById(userId);
  }
}
