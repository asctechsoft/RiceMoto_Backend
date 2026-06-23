import { IsString, IsNotEmpty } from 'class-validator';

export class ProcessScanDto {
  @IsString()
  @IsNotEmpty()
  imageUrl: string;

  @IsString()
  @IsNotEmpty()
  vehicleId: string;
}
