import { Module } from '@nestjs/common';
import { MembersController } from './members.controller';
import { MembersService } from './members.service';

/**
 * Hội viên (4 endpoint): tìm, thêm tại quầy (kèm mật khẩu), xem, sửa.
 * UC12–UC13 · Người làm: Hồng Anh, Triển.
 * Rút gọn 20 UC: docs/handoff/rut-gon-20uc.md, hợp đồng thay đổi: docs/handoff/api-change-requests/CR-001-rut-gon-20uc.md.
 */
@Module({
  controllers: [MembersController],
  providers: [MembersService],
})
export class MembersModule {}
