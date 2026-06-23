import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { FirebaseAuthDto } from './dto/firebase-auth.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { GuestMigrateDto } from './dto/guest-migrate.dto';
import { Public } from '../../common/decorators/public.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Public()
  @Post('firebase')
  firebaseAuth(@Body() dto: FirebaseAuthDto) {
    return this.authService.verifyFirebaseToken(dto);
  }

  @Public()
  @Post('refresh')
  refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refreshToken(dto);
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  logout(@CurrentUser('sub') userId: string) {
    return this.authService.logout(userId);
  }

  @Post('guest-migrate')
  @UseGuards(JwtAuthGuard)
  guestMigrate(@CurrentUser('sub') userId: string, @Body() dto: GuestMigrateDto) {
    return this.authService.guestMigrate(userId, dto);
  }
}
