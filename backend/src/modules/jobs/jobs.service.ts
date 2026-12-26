import { Injectable } from '@nestjs/common';
import { todayVn } from '../../common/time/vn-date';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * Việc nền theo quyết định 17 (mốc ở BUSINESS.jobs). Mỗi hàm nhận "bây giờ" để test được, trả số dòng đã xử lý.
 */
@Injectable()
export class JobsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Gói ACTIVE đã qua ngày kết thúc thì chuyển EXPIRED (đầu ngày giờ VN). */
  async expireSubscriptions(today: string = todayVn()): Promise<number> {
    const { count } = await this.prisma.subscription.updateMany({
      where: { status: 'ACTIVE', endsOn: { lt: new Date(today) } },
      data: { status: 'EXPIRED' },
    });
    return count;
  }

  /** Mỗi 5 phút: đơn PENDING quá hạn chuyển EXPIRED, thanh toán đang chờ chuyển FAILED (giống Q24e). */
  async expirePendingOrders(now: Date = new Date()): Promise<number> {
    return this.prisma.$transaction(async (tx) => {
      const overdue = await tx.order.findMany({
        where: { status: 'PENDING', expiresAt: { lt: now } },
        select: { id: true },
      });
      if (overdue.length === 0) return 0;
      const ids = overdue.map((o) => o.id);
      // Lặp lại điều kiện trong UPDATE: đơn vừa được trả tiền giữa hai câu lệnh không bị đổi
      const { count } = await tx.order.updateMany({
        where: { id: { in: ids }, status: 'PENDING', expiresAt: { lt: now } },
        data: { status: 'EXPIRED' },
      });
      await tx.payment.updateMany({
        where: { orderId: { in: ids }, status: 'PENDING', order: { status: 'EXPIRED' } },
        data: { status: 'FAILED' },
      });
      return count;
    });
  }
}
