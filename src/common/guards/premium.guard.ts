import { Injectable, ExecutionContext, ForbiddenException } from '@nestjs/common';

@Injectable()
export class PremiumGuard {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (user?.plan !== 'PREMIUM') {
      throw new ForbiddenException('Tính năng này yêu cầu gói Premium');
    }

    return true;
  }
}
