import { Controller, Get, Put, Post, Body, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { UpdateNotificationsDto } from './dto/update-notifications.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { IsString, IsNotEmpty } from 'class-validator';

class UpdateFcmTokenDto {
  @IsString()
  @IsNotEmpty()
  fcmToken: string;
}

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('me')
  getMe(@CurrentUser('sub') userId: string) {
    return this.usersService.getMe(userId);
  }

  @Put('me')
  updateMe(@CurrentUser('sub') userId: string, @Body() dto: UpdateUserDto) {
    return this.usersService.updateMe(userId, dto);
  }

  @Put('me/notifications')
  updateNotifications(@CurrentUser('sub') userId: string, @Body() dto: UpdateNotificationsDto) {
    return this.usersService.updateNotifications(userId, dto);
  }

  @Put('me/fcm-token')
  updateFcmToken(@CurrentUser('sub') userId: string, @Body() dto: UpdateFcmTokenDto) {
    return this.usersService.updateFcmToken(userId, dto.fcmToken);
  }

  @Post('me/delete-request')
  requestDeletion(@CurrentUser('sub') userId: string) {
    return this.usersService.requestDeletion(userId);
  }

  @Post('me/cancel-deletion')
  cancelDeletion(@CurrentUser('sub') userId: string) {
    return this.usersService.cancelDeletion(userId);
  }
}
