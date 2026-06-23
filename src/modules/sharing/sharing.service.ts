import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInviteDto } from './dto/create-invite.dto';
import { NotificationsService } from '../notifications/notifications.service';
import dayjs from 'dayjs';

@Injectable()
export class SharingService {
  constructor(
    private prisma: PrismaService,
    private notifications: NotificationsService,
  ) {}

  async createInvite(ownerId: string, dto: CreateInviteDto) {
    const vehicle = await this.prisma.vehicle.findFirst({
      where: { id: dto.vehicleId, ownerId },
    });
    if (!vehicle) throw new ForbiddenException('Chỉ chủ xe mới có thể mời');

    if (!dto.phone && !dto.email) {
      throw new BadRequestException('Cần cung cấp phone hoặc email');
    }

    const invitedUser = await this.prisma.user.findFirst({
      where: dto.phone ? { phone: dto.phone } : { email: dto.email },
    });

    const invitation = await this.prisma.invitation.create({
      data: {
        vehicleId: dto.vehicleId,
        invitedById: ownerId,
        invitedUserId: invitedUser?.id || null,
        invitedPhone: dto.phone || null,
        invitedEmail: dto.email || null,
        role: dto.role,
        expiresAt: dayjs().add(7, 'day').toDate(),
      },
    });

    if (invitedUser) {
      await this.notifications.sendPush(
        invitedUser.id,
        'Lời mời chia sẻ xe',
        `Bạn được mời tham gia quản lý xe "${vehicle.name}"`,
        { screen: 'invitation', invitationId: invitation.id },
      );
    }

    return {
      ...invitation,
      inviteUrl: `${process.env.INVITE_BASE_URL}/${invitation.token}`,
    };
  }

  async getPendingInvitations(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    return this.prisma.invitation.findMany({
      where: {
        status: 'PENDING',
        expiresAt: { gte: new Date() },
        OR: [
          { invitedUserId: userId },
          ...(user?.phone ? [{ invitedPhone: user.phone }] : []),
          ...(user?.email ? [{ invitedEmail: user.email }] : []),
        ],
      },
      include: { vehicle: true, invitedBy: { select: { name: true, avatarUrl: true } } },
    });
  }

  async acceptInvitation(id: string, userId: string) {
    const invitation = await this.getInvitationOrThrow(id);

    await this.prisma.$transaction([
      this.prisma.invitation.update({ where: { id }, data: { status: 'ACCEPTED', invitedUserId: userId } }),
      this.prisma.vehicleMember.upsert({
        where: { vehicleId_userId: { vehicleId: invitation.vehicleId, userId } },
        update: { role: invitation.role },
        create: { vehicleId: invitation.vehicleId, userId, role: invitation.role },
      }),
    ]);

    return { accepted: true };
  }

  async declineInvitation(id: string, userId: string) {
    await this.getInvitationOrThrow(id);
    await this.prisma.invitation.update({ where: { id }, data: { status: 'DECLINED' } });
    return { declined: true };
  }

  async getMembers(vehicleId: string, userId: string) {
    await this.assertOwner(vehicleId, userId);
    return this.prisma.vehicleMember.findMany({
      where: { vehicleId },
      include: { user: { select: { id: true, name: true, phone: true, avatarUrl: true } } },
    });
  }

  async updateMemberRole(memberId: string, userId: string, role: string) {
    const member = await this.prisma.vehicleMember.findUnique({ where: { id: memberId } });
    if (!member) throw new NotFoundException('Thành viên không tồn tại');
    await this.assertOwner(member.vehicleId, userId);
    return this.prisma.vehicleMember.update({ where: { id: memberId }, data: { role: role as any } });
  }

  async removeMember(memberId: string, userId: string) {
    const member = await this.prisma.vehicleMember.findUnique({ where: { id: memberId } });
    if (!member) throw new NotFoundException('Thành viên không tồn tại');
    await this.assertOwner(member.vehicleId, userId);
    await this.prisma.vehicleMember.delete({ where: { id: memberId } });
    return { removed: true };
  }

  async getInviteByToken(token: string) {
    const invitation = await this.prisma.invitation.findUnique({
      where: { token },
      include: { vehicle: true, invitedBy: { select: { name: true } } },
    });
    if (!invitation || invitation.status !== 'PENDING' || invitation.expiresAt < new Date()) {
      throw new NotFoundException('Link mời không hợp lệ hoặc đã hết hạn');
    }
    return invitation;
  }

  private async getInvitationOrThrow(id: string) {
    const inv = await this.prisma.invitation.findUnique({ where: { id } });
    if (!inv) throw new NotFoundException('Lời mời không tồn tại');
    if (inv.status !== 'PENDING') throw new BadRequestException('Lời mời đã được xử lý');
    if (inv.expiresAt < new Date()) throw new BadRequestException('Lời mời đã hết hạn');
    return inv;
  }

  private async assertOwner(vehicleId: string, userId: string) {
    const vehicle = await this.prisma.vehicle.findUnique({ where: { id: vehicleId } });
    if (!vehicle || vehicle.ownerId !== userId) throw new ForbiddenException('Chỉ chủ xe mới có quyền này');
  }
}
