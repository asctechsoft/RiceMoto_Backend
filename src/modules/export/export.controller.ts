import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { ExportService } from './export.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { IsString } from 'class-validator';

class ExportDto {
  @IsString()
  vehicleId: string;

  @IsString()
  startDate: string;

  @IsString()
  endDate: string;
}

@Controller('export')
@UseGuards(JwtAuthGuard)
export class ExportController {
  constructor(private exportService: ExportService) {}

  @Post('csv')
  exportCsv(@CurrentUser('sub') userId: string, @Body() dto: ExportDto) {
    return this.exportService.exportCsv(userId, dto.vehicleId, dto.startDate, dto.endDate);
  }

  @Post('pdf')
  exportPdf(@CurrentUser('sub') userId: string, @Body() dto: ExportDto) {
    return this.exportService.exportPdf(userId, dto.vehicleId, dto.startDate, dto.endDate);
  }
}
