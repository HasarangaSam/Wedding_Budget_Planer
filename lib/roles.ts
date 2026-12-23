import type { Role } from "@/lib/models/member";

const rank: Record<Role, number> = { viewer: 1, editor: 2, owner: 3 };

/** True when `role` is at least `min`. Pure, unit tested. */
export function hasRole(role: Role, min: Role): boolean {
  return rank[role] >= rank[min];
}

export const canEdit = (role: Role) => hasRole(role, "editor");
export const isOwner = (role: Role) => role === "owner";
