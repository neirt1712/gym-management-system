import type { INestApplication } from '@nestjs/common';
import helmet from 'helmet';
import { requestIdMiddleware } from './common/http/request-id.middleware';
import { createValidationPipe } from './common/http/validation';

export const API_PREFIX = 'api/v1';

/** Cấu hình dùng chung cho main.ts và test e2e, để test chạy giống hệt server thật. */
export const configureApp = (app: INestApplication): void => {
  app.use(requestIdMiddleware);
  // Header bảo mật (be-plan tuần 8)
  app.use(helmet());
  app.setGlobalPrefix(API_PREFIX);
  app.useGlobalPipes(createValidationPipe());
  app.enableCors({
    origin: (process.env.CORS_ORIGIN ?? 'http://localhost:5173').split(','),
    credentials: true,
  });
};
