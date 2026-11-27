import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';

/*
 * Test tích hợp trên DB riêng `gym_test` (cách chuẩn bị: xem đầu test/packages.e2e-spec.ts).
 * File này không ghi dữ liệu; chỉ cần DB để app khởi động.
 */
const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgresql://gym:gym@localhost:5432/gym_test?schema=public';
if (!new URL(TEST_DATABASE_URL).pathname.endsWith('_test')) {
  throw new Error(`TEST_DATABASE_URL phải trỏ tới DB tên *_test, đang là ${TEST_DATABASE_URL}`);
}
process.env.DATABASE_URL = TEST_DATABASE_URL;

describe('Bảo mật chung: giới hạn request, header (e2e)', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    process.env.JWT_SECRET = 'test-secret';
    // Giới hạn thấp để thử 429; đọc lúc khởi tạo module (forRootAsync)
    process.env.RATE_LIMIT_PER_MINUTE = '3';
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.listen(0, '127.0.0.1');
  });

  afterAll(async () => {
    delete process.env.RATE_LIMIT_PER_MINUTE;
    await app.close();
  });

  it('có header bảo mật của helmet; ảnh trong /uploads cho FE khác cổng hiển thị được', async () => {
    const res = await http().get('/api/v1/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(res.headers['cross-origin-resource-policy']).toBe('cross-origin');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('IPN VNPay không bị giới hạn (VNPay có thể gửi lặp nhiều lần)', async () => {
    for (let i = 0; i < 5; i++) {
      const res = await http().get('/api/v1/payments/vnpay/ipn?vnp_TxnRef=x&vnp_SecureHash=sai').expect(200);
      expect(res.body.RspCode).toBeDefined();
    }
  });

  it('quá số request trong 1 phút: 429 RATE_LIMITED đúng định dạng lỗi chung', async () => {
    // Ca đầu đã gọi 1 lần /health; gọi thêm tới khi vượt 3
    let last = await http().get('/api/v1/packages');
    for (let i = 0; i < 3 && last.status !== 429; i++) last = await http().get('/api/v1/packages');
    expect(last.status).toBe(429);
    expect(last.body.error).toMatchObject({ code: 'RATE_LIMITED' });
    expect(last.body.error.requestId).toEqual(expect.any(String));
  });
});
