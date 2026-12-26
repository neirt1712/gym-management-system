import { Module } from '@nestjs/common';
import { PackagesController } from './packages.controller';
import { PackagesService } from './packages.service';

/**
 * Gói tập (4 endpoint): xem, tạo, sửa.
 * UC04–UC05 · Người làm: Hồng Anh.
 * Rút gọn 20 UC: docs/handoff/rut-gon-20uc.md, hợp đồng thay đổi: docs/handoff/api-change-requests/CR-001-rut-gon-20uc.md.
 */
@Module({
  controllers: [PackagesController],
  providers: [PackagesService],
})
export class PackagesModule {}
