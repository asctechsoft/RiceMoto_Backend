import { IsArray, IsOptional } from 'class-validator';

export class GuestMigrateDto {
  @IsOptional()
  @IsArray()
  vehicles?: any[];

  @IsOptional()
  @IsArray()
  expenses?: any[];

  @IsOptional()
  @IsArray()
  reminders?: any[];
}
