import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { UpdateNotificationsDto } from './dto/update-notifications.dto';
import dayjs from 'dayjs';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User không tồn tại');
    return user;
  }

  async updateMe(userId: string, dto: UpdateUserDto) {
    return this.prisma.user.update({
      where: { id: userId },
      data: dto,
    });
  }

  async updateNotifications(userId: string, dto: UpdateNotificationsDto) {
    return this.prisma.user.update({
      where: { id: userId },
      data: dto,
    });
  }

  async updateFcmToken(userId: string, fcmToken: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { fcmToken },
    });
  }

  async requestDeletion(userId: string) {
    const deletionDate = dayjs().add(30, 'day').toDate();
    await this.prisma.user.update({
      where: { id: userId },
      data: { deletionScheduledAt: deletionDate },
    });
    return { deletionScheduledAt: deletionDate };
  }

  async cancelDeletion(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user?.deletionScheduledAt) {
      throw new BadRequestException('Không có yêu cầu xóa tài khoản nào đang chờ');
    }
    await this.prisma.user.update({
      where: { id: userId },
      data: { deletionScheduledAt: null },
    });
    return { cancelled: true };
  }
}
