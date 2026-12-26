import { Module } from '@nestjs/common';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

/**
 * Tài khoản nhân viên (5 endpoint): xem, tạo, sửa, khóa hoặc mở khóa.
 * UC19 · Người làm: Hồng Anh, Triển.
 * Rút gọn 20 UC: docs/handoff/rut-gon-20uc.md, hợp đồng thay đổi: docs/handoff/api-change-requests/CR-001-rut-gon-20uc.md.
 */
@Module({
  controllers: [UsersController],
  providers: [UsersService],
})
export class UsersModule {}
