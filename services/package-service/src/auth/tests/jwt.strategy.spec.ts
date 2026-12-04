import { UnauthorizedException } from '@nestjs/common';
import { toAuthUser } from '../strategies/jwt.strategy.js';

const tenantId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const sub = '11111111-1111-4111-8111-111111111111';

describe('toAuthUser', () => {
  it('maps agency-service claims to request.user', () => {
    expect(toAuthUser({ sub, tenantId, role: 'ADMIN' })).toEqual({
      userId: sub,
      tenantId,
      role: 'ADMIN',
    });
  });

  it.each([
    ['missing tenantId', { sub, role: 'OWNER' }],
    ['non-uuid tenantId', { sub, tenantId: 'tenant-1', role: 'OWNER' }],
    ['unknown role', { sub, tenantId, role: 'SUPERUSER' }],
    ['non-uuid sub', { sub: 'abc', tenantId, role: 'OWNER' }],
  ])('rejects %s', (_label, payload) => {
    expect(() => toAuthUser(payload as never)).toThrow(UnauthorizedException);
  });
});
