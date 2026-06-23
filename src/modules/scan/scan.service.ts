import { Injectable, ForbiddenException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../../prisma/prisma.service';
import { ProcessScanDto } from './dto/process-scan.dto';

const FREE_SCAN_LIMIT = 5;

@Injectable()
export class ScanService {
  constructor(
    private prisma: PrismaService,
    @InjectQueue('scan') private scanQueue: Queue,
  ) {}

  async getScanUsage(userId: string) {
    const now = new Date();
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    const limit = user?.plan === 'PREMIUM' ? Infinity : FREE_SCAN_LIMIT;

    const usage = await this.prisma.scanUsage.findUnique({
      where: {
        userId_month_year: {
          userId,
          month: now.getMonth() + 1,
          year: now.getFullYear(),
        },
      },
    });

    return {
      used: usage?.count || 0,
      limit: limit === Infinity ? null : limit,
      remaining: limit === Infinity ? null : Math.max(0, limit - (usage?.count || 0)),
    };
  }

  async requestScan(userId: string, dto: ProcessScanDto) {
    const usage = await this.getScanUsage(userId);

    if (usage.limit !== null && usage.used >= usage.limit) {
      throw new ForbiddenException('Đã hết lượt scan. Nâng cấp Premium để scan không giới hạn.');
    }

    const job = await this.scanQueue.add(
      'process-receipt',
      { userId, imageUrl: dto.imageUrl, vehicleId: dto.vehicleId },
      {
        attempts: 3,
        backoff: { type: 'exponential', delay: 3000 },
      },
    );

    return { jobId: job.id, status: 'processing' };
  }

  async getPresignUrl(userId: string) {
    // Return info for Flutter to upload directly to Supabase
    // Flutter uploads → gets URL → sends to /scan/process
    return {
      bucket: 'receipts',
      path: `${userId}/${Date.now()}.jpg`,
      message: 'Upload ảnh lên Supabase Storage trực tiếp từ Flutter',
    };
  }
}
