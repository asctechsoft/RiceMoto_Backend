import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { VehiclesService } from './vehicles.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import { UpdateKmDto } from './dto/update-km.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('vehicles')
@UseGuards(JwtAuthGuard)
export class VehiclesController {
  constructor(private vehiclesService: VehiclesService) {}

  @Get()
  findAll(@CurrentUser('sub') userId: string) {
    return this.vehiclesService.findAll(userId);
  }

  @Post()
  create(@CurrentUser('sub') userId: string, @Body() dto: CreateVehicleDto) {
    return this.vehiclesService.create(userId, dto);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser('sub') userId: string) {
    return this.vehiclesService.findOne(id, userId);
  }

  @Put(':id')
  update(@Param('id') id: string, @CurrentUser('sub') userId: string, @Body() dto: UpdateVehicleDto) {
    return this.vehiclesService.update(id, userId, dto);
  }

  @Put(':id/km')
  updateKm(@Param('id') id: string, @CurrentUser('sub') userId: string, @Body() dto: UpdateKmDto) {
    return this.vehiclesService.updateKm(id, userId, dto);
  }

  @Put(':id/activate')
  activate(@Param('id') id: string, @CurrentUser('sub') userId: string) {
    return this.vehiclesService.activate(id, userId);
  }

  @Delete(':id')
  softDelete(@Param('id') id: string, @CurrentUser('sub') userId: string) {
    return this.vehiclesService.softDelete(id, userId);
  }

  @Get(':id/parts-history')
  getPartsHistory(@Param('id') id: string, @CurrentUser('sub') userId: string) {
    return this.vehiclesService.getPartsHistory(id, userId);
  }

  @Get(':id/stats')
  getStats(@Param('id') id: string, @CurrentUser('sub') userId: string) {
    return this.vehiclesService.getStats(id, userId);
  }
}
