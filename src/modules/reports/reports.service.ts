import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import dayjs from 'dayjs';

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  async getMonthly(userId: string, vehicleId: string, year: number, month: number) {
    const start = dayjs(`${year}-${month}-01`).startOf('month').toDate();
    const end = dayjs(`${year}-${month}-01`).endOf('month').toDate();

    return this.getDateRangeReport(userId, vehicleId, start, end);
  }

  async getQuarterly(userId: string, vehicleId: string, year: number, quarter: number) {
    const startMonth = (quarter - 1) * 3 + 1;
    const start = dayjs(`${year}-${startMonth}-01`).startOf('month').toDate();
    const end = dayjs(`${year}-${startMonth + 2}-01`).endOf('month').toDate();

    const months = [startMonth, startMonth + 1, startMonth + 2];
    const monthlyData = await Promise.all(
      months.map(m => this.getMonthly(userId, vehicleId, year, m)),
    );

    return { months: monthlyData, quarter, year };
  }

  async getYearly(userId: string, vehicleId: string, year: number) {
    const months = Array.from({ length: 12 }, (_, i) => i + 1);
    const monthlyData = await Promise.all(
      months.map(m => this.getMonthly(userId, vehicleId, year, m)),
    );

    const total = monthlyData.reduce((sum, m) => sum + (m.total || 0), 0);
    return { months: monthlyData, total, year };
  }

  async getCustom(userId: string, vehicleId: string, startDate: string, endDate: string) {
    return this.getDateRangeReport(userId, vehicleId, new Date(startDate), new Date(endDate));
  }

  async getDrilldown(userId: string, vehicleId: string, type: string, startDate: string, endDate: string) {
    const vehicleIds = vehicleId
      ? [vehicleId]
      : await this.getUserVehicleIds(userId);

    return this.prisma.expense.findMany({
      where: {
        vehicleId: { in: vehicleIds },
        type: type as any,
        expenseDate: { gte: new Date(startDate), lte: new Date(endDate) },
      },
      orderBy: { expenseDate: 'desc' },
    });
  }

  private async getDateRangeReport(userId: string, vehicleId: string, start: Date, end: Date) {
    const vehicleIds = vehicleId
      ? [vehicleId]
      : await this.getUserVehicleIds(userId);

    const expenses = await this.prisma.expense.findMany({
      where: {
        vehicleId: { in: vehicleIds },
        expenseDate: { gte: start, lte: end },
      },
    });

    const total = expenses.reduce((sum, e) => sum + e.amount, 0);
    const breakdown = expenses.reduce((acc, e) => {
      acc[e.type] = (acc[e.type] || 0) + e.amount;
      return acc;
    }, {} as Record<string, number>);

    const fuelExpenses = expenses.filter(e => e.type === 'FUEL' && e.fuelEfficiency);
    const avgFuelEfficiency = fuelExpenses.length
      ? fuelExpenses.reduce((sum, e) => sum + (e.fuelEfficiency || 0), 0) / fuelExpenses.length
      : null;

    return { total, breakdown, avgFuelEfficiency, count: expenses.length };
  }

  private async getUserVehicleIds(userId: string): Promise<string[]> {
    const [owned, shared] = await Promise.all([
      this.prisma.vehicle.findMany({ where: { ownerId: userId, deletedAt: null }, select: { id: true } }),
      this.prisma.vehicleMember.findMany({ where: { userId }, select: { vehicleId: true } }),
    ]);
    return [...owned.map(v => v.id), ...shared.map(m => m.vehicleId)];
  }
}
