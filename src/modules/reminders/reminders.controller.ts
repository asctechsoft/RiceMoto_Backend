import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { RemindersService } from './reminders.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('reminders')
@UseGuards(JwtAuthGuard)
export class RemindersController {
  constructor(private remindersService: RemindersService) {}

  @Get()
  findAll(@CurrentUser('sub') userId: string, @Query('vehicleId') vehicleId: string) {
    return this.remindersService.findAll(userId, vehicleId);
  }

  @Post()
  create(@CurrentUser('sub') userId: string, @Body() dto: any) {
    return this.remindersService.create(userId, dto);
  }

  @Put(':id')
  update(@Param('id') id: string, @CurrentUser('sub') userId: string, @Body() dto: any) {
    return this.remindersService.update(id, userId, dto);
  }

  @Put(':id/complete')
  complete(@Param('id') id: string, @CurrentUser('sub') userId: string) {
    return this.remindersService.complete(id, userId);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser('sub') userId: string) {
    return this.remindersService.remove(id, userId);
  }
}
