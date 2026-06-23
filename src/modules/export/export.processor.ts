import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Processor('export')
@Injectable()
export class ExportProcessor extends WorkerHost {
  constructor(private prisma: PrismaService) {
    super();
  }

  async process(job: Job) {
    const { userId, vehicleId, startDate, endDate, type } = job.data;

    const expenses = await this.prisma.expense.findMany({
      where: {
        vehicleId,
        expenseDate: { gte: new Date(startDate), lte: new Date(endDate) },
      },
      orderBy: { expenseDate: 'asc' },
    });

    if (type === 'csv') {
      return this.generateCsv(expenses);
    } else {
      return this.generatePdf(expenses);
    }
  }

  private generateCsv(expenses: any[]) {
    const headers = ['Ngày', 'Loại', 'Số tiền', 'Km', 'Ghi chú'];
    const rows = expenses.map(e => [
      e.expenseDate.toISOString().split('T')[0],
      e.type,
      e.amount,
      e.odometerKm || '',
      e.notes || '',
    ]);

    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    // TODO: upload to Supabase Storage, return download URL
    return { csv, downloadUrl: null };
  }

  private generatePdf(expenses: any[]) {
    // TODO: implement PDFKit generation + upload
    return { downloadUrl: null };
  }
}
