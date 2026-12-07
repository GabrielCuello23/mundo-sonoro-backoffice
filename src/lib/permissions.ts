import type { UserRole } from "@/types";

export type Role = UserRole;

export const permissions = {
  superadmin: [
    "dashboard",
    "users",
    "producers",
    "catalog",
    "products",
    "orders",
    "payments",
    "afterSales",
    "files",
    "playlists",
    "rewards",
    "moderation",
    "rankings",
    "subscriptionTickets",
    "audit",
    "settings",
    "profile",
    "licenses",
  ],
  staff: ["producers", "playlists", "rankings", "profile"],
  producer: [
    "dashboard",
    "catalog",
    "products",
    "memberships",
    "offers",
    "orders",
    "files",
    "playlists",
    "rewards",
    "rankings",
    "profile",
    "licenses",
    "landing",
  ],
  buyer: [
    "dashboard",
    "profile",
    "purchases",
    "offers",
    "playlists",
    "rankings",
  ],
} as const satisfies Record<Role, readonly string[]>;

export function canAccess(role: Role, resource: string) {
  return (permissions[role] as readonly string[]).includes(resource);
}
