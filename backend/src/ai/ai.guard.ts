import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';

@Injectable()
export class AiAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const expected = (process.env.AI_AUTH_TOKEN ?? '').trim();
    if (!expected) {
      throw new ServiceUnavailableException(
        'AI_AUTH_TOKEN belum dikonfigurasi di server',
      );
    }

    const req = context.switchToHttp().getRequest();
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
