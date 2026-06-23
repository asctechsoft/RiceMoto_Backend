import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { QueryExpenseDto } from './dto/query-expense.dto';
import { ExpensesSideEffectsService } from './expenses-side-effects.service';
import { paginate } from '../../common/utils/pagination.util';

@Injectable()
export class ExpensesService {
  constructor(
    private prisma: PrismaService,
    private sideEffects: ExpensesSideEffectsService,
  ) {}

  async findAll(userId: string, query: QueryExpenseDto) {
    const { vehicleId, type, search, startDate, endDate, page = 1, limit = 20 } = query;

    const vehicleIds = vehicleId
      ? [vehicleId]
      : await this.getUserVehicleIds(userId);

    const where: any = {
      vehicleId: { in: vehicleIds },
    };

    if (type) where.type = type;
    if (search) {
      where.OR = [
        { stationName: { contains: search, mode: 'insensitive' } },
        { shopName: { contains: search, mode: 'insensitive' } },
        { partName: { contains: search, mode: 'insensitive' } },
        { notes: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (startDate || endDate) {
      where.expenseDate = {};
      if (startDate) where.expenseDate.gte = new Date(startDate);
      if (endDate) where.expenseDate.lte = new Date(endDate);
    }

    const [total, items] = await Promise.all([
      this.prisma.expense.count({ where }),
      this.prisma.expense.findMany({
        where,
        orderBy: { expenseDate: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return paginate(items, total, page, limit);
  }

  async findOne(id: string, userId: string) {
    const expense = await this.prisma.expense.findUnique({ where: { id } });
    if (!expense) throw new NotFoundException('Chi phí không tồn tại');

    await this.assertAccess(expense.vehicleId, userId);
    return expense;
  }

  async create(userId: string, dto: CreateExpenseDto) {
    await this.assertEditorOrOwner(dto.vehicleId, userId);

    let fuelEfficiency: number | null = null;
    if (dto.type === 'FUEL' && dto.liters && dto.odometerKm) {
      const lastFuel = await this.prisma.expense.findFirst({
        where: { vehicleId: dto.vehicleId, type: 'FUEL', odometerKm: { not: null } },
        orderBy: { expenseDate: 'desc' },
      });
      if (lastFuel?.odometerKm) {
        fuelEfficiency = (dto.odometerKm - lastFuel.odometerKm) / dto.liters;
      }
    }

    const expense = await this.prisma.expense.create({
      data: {
        ...dto,
        userId,
        expenseDate: dto.expenseDate ? new Date(dto.expenseDate) : new Date(),
        fuelEfficiency,
      },
    });

    await this.sideEffects.handleAfterCreate(expense);
    return expense;
  }

  async update(id: string, userId: string, dto: Partial<CreateExpenseDto>) {
    const expense = await this.prisma.expense.findUnique({ where: { id } });
    if (!expense) throw new NotFoundException('Chi phí không tồn tại');

    await this.assertEditorOrOwner(expense.vehicleId, userId);

    return this.prisma.expense.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string, userId: string) {
    const expense = await this.prisma.expense.findUnique({ where: { id } });
    if (!expense) throw new NotFoundException('Chi phí không tồn tại');

    await this.assertEditorOrOwner(expense.vehicleId, userId);
    await this.prisma.expense.delete({ where: { id } });
    return { deleted: true };
  }

  async getSummary(userId: string, vehicleId?: string) {
    const vehicleIds = vehicleId
      ? [vehicleId]
      : await this.getUserVehicleIds(userId);

    const result = await this.prisma.expense.groupBy({
      by: ['type'],
      where: { vehicleId: { in: vehicleIds } },
      _sum: { amount: true },
      _count: true,
    });

    return result;
  }

  async getStations(userId: string) {
    const vehicleIds = await this.getUserVehicleIds(userId);
    const items = await this.prisma.expense.findMany({
      where: { vehicleId: { in: vehicleIds }, stationName: { not: null } },
      select: { stationName: true },
      distinct: ['stationName'],
    });
    return items.map(i => i.stationName);
  }

  async getShops(userId: string) {
    const vehicleIds = await this.getUserVehicleIds(userId);
    const items = await this.prisma.expense.findMany({
      where: { vehicleId: { in: vehicleIds }, shopName: { not: null } },
      select: { shopName: true },
      distinct: ['shopName'],
    });
    return items.map(i => i.shopName);
  }

  private async getUserVehicleIds(userId: string): Promise<string[]> {
    const [owned, shared] = await Promise.all([
      this.prisma.vehicle.findMany({
        where: { ownerId: userId, deletedAt: null },
        select: { id: true },
      }),
      this.prisma.vehicleMember.findMany({
        where: { userId },
        select: { vehicleId: true },
      }),
    ]);
    return [...owned.map(v => v.id), ...shared.map(m => m.vehicleId)];
  }

  private async assertAccess(vehicleId: string, userId: string) {
    const vehicle = await this.prisma.vehicle.findUnique({ where: { id: vehicleId } });
    if (vehicle?.ownerId === userId) return;
    const member = await this.prisma.vehicleMember.findFirst({ where: { vehicleId, userId } });
    if (!member) throw new ForbiddenException('Không có quyền truy cập');
  }

  private async assertEditorOrOwner(vehicleId: string, userId: string) {
    const vehicle = await this.prisma.vehicle.findUnique({ where: { id: vehicleId } });
    if (vehicle?.ownerId === userId) return;
    const member = await this.prisma.vehicleMember.findFirst({ where: { vehicleId, userId } });
    if (!member || !['OWNER', 'EDITOR'].includes(member.role)) {
      throw new ForbiddenException('Cần quyền Editor hoặc Owner');
    }
  }
}
