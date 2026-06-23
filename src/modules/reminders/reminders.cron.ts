import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class RemindersCron {
  constructor(
    private prisma: PrismaService,
    private notificationsService: NotificationsService,
  ) {}

  @Cron('0 0 * * *', { timeZone: 'Asia/Ho_Chi_Minh' })
  async checkReminders() {
    await Promise.all([
      this.checkKmReminders(),
      this.checkDateReminders(),
    ]);
  }

  @Cron('0 2 * * *', { timeZone: 'Asia/Ho_Chi_Minh' })
  async cleanupDeletedAccounts() {
    const expired = await this.prisma.user.findMany({
      where: { deletionScheduledAt: { lte: new Date() } },
    });

    for (const user of expired) {
      await this.prisma.user.delete({ where: { id: user.id } });
    }
  }

  private async checkKmReminders() {
    const reminders = await this.prisma.reminder.findMany({
      where: { status: 'ACTIVE', type: 'KM_BASED' },
      include: { vehicle: true },
    });

    for (const r of reminders) {
      if (!r.thresholdKm || !r.lastResetKm) continue;

      const remaining = r.lastResetKm + r.thresholdKm - r.vehicle.currentKm;

      if (remaining <= 0) {
        await this.updateAndNotify(r, 'OVERDUE', `${r.name} đã quá hạn!`, `Vượt ${Math.abs(remaining)} km`);
      } else if (r.warnBeforeKm && remaining <= r.warnBeforeKm) {
        await this.updateAndNotify(r, 'DUE_SOON', `${r.name} sắp đến hạn`, `Còn ${remaining} km`);
      }
    }
  }

  private async checkDateReminders() {
    const now = new Date();
    const reminders = await this.prisma.reminder.findMany({
      where: {
        status: 'ACTIVE',
        type: 'DATE_BASED',
        dueDate: { not: null },
      },
      include: { vehicle: true },
    });

    for (const r of reminders) {
      if (!r.dueDate) continue;

      const daysRemaining = Math.ceil((r.dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

      if (daysRemaining <= 0) {
        await this.updateAndNotify(r, 'OVERDUE', `${r.name} đã quá hạn!`, `Quá hạn ${Math.abs(daysRemaining)} ngày`);
      } else if (r.warnBeforeDays && daysRemaining <= r.warnBeforeDays) {
        await this.updateAndNotify(r, 'DUE_SOON', `${r.name} sắp đến hạn`, `Còn ${daysRemaining} ngày`);
      }
    }
  }

  private async updateAndNotify(reminder: any, status: string, title: string, body: string) {
    await this.prisma.reminder.update({
      where: { id: reminder.id },
      data: { status: status as any },
    });

    await this.notificationsService.sendPush(
      reminder.vehicle.ownerId,
      title,
      body,
      { screen: 'reminder', reminderId: reminder.id },
    );
  }
}
