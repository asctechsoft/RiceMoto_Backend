import { Controller, Post, Get, Body, UseGuards } from '@nestjs/common';
import { ScanService } from './scan.service';
import { ProcessScanDto } from './dto/process-scan.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('scan')
@UseGuards(JwtAuthGuard)
export class ScanController {
  constructor(private scanService: ScanService) {}

  @Post('presign')
  getPresignUrl(@CurrentUser('sub') userId: string) {
    return this.scanService.getPresignUrl(userId);
  }

  @Post('process')
  requestScan(@CurrentUser('sub') userId: string, @Body() dto: ProcessScanDto) {
    return this.scanService.requestScan(userId, dto);
  }

  @Get('usage')
  getScanUsage(@CurrentUser('sub') userId: string) {
    return this.scanService.getScanUsage(userId);
  }
}
