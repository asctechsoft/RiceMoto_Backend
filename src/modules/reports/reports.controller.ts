import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('reports')
@UseGuards(JwtAuthGuard)
export class ReportsController {
  constructor(private reportsService: ReportsService) {}

  @Get('monthly')
  getMonthly(
    @CurrentUser('sub') userId: string,
    @Query('vehicleId') vehicleId: string,
    @Query('year') year: string,
    @Query('month') month: string,
  ) {
    return this.reportsService.getMonthly(userId, vehicleId, +year, +month);
  }

  @Get('quarterly')
  getQuarterly(
    @CurrentUser('sub') userId: string,
    @Query('vehicleId') vehicleId: string,
    @Query('year') year: string,
    @Query('quarter') quarter: string,
  ) {
    return this.reportsService.getQuarterly(userId, vehicleId, +year, +quarter);
  }

  @Get('yearly')
  getYearly(
    @CurrentUser('sub') userId: string,
    @Query('vehicleId') vehicleId: string,
    @Query('year') year: string,
  ) {
    return this.reportsService.getYearly(userId, vehicleId, +year);
  }

  @Get('custom')
  getCustom(
    @CurrentUser('sub') userId: string,
    @Query('vehicleId') vehicleId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ) {
    return this.reportsService.getCustom(userId, vehicleId, startDate, endDate);
  }

  @Get('drilldown')
  getDrilldown(
    @CurrentUser('sub') userId: string,
    @Query('vehicleId') vehicleId: string,
    @Query('type') type: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ) {
    return this.reportsService.getDrilldown(userId, vehicleId, type, startDate, endDate);
  }
}
