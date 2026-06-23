import { IsBoolean, IsOptional } from 'class-validator';

export class UpdateNotificationsDto {
  @IsOptional()
  @IsBoolean()
  notifyReminders?: boolean;

  @IsOptional()
  @IsBoolean()
  notifyExpenses?: boolean;

  @IsOptional()
  @IsBoolean()
  notifyInvitations?: boolean;
}
