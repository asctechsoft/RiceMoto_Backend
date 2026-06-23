import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';

@Processor('scan')
@Injectable()
export class ScanProcessor extends WorkerHost {
  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {
    super();
  }

  async process(job: Job) {
    const { userId, imageUrl } = job.data;

    const gatewayUrl = this.config.get('SCAN_API_GATEWAY_URL');
    const apiKey = this.config.get('SCAN_API_KEY');

    const response = await fetch(gatewayUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ imageUrl }),
    });

    if (!response.ok) {
      throw new Error(`API Gateway error: ${response.status}`);
    }

    const result = await response.json();

    // Increment scan usage
    const now = new Date();
    await this.prisma.scanUsage.upsert({
      where: {
        userId_month_year: {
          userId,
          month: now.getMonth() + 1,
          year: now.getFullYear(),
        },
      },
      update: { count: { increment: 1 } },
      create: {
        userId,
        month: now.getMonth() + 1,
        year: now.getFullYear(),
        count: 1,
      },
    });

    return result;
  }
}
