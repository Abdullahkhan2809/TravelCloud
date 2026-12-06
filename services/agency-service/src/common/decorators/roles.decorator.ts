import { SetMetadata } from '@nestjs/common';
import { AgencyRole } from '../../auth/auth-user.js';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: AgencyRole[]) => SetMetadata(ROLES_KEY, roles);