import { Module } from '@nestjs/common';
import { ExpensesController } from './expenses.controller';
import { ExpensesService } from './expenses.service';
import { ExpensesSideEffectsService } from './expenses-side-effects.service';

@Module({
  controllers: [ExpensesController],
  providers: [ExpensesService, ExpensesSideEffectsService],
  exports: [ExpensesService],
})
export class ExpensesModule {}
