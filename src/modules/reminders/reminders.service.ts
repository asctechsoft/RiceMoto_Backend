import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class RemindersService {
  constructor(private prisma: PrismaService) {}

  async findAll(userId: string, vehicleId: string) {
    await this.assertAccess(vehicleId, userId);
    return this.prisma.reminder.findMany({
      where: { vehicleId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async create(userId: string, dto: any) {
    await this.assertOwner(dto.vehicleId, userId);
    return this.prisma.reminder.create({ data: dto });
  }

  async update(id: string, userId: string, dto: any) {
    const reminder = await this.findReminderOrThrow(id);
    await this.assertOwner(reminder.vehicleId, userId);
    return this.prisma.reminder.update({ where: { id }, data: dto });
  }

  async complete(id: string, userId: string) {
    const reminder = await this.findReminderOrThrow(id);
    await this.assertOwner(reminder.vehicleId, userId);

    const vehicle = await this.prisma.vehicle.findUnique({ where: { id: reminder.vehicleId } });

    return this.prisma.reminder.update({
      where: { id },
      data: {
        status: 'COMPLETED',
        lastResetKm: vehicle?.currentKm ?? reminder.lastResetKm,
        lastResetDate: new Date(),
      },
    });
  }

  async remove(id: string, userId: string) {
    const reminder = await this.findReminderOrThrow(id);
    await this.assertOwner(reminder.vehicleId, userId);
    await this.prisma.reminder.delete({ where: { id } });
    return { deleted: true };
  }

  private async findReminderOrThrow(id: string) {
    const r = await this.prisma.reminder.findUnique({ where: { id } });
    if (!r) throw new NotFoundException('Reminder không tồn tại');
    return r;
  }

  private async assertOwner(vehicleId: string, userId: string) {
    const vehicle = await this.prisma.vehicle.findUnique({ where: { id: vehicleId } });
    if (!vehicle) throw new NotFoundException('Xe không tồn tại');
    if (vehicle.ownerId !== userId) throw new ForbiddenException('Chỉ chủ xe mới có quyền này');
  }

  private async assertAccess(vehicleId: string, userId: string) {
    const vehicle = await this.prisma.vehicle.findUnique({ where: { id: vehicleId } });
    if (vehicle?.ownerId === userId) return;
    const member = await this.prisma.vehicleMember.findFirst({ where: { vehicleId, userId } });
    if (!member) throw new ForbiddenException('Không có quyền truy cập');
  }
}
