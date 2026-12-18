import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_URL: z.string().url().refine((value) => ['postgres:', 'postgresql:'].includes(new URL(value).protocol), 'DATABASE_URL must use PostgreSQL'),
  FIREBASE_PROJECT_ID: z.string().min(1).optional(),
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: z.string().min(1).optional(),
  FIREBASE_CLIENT_EMAIL: z.string().email().optional(),
  FIREBASE_PRIVATE_KEY: z.string().optional(),
  FIREBASE_SERVICE_ACCOUNT_JSON: z.string().optional(),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(120),
  MAX_REQUEST_BYTES: z.coerce.number().int().positive().default(1_048_576),
}).superRefine((value, context) => {
  if (!value.FIREBASE_PROJECT_ID && !value.NEXT_PUBLIC_FIREBASE_PROJECT_ID) {
    context.addIssue({ code: 'custom', path: ['FIREBASE_PROJECT_ID'], message: 'Set FIREBASE_PROJECT_ID or NEXT_PUBLIC_FIREBASE_PROJECT_ID' });
  }
  if ((value.FIREBASE_CLIENT_EMAIL && !value.FIREBASE_PRIVATE_KEY) || (!value.FIREBASE_CLIENT_EMAIL && value.FIREBASE_PRIVATE_KEY)) {
    context.addIssue({ code: 'custom', path: ['FIREBASE_CLIENT_EMAIL'], message: 'FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY must be set together' });
  }
  if (value.FIREBASE_SERVICE_ACCOUNT_JSON) {
    try {
      const account = JSON.parse(value.FIREBASE_SERVICE_ACCOUNT_JSON) as { project_id?: unknown; client_email?: unknown; private_key?: unknown };
      if (typeof account.project_id !== 'string' || typeof account.client_email !== 'string' || typeof account.private_key !== 'string') {
        context.addIssue({ code: 'custom', path: ['FIREBASE_SERVICE_ACCOUNT_JSON'], message: 'Service account JSON must include project_id, client_email, and private_key' });
      }
    } catch {
      context.addIssue({ code: 'custom', path: ['FIREBASE_SERVICE_ACCOUNT_JSON'], message: 'Service account JSON must be valid JSON' });
    }
  }
});

const result = envSchema.safeParse(process.env);
if (!result.success) {
  const details = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ');
  throw new Error(`Invalid environment configuration: ${details}`);
}

export const env = {
  ...result.data,
  FIREBASE_PROJECT_ID: result.data.FIREBASE_PROJECT_ID ?? result.data.NEXT_PUBLIC_FIREBASE_PROJECT_ID!,
  CORS_ORIGINS: result.data.CORS_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean),
};
