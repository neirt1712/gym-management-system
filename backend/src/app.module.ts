import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuditModule } from './common/audit/audit.module';
import { AuthCoreModule } from './common/auth/auth-core.module';
import { JwtAuthGuard } from './common/auth/jwt-auth.guard';
import { RolesGuard } from './common/auth/roles.guard';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { MailModule } from './common/mail/mail.module';
import { FEATURE_MODULES } from './modules';
import { BUSINESS } from './config/business.config';
import { PrismaModule } from './prisma/prisma.module';

/**
 * Mục lục của backend.
 * Guard chạy theo thứ tự khai báo: ThrottlerGuard (quá số request chưa), JwtAuthGuard (đã đăng nhập chưa),
 * RolesGuard (đúng vai trò chưa).
 * Mọi endpoint mặc định cần đăng nhập; endpoint công khai gắn @Public().
 */
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    // Bật @Cron cho mọi module (ADR 0001); chỉ gọi forRoot một lần
    ScheduleModule.forRoot(),
    // be-plan tuần 8: giới hạn request theo IP; quá thì 429 RATE_LIMITED. Test e2e (NODE_ENV=test) nới rộng trừ khi đặt biến
    ThrottlerModule.forRootAsync({
      useFactory: () => [
        {
          ttl: 60_000,
          limit: Number(
            process.env.RATE_LIMIT_PER_MINUTE ??
              (process.env.NODE_ENV === 'test' ? 100_000 : BUSINESS.security.rateLimitPerMinute),
          ),
        },
      ],
    }),
    PrismaModule,
    AuditModule,
    AuthCoreModule,
    MailModule,
    ...FEATURE_MODULES,
  ],
  providers: [
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
