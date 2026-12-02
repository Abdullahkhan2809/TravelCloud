
import {
  createParamDecorator,
  ExecutionContext,
} from '@nestjs/common';

import { MembershipRole } from '../../generated/prisma/enums.js';

export interface AuthenticatedUser {
  userId: string;
  tenantId: string;
  role: MembershipRole;
}

export const CurrentUser = createParamDecorator(
  (
    data: unknown,
    context: ExecutionContext,
  ): AuthenticatedUser => {
    const request = context
      .switchToHttp()
      .getRequest();

    return request.user;
  },
);
