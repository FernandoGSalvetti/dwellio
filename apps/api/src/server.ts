import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { buildApp } from './app.js';

dotenv.config();
dotenv.config({
  path: resolve(fileURLToPath(new URL('../../../.env', import.meta.url))),
});
import { loadEnv } from './config/env.js';
import { createDb } from './db/index.js';
import { startNotificationScheduler } from './jobs/notification.scheduler.js';
import { DrizzleAuthRepository } from './repositories/auth.repository.js';
import { DrizzleHouseholdRepository } from './repositories/household.repository.js';
import { DrizzleNotificationRepository } from './repositories/notification.repository.js';
import { DrizzlePushTokenRepository } from './repositories/push-token.repository.js';
import { DrizzleTaskRepository } from './repositories/task.repository.js';
import { AuthService } from './services/auth.service.js';
import { CryptoService } from './services/crypto.service.js';
import { ExpoPushProvider } from './services/expo-push.provider.js';
import { HouseholdService } from './services/household.service.js';
import { JwtService } from './services/jwt.service.js';
import { NotificationService } from './services/notification.service.js';
import { PasswordService } from './services/password.service.js';
import { PushTokenService } from './services/push-token.service.js';
import { TaskService } from './services/task.service.js';

const env = loadEnv();
const { db } = createDb(env.DATABASE_URL);
const cryptoService = new CryptoService(env.ENCRYPTION_KEY, env.ENCRYPTION_HMAC_KEY);
const passwordService = new PasswordService();
const jwtService = new JwtService(env.JWT_ACCESS_SECRET, env.JWT_ACCESS_TTL);
const authRepository = new DrizzleAuthRepository(db);
const authService = new AuthService({
  authRepository,
  cryptoService,
  passwordService,
  jwtService,
  refreshTokenTtlDays: env.REFRESH_TOKEN_TTL_DAYS,
});
const pushTokenRepository = new DrizzlePushTokenRepository(db);
const pushTokenService = new PushTokenService(pushTokenRepository);
const householdRepository = new DrizzleHouseholdRepository(db);
const householdService = new HouseholdService(householdRepository, cryptoService);
const taskRepository = new DrizzleTaskRepository(db);
const taskService = new TaskService(taskRepository, householdRepository);
const app = buildApp({
  corsOrigin: env.CORS_ORIGIN,
  authService,
  pushTokenService,
  householdService,
  taskService,
  jwtService,
});

console.log("Dwellio api",);

const notificationRepository = new DrizzleNotificationRepository(db);
const expoPushProvider = new ExpoPushProvider();
const notificationService = new NotificationService(
  notificationRepository,
  expoPushProvider,
  env.NOTIFICATION_LEAD_MINUTES,
  app.log,
);

const server = app
  .listen({ port: env.PORT, host: '0.0.0.0',})
  .then(() => {
    startNotificationScheduler(notificationService, app.log);
    app.log.info(`Dwellio API running on port ${env.PORT}`);
  });

export default server;
