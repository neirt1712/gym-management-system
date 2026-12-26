import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { BUSINESS } from '../../../config/business.config';

const TRAINER_STATUSES = ['ACTIVE', 'INACTIVE'] as const;
type TrainerStatusValue = (typeof TRAINER_STATUSES)[number];

/** Không gửi thì bỏ qua, gửi `null` thì vẫn kiểm (và báo lỗi). */
const NotNullIfSent = () => ValidateIf((_object, value) => value !== undefined);

class PageQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(BUSINESS.pagination.maxPageSize)
  pageSize: number = BUSINESS.pagination.defaultPageSize;
}

/** Query của GET /trainers (openapi: listTrainers). */
export class ListTrainersQueryDto extends PageQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  specialty?: string;

  /** Chỉ Admin dùng được; vai trò khác bị bỏ qua (chỉ thấy ACTIVE). */
  @IsOptional()
  @IsIn(TRAINER_STATUSES)
  status?: TrainerStatusValue;
}

/** Body của PATCH /trainers/{id} (openapi: UpdateTrainerRequest). */
export class UpdateTrainerDto {
  /** Lưu ở users.full_name. */
  @NotNullIfSent()
  @IsString()
  @Length(1, 100)
  fullName?: string;

  @NotNullIfSent()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MaxLength(50, { each: true })
  specialties?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  bio?: string | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(60)
  experienceYears?: number | null;

  @NotNullIfSent()
  @IsIn(TRAINER_STATUSES)
  status?: TrainerStatusValue;
}
