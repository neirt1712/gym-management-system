import type { INestApplication } from '@nestjs/common';
import express from 'express';
import helmet from 'helmet';
import { join } from 'path';
import { requestIdMiddleware } from './common/http/request-id.middleware';
import { UPLOAD_DIR, UPLOAD_ROUTE } from './common/http/uploads';
import { createValidationPipe } from './common/http/validation';

export const API_PREFIX = 'api/v1';

/** Cấu hình dùng chung cho main.ts và test e2e, để test chạy giống hệt server thật. */
export const configureApp = (app: INestApplication): void => {
  app.use(requestIdMiddleware);
  // Header bảo mật (be-plan tuần 8). Cho phép trang FE khác cổng hiển thị ảnh đại diện trong /uploads.
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  // Ảnh đại diện đã tải lên (POST /uploads/avatar), công khai như ảnh trên web.
  // Chỉ gắn ở /uploads/avatars để không chặn POST /uploads/avatar của Nest.
  app.use(`${UPLOAD_ROUTE}/avatars`, express.static(join(UPLOAD_DIR, 'avatars'), { index: false }));
  app.setGlobalPrefix(API_PREFIX);
  app.useGlobalPipes(createValidationPipe());
  app.enableCors({
    origin: (process.env.CORS_ORIGIN ?? 'http://localhost:5173').split(','),
    credentials: true,
  });
};
