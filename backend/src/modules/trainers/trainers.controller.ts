import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { CurrentUser, Public, Roles } from '../../common/auth/decorators';
import type { AuthUser } from '../../common/http/request-context';
import { ListTrainersQueryDto, UpdateTrainerDto } from './dto/trainer.dto';
import { TrainersService } from './trainers.service';

/** PT: UC14 (danh sách, hồ sơ), UC19 (Admin sửa hồ sơ). */
@Controller('trainers')
export class TrainersController {
  constructor(private readonly trainers: TrainersService) {}

  @Public()
  @Get()
  list(@Query() query: ListTrainersQueryDto, @CurrentUser() user?: AuthUser) {
    return this.trainers.list(query, user);
  }

  @Public()
  @Get(':id')
  get(@Param('id') id: string) {
    return this.trainers.get(id);
  }

  @Roles('ADMIN')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateTrainerDto) {
    return this.trainers.update(id, dto);
  }
}
