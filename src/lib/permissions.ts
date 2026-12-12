import type { UserRole } from "@/types";

export type Role = UserRole;

export const permissions = {
  superadmin: [
    "dashboard",
    "users",
    "launchWaitlist",
    "producers",
    "orders",
    "payments",
    "afterSales",
    "playlists",
    "rewards",
    "moderation",
    "recommendations",
    "rankings",
    "subscriptionTickets",
    "audit",
    "youtubeProducers",
    "settings",
    "profile",
    "licenses",
  ],
  admin: ["profile", "purchases", "playlists", "rankings"],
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
