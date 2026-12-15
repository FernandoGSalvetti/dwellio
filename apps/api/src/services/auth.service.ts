import { randomBytes } from 'node:crypto';
import {
  AppError,
  ErrorCode,
  type AuthSessionResponseDto,
  type AuthTokensResponseDto,
  type LoginInput,
  type LogoutInput,
  type RefreshTokenInput,
  type RegisterInput,
} from '@dwellio/shared';
import type { AuthRepository } from '../repositories/auth.repository.js';
import type { CryptoService } from './crypto.service.js';
import type { JwtService } from './jwt.service.js';
import type { PasswordService } from './password.service.js';

export interface AuthServiceDependencies {
  authRepository: AuthRepository;
  cryptoService: CryptoService;
  passwordService: PasswordService;
  jwtService: JwtService;
  refreshTokenTtlDays: number;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export class AuthService {
  private readonly authRepository: AuthRepository;
  private readonly cryptoService: CryptoService;
  private readonly passwordService: PasswordService;
  private readonly jwtService: JwtService;
  private readonly refreshTokenTtlDays: number;

  constructor(deps: AuthServiceDependencies) {
    this.authRepository = deps.authRepository;
    this.cryptoService = deps.cryptoService;
    this.passwordService = deps.passwordService;
    this.jwtService = deps.jwtService;
    this.refreshTokenTtlDays = deps.refreshTokenTtlDays;
  }

  public async register(input: RegisterInput): Promise<AuthSessionResponseDto> {
    const emailHash = this.cryptoService.hashEmail(input.email);
    const existing = await this.authRepository.findUserByEmailHash(emailHash);
    if (existing !== null) {
      throw new AppError({
        code: ErrorCode.CONFLICT,
        statusCode: 409,
        message: 'Email already registered',
      });
    }

    const passwordHash = await this.passwordService.hash(input.password);
    const user = await this.authRepository.createUser({
      nameEncrypted: this.cryptoService.encrypt(input.name),
      emailEncrypted: this.cryptoService.encrypt(input.email),
      emailHash,
      passwordHash,
    });

    const tokens = await this.issueTokenPair(user.id);
    return {
      user: {
        id: user.id,
        name: input.name,
        email: input.email,
      },
      ...tokens,
    };
  }

  public async login(input: LoginInput): Promise<AuthSessionResponseDto> {
    const emailHash = this.cryptoService.hashEmail(input.email);
    const user = await this.authRepository.findUserByEmailHash(emailHash);
    if (user === null) {
      throw new AppError({
        code: ErrorCode.UNAUTHORIZED,
        statusCode: 401,
        message: 'Invalid credentials',
      });
    }

    const isPasswordValid = await this.passwordService.verify(
      user.passwordHash,
      input.password,
    );
    if (!isPasswordValid) {
      throw new AppError({
        code: ErrorCode.UNAUTHORIZED,
        statusCode: 401,
        message: 'Invalid credentials',
      });
    }

    const tokens = await this.issueTokenPair(user.id);
    return {
      user: {
        id: user.id,
        name: this.cryptoService.decrypt(user.nameEncrypted),
        email: this.cryptoService.decrypt(user.emailEncrypted),
      },
      ...tokens,
    };
  }

  public async refresh(input: RefreshTokenInput): Promise<AuthTokensResponseDto> {
    const tokenHash = this.cryptoService.hashToken(input.refreshToken);
    const stored = await this.authRepository.findRefreshTokenByHash(tokenHash);
    const now = new Date();

    if (
      stored === null ||
      stored.revokedAt !== null ||
      stored.expiresAt.getTime() <= now.getTime()
    ) {
      throw new AppError({
        code: ErrorCode.UNAUTHORIZED,
        statusCode: 401,
        message: 'Invalid or expired refresh token',
      });
    }

    await this.authRepository.revokeRefreshTokenById(stored.id, now);
    return this.issueTokenPair(stored.userId);
  }

  public async logout(input: LogoutInput): Promise<void> {
    const tokenHash = this.cryptoService.hashToken(input.refreshToken);
    await this.authRepository.revokeRefreshTokenByHash(tokenHash, new Date());
  }

  private async issueTokenPair(userId: string): Promise<AuthTokensResponseDto> {
    const accessToken = await this.jwtService.signAccessToken(userId);
    const refreshToken = randomBytes(32).toString('hex');
    const tokenHash = this.cryptoService.hashToken(refreshToken);
    const expiresAt = new Date(
      Date.now() + this.refreshTokenTtlDays * MS_PER_DAY,
    );

    await this.authRepository.createRefreshToken({
      userId,
      tokenHash,
      expiresAt,
    });

    return { accessToken, refreshToken };
  }
}
