import { Injectable, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service';
import { admin, initFirebase } from '../../config/firebase.config';
import { FirebaseAuthDto } from './dto/firebase-auth.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { GuestMigrateDto } from './dto/guest-migrate.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {
    initFirebase();
  }

  async verifyFirebaseToken(dto: FirebaseAuthDto) {
    let decoded: any;
    try {
      decoded = await admin.auth().verifyIdToken(dto.idToken);
    } catch {
      throw new UnauthorizedException('Firebase token không hợp lệ');
    }

    const { uid, phone_number, email, name, picture } = decoded;

    let user = await this.prisma.user.findFirst({
      where: {
        OR: [
          { firebaseUid: uid },
          ...(phone_number ? [{ phone: phone_number }] : []),
          ...(email ? [{ email }] : []),
        ],
      },
    });

    const isNewUser = !user;

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          firebaseUid: uid,
          phone: phone_number || null,
          email: email || null,
          name: name || null,
          avatarUrl: picture || null,
        },
      });
    } else if (!user.firebaseUid) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { firebaseUid: uid },
      });
    }

    const token = this.issueAccessToken(user);
    const refreshToken = this.issueRefreshToken(user);

    await this.prisma.user.update({
      where: { id: user.id },
      data: { refreshToken },
    });

    return { token, refreshToken, user, isNewUser };
  }

  async refreshToken(dto: RefreshTokenDto) {
    let payload: any;
    try {
      payload = this.jwtService.verify(dto.refreshToken, {
        secret: process.env.JWT_SECRET,
      });
    } catch {
      throw new UnauthorizedException('Refresh token không hợp lệ');
    }

    if (payload.type !== 'refresh') {
      throw new UnauthorizedException('Token không phải refresh token');
    }

    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user || user.refreshToken !== dto.refreshToken) {
      throw new UnauthorizedException('Refresh token đã hết hạn');
    }

    const token = this.issueAccessToken(user);
    const newRefreshToken = this.issueRefreshToken(user);

    await this.prisma.user.update({
      where: { id: user.id },
      data: { refreshToken: newRefreshToken },
    });

    return { token, refreshToken: newRefreshToken };
  }

  async logout(userId: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { fcmToken: null, refreshToken: null },
    });
    return { success: true };
  }

  async guestMigrate(userId: string, dto: GuestMigrateDto) {
    // TODO: implement bulk insert từ local guest data
    return { migrated: true };
  }

  private issueAccessToken(user: any) {
    return this.jwtService.sign(
      { sub: user.id, plan: user.plan },
      { expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as any },
    );
  }

  private issueRefreshToken(user: any) {
    return this.jwtService.sign(
      { sub: user.id, type: 'refresh' },
      { secret: process.env.JWT_SECRET, expiresIn: (process.env.JWT_REFRESH_EXPIRES_IN || '30d') as any },
    );
  }
}
