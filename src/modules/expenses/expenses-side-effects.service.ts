import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class ExpensesSideEffectsService {
  constructor(private prisma: PrismaService) {}

  async handleAfterCreate(expense: any) {
    await Promise.all([
      this.autoUpdateVehicleKm(expense),
      this.autoResetPartReminder(expense),
      this.autoCreateAdminReminder(expense),
    ]);
  }

  private async autoUpdateVehicleKm(expense: any) {
    if (!expense.odometerKm) return;

    const vehicle = await this.prisma.vehicle.findUnique({
      where: { id: expense.vehicleId },
    });

    if (vehicle && expense.odometerKm > vehicle.currentKm) {
      await this.prisma.vehicle.update({
        where: { id: expense.vehicleId },
        data: { currentKm: expense.odometerKm },
      });
    }
  }

  private async autoResetPartReminder(expense: any) {
    if (expense.type !== 'PARTS' || !expense.partName) return;

    const reminders = await this.prisma.reminder.findMany({
      where: {
        vehicleId: expense.vehicleId,
        type: 'KM_BASED',
        status: { in: ['ACTIVE', 'DUE_SOON', 'OVERDUE'] },
        name: { contains: expense.partName, mode: 'insensitive' },
      },
    });

    for (const reminder of reminders) {
      await this.prisma.reminder.update({
        where: { id: reminder.id },
        data: {
          status: 'ACTIVE',
          lastResetKm: expense.odometerKm || undefined,
          lastResetDate: new Date(),
        },
      });
    }
  }

  private async autoCreateAdminReminder(expense: any) {
    if (expense.type !== 'ADMIN') return;

    // Nếu là đăng kiểm → tạo reminder cho kỳ tiếp
    if (expense.notes?.toLowerCase().includes('đăng kiểm')) {
      const dueDate = new Date();
      dueDate.setFullYear(dueDate.getFullYear() + 1);

      await this.prisma.reminder.upsert({
        where: {
          id: `admin-dangkiem-${expense.vehicleId}`,
        },
        update: { dueDate, status: 'ACTIVE', lastResetDate: new Date() },
        create: {
          id: `admin-dangkiem-${expense.vehicleId}`,
          vehicleId: expense.vehicleId,
          name: 'Đăng kiểm',
          type: 'DATE_BASED',
          dueDate,
          thresholdDays: 365,
          warnBeforeDays: 30,
        },
      });
    }
  }
}
