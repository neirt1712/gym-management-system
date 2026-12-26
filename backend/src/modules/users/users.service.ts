import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { isUUID } from 'class-validator';
import { AppError } from '../../common/errors/app-error';
import { isEmptyPatch } from '../../common/http/patch';
import type { AuthUser } from '../../common/http/request-context';
import { pageMeta } from '../../common/notify';
import { assertFound } from '../../common/ownership/ownership';
import { BUSINESS } from '../../config/business.config';
import { PrismaService } from '../../prisma/prisma.service';
import { fromDateOnly } from '../members/member.response';
import type { CreateUserDto, ListUsersQueryDto, UpdateUserDto, UpdateUserStatusDto } from './dto/user.dto';
import { toUserResponse } from './user.response';

const escapeLike = (s: string): string => s.replace(/[\\%_]/g, (c) => `\\${c}`);
const fieldError = (field: string, message: string) =>
  new AppError('VALIDATION_ERROR', [{ field, messages: [message] }], message);

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  /** UC19. Tìm theo tên không dấu, SĐT hoặc email; mới tạo trước. */
  async list(query: ListUsersQueryDto) {
    const conditions: Prisma.UserWhereInput[] = [{ role: query.role }, { status: query.status }];
    if (query.q) {
      const pattern = `%${escapeLike(query.q)}%`;
      const rows = await this.prisma.$queryRaw<{ id: string }[]>`
        SELECT id FROM users
        WHERE immutable_unaccent(lower(full_name)) LIKE immutable_unaccent(lower(${pattern}))
           OR phone LIKE ${pattern}
           OR lower(coalesce(email, '')) LIKE lower(${pattern})`;
      conditions.push({ id: { in: rows.map((r) => r.id) } });
    }
    const where: Prisma.UserWhereInput = { AND: conditions };
    const { page, pageSize } = query;
    const [total, users] = await this.prisma.$transaction([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        include: { trainer: true },
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);
    return { data: users.map(toUserResponse), meta: pageMeta(page, pageSize, total) };
  }

  async get(id: string) {
    return toUserResponse(await this.load(id));
  }

  /** UC19. Tạo Staff hoặc PT; PT kèm hồ sơ. Admin đặt mật khẩu ban đầu. */
  async create(dto: CreateUserDto) {
    if (dto.role === 'TRAINER' && !dto.trainer) throw fieldError('trainer', 'Tài khoản PT cần hồ sơ PT');
    if (dto.role !== 'STAFF' && dto.shift) throw fieldError('shift', 'Chỉ Staff có ca làm');
    await this.assertContactFree(dto.phone, dto.email ?? null);

    try {
      const user = await this.prisma.user.create({
        data: {
          role: dto.role,
          fullName: dto.fullName,
          phone: dto.phone,
          email: dto.email ?? null,
          dob: dto.dob ? fromDateOnly(dto.dob) : null,
          passwordHash: await bcrypt.hash(dto.password, BUSINESS.auth.bcryptCost),
          shift: dto.role === 'STAFF' ? (dto.shift ?? null) : null,
          trainer:
            dto.role === 'TRAINER'
              ? {
                  create: {
                    specialties: dto.trainer?.specialties ?? [],
                    bio: dto.trainer?.bio ?? null,
                    experienceYears: dto.trainer?.experienceYears ?? null,
                  },
                }
              : undefined,
        },
        include: { trainer: true },
      });
      return toUserResponse(user);
    } catch (e) {
      await this.rethrowDuplicate(e, dto.phone, dto.email ?? null);
      throw e;
    }
  }

  /** UC19. Không đổi vai trò, trạng thái ở đây; `shift` chỉ cho STAFF. */
  async update(id: string, dto: UpdateUserDto) {
    if (isEmptyPatch(dto)) throw fieldError('body', 'Cần gửi ít nhất một field');
    const current = await this.load(id);
    if (dto.shift !== undefined && current.role !== 'STAFF') throw fieldError('shift', 'Chỉ Staff có ca làm');
    await this.assertContactFree(dto.phone ?? null, dto.email ?? null, id);

    const { dob, ...fields } = dto;
    try {
      const user = await this.prisma.user.update({
        where: { id },
        data: { ...fields, ...(dob !== undefined ? { dob: dob ? fromDateOnly(dob) : null } : {}) },
        include: { trainer: true },
      });
      return toUserResponse(user);
    } catch (e) {
      await this.rethrowDuplicate(e, dto.phone ?? null, dto.email ?? null, id);
      throw e;
    }
  }

  /** UC19. Chỉ khi khóa mới tăng token_version để đăng xuất mọi thiết bị (openapi). Không tự khóa mình. */
  async updateStatus(id: string, dto: UpdateUserStatusDto, actor: AuthUser) {
    if (id === actor.id) throw new AppError('FORBIDDEN', null, 'Không tự khóa tài khoản của mình');
    await this.load(id);
    const user = await this.prisma.user.update({
      where: { id },
      data: {
        status: dto.status,
        ...(dto.status === 'LOCKED' ? { tokenVersion: { increment: 1 } } : {}),
      },
      include: { trainer: true },
    });
    return toUserResponse(user);
  }

  private async load(id: string) {
    if (!isUUID(id)) throw new AppError('NOT_FOUND');
    const user = await this.prisma.user.findUnique({ where: { id }, include: { trainer: true } });
    assertFound(user);
    return user;
  }

  private async assertContactFree(phone: string | null, email: string | null, exceptId?: string) {
    if (phone) {
      const byPhone = await this.prisma.user.findUnique({ where: { phone } });
      if (byPhone && byPhone.id !== exceptId) throw new AppError('PHONE_DUPLICATED');
    }
    if (email) {
      const byEmail = await this.prisma.user.findUnique({ where: { email } });
      if (byEmail && byEmail.id !== exceptId) throw new AppError('EMAIL_DUPLICATED');
    }
  }

  private async rethrowDuplicate(e: unknown, phone: string | null, email: string | null, exceptId?: string) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      await this.assertContactFree(phone, email, exceptId);
    }
  }
}
