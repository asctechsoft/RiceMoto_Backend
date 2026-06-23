import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { admin, initFirebase } from '../../config/firebase.config';

@Injectable()
export class NotificationsService {
  constructor(private prisma: PrismaService) {
    initFirebase();
  }

  async sendPush(userId: string, title: string, body: string, data?: Record<string, string>) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user?.fcmToken || !user.notifyReminders) return;

    try {
      await admin.messaging().send({
        token: user.fcmToken,
        notification: { title, body },
        data: data || {},
        android: {
          priority: 'high',
          notification: { channelId: 'reminders' },
        },
        apns: {
          payload: { aps: { sound: 'default', badge: 1 } },
        },
      });

      await this.prisma.notification.create({
        data: {
          userId,
          type: 'REMINDER_DUE',
          title,
          body,
          data: data || {},
        },
      });
    } catch (error: any) {
      if (error.code === 'messaging/registration-token-not-registered') {
        await this.prisma.user.update({
          where: { id: userId },
          data: { fcmToken: null },
        });
      }
    }
  }

  async findAll(userId: string, page = 1, limit = 20) {
    const [total, items] = await Promise.all([
      this.prisma.notification.count({ where: { userId } }),
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return { data: items, meta: { total, page, limit } };
  }

  async markRead(id: string, userId: string) {
    return this.prisma.notification.update({
      where: { id, userId },
      data: { isRead: true },
    });
  }

  async markAllRead(userId: string) {
    await this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
    return { success: true };
  }
}
