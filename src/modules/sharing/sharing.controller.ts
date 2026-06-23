import { Controller, Post, Get, Put, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { SharingService } from './sharing.service';
import { CreateInviteDto } from './dto/create-invite.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { IsEnum } from 'class-validator';

class UpdateRoleDto {
  @IsEnum(['EDITOR', 'VIEWER'])
  role: 'EDITOR' | 'VIEWER';
}

@Controller('sharing')
@UseGuards(JwtAuthGuard)
export class SharingController {
  constructor(private sharingService: SharingService) {}

  @Post('invite')
  createInvite(@CurrentUser('sub') userId: string, @Body() dto: CreateInviteDto) {
    return this.sharingService.createInvite(userId, dto);
  }

  @Get('invitations/pending')
  getPendingInvitations(@CurrentUser('sub') userId: string) {
    return this.sharingService.getPendingInvitations(userId);
  }

  @Post('invitations/:id/accept')
  acceptInvitation(@Param('id') id: string, @CurrentUser('sub') userId: string) {
    return this.sharingService.acceptInvitation(id, userId);
  }

  @Post('invitations/:id/decline')
  declineInvitation(@Param('id') id: string, @CurrentUser('sub') userId: string) {
    return this.sharingService.declineInvitation(id, userId);
  }

  @Get('vehicles/:vehicleId/members')
  getMembers(@Param('vehicleId') vehicleId: string, @CurrentUser('sub') userId: string) {
    return this.sharingService.getMembers(vehicleId, userId);
  }

  @Put('members/:memberId/role')
  updateMemberRole(
    @Param('memberId') memberId: string,
    @CurrentUser('sub') userId: string,
    @Body() dto: UpdateRoleDto,
  ) {
    return this.sharingService.updateMemberRole(memberId, userId, dto.role);
  }

  @Delete('members/:memberId')
  removeMember(@Param('memberId') memberId: string, @CurrentUser('sub') userId: string) {
    return this.sharingService.removeMember(memberId, userId);
  }

  @Public()
  @Get('invite/:token')
  getInviteByToken(@Param('token') token: string) {
    return this.sharingService.getInviteByToken(token);
  }
}
