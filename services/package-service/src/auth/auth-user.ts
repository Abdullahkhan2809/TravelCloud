/** Roles issued by agency-service (MembershipRole enum there). */
export const AGENCY_ROLES = ['OWNER', 'ADMIN', 'MEMBER'] as const;
export type AgencyRole = (typeof AGENCY_ROLES)[number];

/** Claims agency-service puts in its access token. */
export interface AgencyJwtPayload {
  sub: string;
  tenantId: string;
  role: string;
  iat?: number;
  exp?: number;
}

/** What request.user holds after the token is verified. */
export interface AuthUser {
  userId: string;
  tenantId: string;
  role: AgencyRole;
}
