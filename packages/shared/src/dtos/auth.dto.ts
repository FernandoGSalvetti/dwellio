import { z } from 'zod';
import { emailSchema, nonEmptyStringSchema } from './common.dto.js';

export const passwordSchema = z.string().min(8).max(128);

export const registerSchema = z.object({
  name: nonEmptyStringSchema.max(120),
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: nonEmptyStringSchema,
});

export const refreshTokenSchema = z.object({
  refreshToken: nonEmptyStringSchema,
});

export const logoutSchema = z.object({
  refreshToken: nonEmptyStringSchema,
});

export const registerPushTokenSchema = z.object({
  expoPushToken: nonEmptyStringSchema.max(255),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
export type LogoutInput = z.infer<typeof logoutSchema>;
export type RegisterPushTokenInput = z.infer<typeof registerPushTokenSchema>;

export interface AuthUserDto {
  id: string;
  name: string;
  email: string;
}

export interface AuthTokensResponseDto {
  accessToken: string;
  refreshToken: string;
}

export interface AuthSessionResponseDto extends AuthTokensResponseDto {
  user: AuthUserDto;
}

export interface PushTokenResponseDto {
  id: string;
  expoPushToken: string;
}
