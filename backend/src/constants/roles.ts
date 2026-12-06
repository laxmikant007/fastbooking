/** The six roles enforced across the platform (spec §6.5). */
export enum Role {
  SUPER_ADMIN = "SUPER_ADMIN",
  BUSINESS_OWNER = "BUSINESS_OWNER",
  BRANCH_MANAGER = "BRANCH_MANAGER",
  RECEPTIONIST = "RECEPTIONIST",
  SERVICE_PROVIDER = "SERVICE_PROVIDER",
  CUSTOMER = "CUSTOMER",
}

export const ALL_ROLES = Object.values(Role);

/** Every non-customer role (internal staff). */
export const STAFF_ROLES = [
  Role.SUPER_ADMIN, Role.BUSINESS_OWNER, Role.BRANCH_MANAGER, Role.RECEPTIONIST, Role.SERVICE_PROVIDER,
];
/** Roles allowed to create/modify business configuration. */
export const MANAGER_ROLES = [Role.SUPER_ADMIN, Role.BUSINESS_OWNER, Role.BRANCH_MANAGER];

/** Roles that administer a business (full business scope). */
export const BUSINESS_ADMIN_ROLES = [Role.BUSINESS_OWNER] as const;
/** Roles constrained to their allowedBranchIds. */
export const BRANCH_SCOPED_ROLES = [Role.BRANCH_MANAGER, Role.RECEPTIONIST, Role.SERVICE_PROVIDER] as const;
