import { IsInt, Min } from 'class-validator';

export class UpdateKmDto {
  @IsInt()
  @Min(0)
  currentKm: number;
}
