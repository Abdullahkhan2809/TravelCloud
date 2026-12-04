import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from '../guards/roles.guard.js';

function ctx(user: unknown): ExecutionContext {
  return {
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  const reflector = new Reflector();
  const guard = new RolesGuard(reflector);

  it('allows any authenticated user when no roles are required', () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    expect(guard.canActivate(ctx({ role: 'MEMBER' }))).toBe(true);
  });

  it('allows a listed role', () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue([
      'OWNER',
      'ADMIN',
    ]);
    expect(guard.canActivate(ctx({ role: 'ADMIN' }))).toBe(true);
  });

  it('rejects a role that is not listed', () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue([
      'OWNER',
      'ADMIN',
    ]);
    expect(() => guard.canActivate(ctx({ role: 'MEMBER' }))).toThrow(
      ForbiddenException,
    );
  });
});
