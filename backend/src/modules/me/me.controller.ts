import { Body, Controller, Get, Patch } from '@nestjs/common';
import { CurrentUser } from '../../common/auth/decorators';
import type { AuthUser } from '../../common/http/request-context';
import { UpdateMeDto } from './dto/update-me.dto';
import { MeService } from './me.service';

/** Hồ sơ của tôi: UC03 (xem, sửa). */
@Controller('me')
export class MeController {
  constructor(private readonly me: MeService) {}

  @Get()
  get(@CurrentUser() user: AuthUser) {
    return this.me.get(user);
  }

  @Patch()
  update(@Body() dto: UpdateMeDto, @CurrentUser() user: AuthUser) {
    return this.me.update(dto, user);
  }
}
