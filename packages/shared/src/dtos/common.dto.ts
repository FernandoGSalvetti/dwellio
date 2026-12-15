import { z } from 'zod';
import { normalizeEmail } from '../utils/normalize-email.js';

export const emailSchema = z
  .string()
  .transform(normalizeEmail)
  .pipe(z.email());

export const uuidSchema = z.uuid();

export const nonEmptyStringSchema = z.string().trim().min(1);
