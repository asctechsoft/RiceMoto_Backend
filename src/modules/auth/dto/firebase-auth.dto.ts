import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class FirebaseAuthDto {
  @IsString()
  @IsNotEmpty()
  idToken: string;

  @IsOptional()
  @IsString()
  guestData?: string;
}
