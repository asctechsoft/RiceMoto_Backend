import { IsString, IsNotEmpty, IsEnum, IsInt, IsOptional, IsNumber, Min, IsDateString } from 'class-validator';

export enum ExpenseType {
  FUEL = 'FUEL',
  PARTS = 'PARTS',
  REPAIR = 'REPAIR',
  ADMIN = 'ADMIN',
}

export class CreateExpenseDto {
  @IsString()
  @IsNotEmpty()
  vehicleId: string;

  @IsEnum(ExpenseType)
  type: ExpenseType;

  @IsInt()
  @Min(0)
  amount: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  odometerKm?: number;

  @IsOptional()
  @IsNumber()
  liters?: number;

  @IsOptional()
  @IsString()
  stationName?: string;

  @IsOptional()
  @IsString()
  shopName?: string;

  @IsOptional()
  @IsString()
  partName?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  receiptUrl?: string;

  @IsOptional()
  @IsDateString()
  expenseDate?: string;
}
