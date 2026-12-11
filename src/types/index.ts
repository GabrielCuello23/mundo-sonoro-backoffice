export type UserRole = 'superadmin' | 'admin' | 'staff' | 'producer' | 'buyer';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  username?: string | null;
  storeName?: string | null;
  bio?: string | null;
  emailVerified?: boolean;
  musicPreferences?: string[];
  surpriseMe?: boolean;
}

export interface DashboardStats {
  grossRevenue: number;
  revenueChange: number | null;
  orders: number;
  ordersChange: number | null;
  publishedBeats: number;
  pendingReviews: number;
}

export interface PublicationPoint {
  month: string;
  publishedBeats: number;
}

export interface RecentBeat {
  id: string;
  title: string;
  producer: string;
  username: string | null;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  createdAt: string;
}
