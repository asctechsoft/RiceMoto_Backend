import { Injectable, ForbiddenException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class ExportService {
  constructor(
    private prisma: PrismaService,
    @InjectQueue('export') private exportQueue: Queue,
  ) {}

  async exportCsv(userId: string, vehicleId: string, startDate: string, endDate: string) {
    await this.assertPremium(userId);

    const job = await this.exportQueue.add('csv', {
      userId,
      vehicleId,
      startDate,
      endDate,
      type: 'csv',
    });

    return { jobId: job.id, status: 'processing' };
  }

  async exportPdf(userId: string, vehicleId: string, startDate: string, endDate: string) {
    await this.assertPremium(userId);

    const job = await this.exportQueue.add('pdf', {
      userId,
      vehicleId,
      startDate,
      endDate,
      type: 'pdf',
    });

    return { jobId: job.id, status: 'processing' };
  }

  private async assertPremium(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (user?.plan !== 'PREMIUM') {
      throw new ForbiddenException('Xuất báo cáo yêu cầu gói Premium');
    }
  }
}
