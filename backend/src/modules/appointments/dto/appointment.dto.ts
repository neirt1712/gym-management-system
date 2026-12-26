import { AppointmentStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsIn,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';
import { PageQueryDto } from '../../../common/pagination.dto';
import { DATE_ONLY_PATTERN } from '../../members/dto/create-member.dto';

/** Body của POST /appointments (openapi: CreateAppointmentRequest). */
export class CreateAppointmentDto {
  @IsUUID()
  subscriptionId: string;

  @IsUUID()
  trainerId: string;

  @IsISO8601({ strict: true })
  startsAt: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string | null;
}

export class RejectAppointmentDto {
  @IsString()
  @Matches(/\S/, { message: 'reason không được để trống' })
  @MaxLength(500)
  reason: string;
}

export class CancelAppointmentDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string | null;
}

export class CompleteAppointmentDto {
  @IsIn(['COMPLETED', 'NO_SHOW'])
  result: 'COMPLETED' | 'NO_SHOW';

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string | null;
}

export class ListAppointmentsQueryDto extends PageQueryDto {
  @IsOptional()
  @Matches(DATE_ONLY_PATTERN, { message: 'from phải có dạng YYYY-MM-DD' })
  @IsISO8601({ strict: true })
  from?: string;

  @IsOptional()
  @Matches(DATE_ONLY_PATTERN, { message: 'to phải có dạng YYYY-MM-DD' })
  @IsISO8601({ strict: true })
  to?: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (Array.isArray(value) ? value : [value]))
  @IsArray()
  @IsEnum(AppointmentStatus, { each: true })
  status?: AppointmentStatus[];

  @IsOptional()
  @IsUUID()
  memberId?: string;

  @IsOptional()
  @IsUUID()
  trainerId?: string;
}
