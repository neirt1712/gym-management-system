import { Module } from '@nestjs/common';
import { MeController } from './me.controller';
import { MeService } from './me.service';

/**
 * Hồ sơ (2 endpoint): GET/PATCH /me. Đổi mật khẩu ở auth.
 * UC03 · Người làm: Triển.
 * Rút gọn 20 UC: docs/handoff/rut-gon-20uc.md, hợp đồng thay đổi: docs/handoff/api-change-requests/CR-001-rut-gon-20uc.md.
 */
@Module({
  controllers: [MeController],
  providers: [MeService],
})
export class MeModule {}
