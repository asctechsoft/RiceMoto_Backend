import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import { UpdateKmDto } from './dto/update-km.dto';

const DEFAULT_REMINDERS = [
  { name: 'Thay nhớt máy', type: 'KM_BASED', thresholdKm: 3000, warnBeforeKm: 300 },
  { name: 'Thay lọc nhớt', type: 'KM_BASED', thresholdKm: 6000, warnBeforeKm: 500 },
  { name: 'Thay bugi', type: 'KM_BASED', thresholdKm: 10000, warnBeforeKm: 1000 },
  { name: 'Thay lọc gió', type: 'KM_BASED', thresholdKm: 10000, warnBeforeKm: 1000 },
  { name: 'Thay xích nhớt', type: 'KM_BASED', thresholdKm: 15000, warnBeforeKm: 1500 },
  { name: 'Thay má phanh trước', type: 'KM_BASED', thresholdKm: 20000, warnBeforeKm: 2000 },
  { name: 'Thay má phanh sau', type: 'KM_BASED', thresholdKm: 20000, warnBeforeKm: 2000 },
  { name: 'Kiểm tra lốp xe', type: 'KM_BASED', thresholdKm: 5000, warnBeforeKm: 500 },
  { name: 'Đăng kiểm', type: 'DATE_BASED', thresholdDays: 365, warnBeforeDays: 30 },
  { name: 'Bảo hiểm xe', type: 'DATE_BASED', thresholdDays: 365, warnBeforeDays: 30 },
];

@Injectable()
export class VehiclesService {
  constructor(private prisma: PrismaService) {}

  async findAll(userId: string) {
    const ownedVehicles = await this.prisma.vehicle.findMany({
      where: { ownerId: userId, deletedAt: null },
    });

    const sharedVehicles = await this.prisma.vehicleMember.findMany({
      where: { userId },
      include: { vehicle: true },
    });

    return [
      ...ownedVehicles.map(v => ({ ...v, role: 'OWNER' })),
      ...sharedVehicles
        .filter(m => m.vehicle.deletedAt === null)
        .map(m => ({ ...m.vehicle, role: m.role })),
    ];
  }

  async findOne(vehicleId: string, userId: string) {
    const vehicle = await this.prisma.vehicle.findFirst({
      where: { id: vehicleId, deletedAt: null },
    });
    if (!vehicle) throw new NotFoundException('Xe không tồn tại');

    const role = await this.getUserRole(vehicleId, userId);
    if (!role) throw new ForbiddenException('Không có quyền xem xe này');

    return { ...vehicle, role };
  }

  async create(userId: string, dto: CreateVehicleDto) {
    const vehicle = await this.prisma.vehicle.create({
      data: {
        ownerId: userId,
        ...dto,
        currentKm: dto.currentKm || 0,
      },
    });

    // Auto-create 10 default reminders
    await this.prisma.reminder.createMany({
      data: DEFAULT_REMINDERS.map(r => ({
        vehicleId: vehicle.id,
        name: r.name,
        type: r.type as any,
        thresholdKm: r.thresholdKm || null,
        warnBeforeKm: r.warnBeforeKm || null,
        lastResetKm: dto.currentKm || 0,
        thresholdDays: r.thresholdDays || null,
        warnBeforeDays: r.warnBeforeDays || null,
        isDefault: true,
      })),
    });

    return vehicle;
  }

  async update(vehicleId: string, userId: string, dto: UpdateVehicleDto) {
    await this.assertOwner(vehicleId, userId);
    return this.prisma.vehicle.update({ where: { id: vehicleId }, data: dto });
  }

  async updateKm(vehicleId: string, userId: string, dto: UpdateKmDto) {
    const vehicle = await this.prisma.vehicle.findUnique({ where: { id: vehicleId } });
    if (!vehicle) throw new NotFoundException('Xe không tồn tại');

    await this.assertEditorOrOwner(vehicleId, userId);

    return this.prisma.vehicle.update({
      where: { id: vehicleId },
      data: { currentKm: dto.currentKm },
    });
  }

  async activate(vehicleId: string, userId: string) {
    await this.assertOwner(vehicleId, userId);
    return this.prisma.vehicle.update({
      where: { id: vehicleId },
      data: { isActive: true },
    });
  }

  async softDelete(vehicleId: string, userId: string) {
    await this.assertOwner(vehicleId, userId);
    return this.prisma.vehicle.update({
      where: { id: vehicleId },
      data: { deletedAt: new Date(), isActive: false },
    });
  }

  async getPartsHistory(vehicleId: string, userId: string) {
    await this.assertAccess(vehicleId, userId);
    return this.prisma.expense.findMany({
      where: { vehicleId, type: 'PARTS' },
      orderBy: { expenseDate: 'desc' },
    });
  }

  async getStats(vehicleId: string, userId: string) {
    await this.assertAccess(vehicleId, userId);

    const [totalExpenses, fuelExpenses, expenseCount] = await Promise.all([
      this.prisma.expense.aggregate({
        where: { vehicleId },
        _sum: { amount: true },
      }),
      this.prisma.expense.findMany({
        where: { vehicleId, type: 'FUEL', liters: { not: null } },
        orderBy: { expenseDate: 'desc' },
        take: 10,
      }),
      this.prisma.expense.count({ where: { vehicleId } }),
    ]);

    return {
      totalExpenses: totalExpenses._sum.amount || 0,
      expenseCount,
      recentFuelEfficiency: fuelExpenses[0]?.fuelEfficiency || null,
    };
  }

  private async getUserRole(vehicleId: string, userId: string) {
    const vehicle = await this.prisma.vehicle.findFirst({
      where: { id: vehicleId },
    });
    if (vehicle?.ownerId === userId) return 'OWNER';

    const member = await this.prisma.vehicleMember.findFirst({
      where: { vehicleId, userId },
    });
    return member?.role || null;
  }

  private async assertOwner(vehicleId: string, userId: string) {
    const vehicle = await this.prisma.vehicle.findUnique({ where: { id: vehicleId } });
    if (!vehicle) throw new NotFoundException('Xe không tồn tại');
    if (vehicle.ownerId !== userId) throw new ForbiddenException('Chỉ chủ xe mới có quyền này');
  }

  private async assertEditorOrOwner(vehicleId: string, userId: string) {
    const role = await this.getUserRole(vehicleId, userId);
    if (!['OWNER', 'EDITOR'].includes(role)) {
      throw new ForbiddenException('Cần quyền Editor hoặc Owner');
    }
  }

  private async assertAccess(vehicleId: string, userId: string) {
    const role = await this.getUserRole(vehicleId, userId);
    if (!role) throw new ForbiddenException('Không có quyền truy cập xe này');
  }
}
