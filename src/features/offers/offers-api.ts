import { apiClient } from '@/lib/api-client';

export type OfferBundle = {
  id: string;
  name: string;
  description: string | null;
  licenseType: 'BASIC' | 'PREMIUM' | 'UNLIMITED' | 'EXCLUSIVE';
  priceCents: number;
  active: boolean;
  startsAt: string | null;
  expiresAt: string | null;
  items: Array<{ beatId: string; beat: { id: string; title: string; status: string } }>;
};
export type OfferCoupon = {
  id: string;
  code: string;
  description: string | null;
  discountType: 'PERCENTAGE' | 'FIXED';
  discountValue: number;
  minimumAmountCents: number;
  maxRedemptions: number | null;
  usedCount: number;
  active: boolean;
  startsAt: string | null;
  expiresAt: string | null;
  beats: Array<{ beatId: string; beat: { id: string; title: string } }>;
};

export type NegotiationMessage = {
  id: string;
  message: string;
  proposedAmountCents: number | null;
  createdAt: string;
  sender: { id: string; displayName: string; role: string; avatarUrl: string | null };
};

export type NegotiationOffer = {
  awaitingUserId: string;
  id: string;
  status: 'PENDING' | 'COUNTERED' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED' | 'CANCELLED';
  amountCents: number;
  originalPriceCents: number;
  message: string | null;
  expiresAt: string | null;
  acceptedAt: string | null;
  createdAt: string;
  updatedAt: string;
  buyer: { id: string; displayName: string; username: string | null; email: string | null };
  producer: { id: string; displayName: string; username: string | null };
  beat: { id: string; title: string; ownerId: string };
  license: { id: string; type: string; name: string; priceCents: number; deliveryFormat: string; terms: string | null };
  order: { id: string; status: string } | null;
  messages: NegotiationMessage[];
};

export async function getBundles() { return (await apiClient.get<OfferBundle[]>('/offers/bundles')).data; }
export async function getCoupons() { return (await apiClient.get<OfferCoupon[]>('/offers/coupons')).data; }
export async function createBundle(payload: unknown) { return (await apiClient.post<OfferBundle>('/offers/bundles', payload)).data; }
export async function updateBundle(id: string, payload: unknown) { return (await apiClient.patch<OfferBundle>(`/offers/bundles/${id}`, payload)).data; }
export async function deleteBundle(id: string) { return (await apiClient.delete(`/offers/bundles/${id}`)).data; }
export async function createCoupon(payload: unknown) { return (await apiClient.post<OfferCoupon>('/offers/coupons', payload)).data; }
export async function updateCoupon(id: string, payload: unknown) { return (await apiClient.patch<OfferCoupon>(`/offers/coupons/${id}`, payload)).data; }
export async function deleteCoupon(id: string) { return (await apiClient.delete(`/offers/coupons/${id}`)).data; }

export async function getNegotiations() { return (await apiClient.get<NegotiationOffer[]>('/offers')).data; }
export async function getNegotiation(id: string) { return (await apiClient.get<NegotiationOffer>(`/offers/${id}`)).data; }
export async function createNegotiation(payload: { beatId: string; licenseId: string; amountCents: number; message?: string; expiresAt?: string }) { return (await apiClient.post<NegotiationOffer>('/offers', payload)).data; }
export async function respondToNegotiation(id: string, payload: { action: 'ACCEPT' | 'REJECT' | 'COUNTER'; amountCents?: number; message?: string }) { return (await apiClient.post<NegotiationOffer>(`/offers/${id}/respond`, payload)).data; }
export async function sendNegotiationMessage(id: string, message: string) { return (await apiClient.post<NegotiationOffer>(`/offers/${id}/messages`, { message })).data; }
