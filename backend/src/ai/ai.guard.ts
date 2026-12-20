import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

@Injectable()
export class AiAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const expected = process.env.AI_AUTH_TOKEN ?? 'student-app-local-token';
    const headerToken =
      req.headers['x-api-token'] ??
      (typeof req.headers['authorization'] === 'string' &&
      req.headers['authorization'].startsWith('Bearer ')
        ? req.headers['authorization'].slice(7)
        : '');

    if (!headerToken || headerToken !== expected) {
      throw new UnauthorizedException('Token autentikasi tidak valid atau tidak ditemukan');
    }
    return true;
  }
}
