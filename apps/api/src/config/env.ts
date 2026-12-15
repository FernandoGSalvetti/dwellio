import { z } from 'zod';

const HEX_64_REGEX = /^[0-9a-fA-F]{64}$/;

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  CORS_ORIGIN: z.string().min(1).default('http://localhost:8081'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  ENCRYPTION_KEY: z
    .string()
    .regex(HEX_64_REGEX, 'ENCRYPTION_KEY must be a 64-character hex string (32 bytes)'),
  ENCRYPTION_HMAC_KEY: z
    .string()
    .min(32, 'ENCRYPTION_HMAC_KEY must be at least 32 characters'),
  JWT_ACCESS_SECRET: z
    .string()
    .min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  JWT_ACCESS_TTL: z.string().min(2).default('15m'),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(365).default(30),
  NOTIFICATION_LEAD_MINUTES: z.coerce.number().int().min(1).max(1440).default(15),
});

export type Env = z.infer<typeof envSchema>;

export const loadEnv = (source: NodeJS. ProcessEnv = process.env): Env => {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const invalidFields = result.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${invalidFields}`);
  }
  return result.data;
};
