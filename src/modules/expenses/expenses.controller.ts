import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ExpensesService } from './expenses.service';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { QueryExpenseDto } from './dto/query-expense.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('expenses')
@UseGuards(JwtAuthGuard)
export class ExpensesController {
  constructor(private expensesService: ExpensesService) {}

  @Get()
  findAll(@CurrentUser('sub') userId: string, @Query() query: QueryExpenseDto) {
    return this.expensesService.findAll(userId, query);
  }

  @Get('summary')
  getSummary(@CurrentUser('sub') userId: string, @Query('vehicleId') vehicleId?: string) {
    return this.expensesService.getSummary(userId, vehicleId);
  }

  @Get('stations')
  getStations(@CurrentUser('sub') userId: string) {
    return this.expensesService.getStations(userId);
  }

  @Get('shops')
  getShops(@CurrentUser('sub') userId: string) {
    return this.expensesService.getShops(userId);
  }

  @Post()
  create(@CurrentUser('sub') userId: string, @Body() dto: CreateExpenseDto) {
    return this.expensesService.create(userId, dto);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser('sub') userId: string) {
    return this.expensesService.findOne(id, userId);
  }

  @Put(':id')
  update(@Param('id') id: string, @CurrentUser('sub') userId: string, @Body() dto: Partial<CreateExpenseDto>) {
    return this.expensesService.update(id, userId, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser('sub') userId: string) {
    return this.expensesService.remove(id, userId);
  }
}
