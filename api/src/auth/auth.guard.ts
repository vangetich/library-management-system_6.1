import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { db } from '../prisma/db.js';

export interface AuthUser {
  id: number;
  email: string;
  role: string;
}

export interface AuthedRequest {
  headers: Record<string, string | string[] | undefined>;
  user?: AuthUser;
}

/**
 * Lightweight demo auth: the caller identifies itself with an `x-user-id`
 * header and we load that user. NOT secure - replace with JWT/session auth
 * before this goes anywhere real. The rest of the code only depends on
 * `req.user`, so swapping this guard is the only change needed.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const raw = req.headers['x-user-id'];
    const id = Number(Array.isArray(raw) ? raw[0] : raw);
    if (!Number.isInteger(id)) {
      throw new UnauthorizedException('Missing or invalid x-user-id header');
    }

    const user = await db.orm.public.User.where({ id }).first();
    if (!user) throw new UnauthorizedException('Unknown user');

    req.user = { id: user.id, email: user.email, role: user.role };
    return true;
  }
}
