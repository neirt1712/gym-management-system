import { Module } from '@nestjs/common';
import { TrainersController } from './trainers.controller';
import { TrainersService } from './trainers.service';

/**
 * PT (3 endpoint): danh sách, hồ sơ, Admin sửa hồ sơ.
 * UC14, UC19 · Người làm: Hồng Anh.
 * Rút gọn 20 UC: docs/handoff/rut-gon-20uc.md, hợp đồng thay đổi: docs/handoff/api-change-requests/CR-001-rut-gon-20uc.md.
 */
@Module({
  controllers: [TrainersController],
  providers: [TrainersService],
})
export class TrainersModule {}
