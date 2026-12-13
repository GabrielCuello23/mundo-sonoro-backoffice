type ErrorPayload = { code?: string; statusCode?: number; error?: { code?: string }; };
export function apiErrorMessage(payload: unknown, t: (key: string) => string): string {
  const data = payload as ErrorPayload | null;
  const code = data?.code ?? data?.error?.code;
  if (code === 'PAYMENT_VERIFICATION_PENDING') return t('apiPaymentVerifying');
  if (code === 'PRODUCER_FREE_ACCESS_BEAT_LIMIT') return t('producerFreeAccessBeatLimit');
  const status = data?.statusCode;
  if (status === 400 || status === 422) return t('apiInvalidRequest');
  if (status === 401) return t('apiSessionExpired');
  if (status === 403) return t('apiForbidden');
  if (status === 429) return t('apiRateLimited');
  return t('apiRequestFailed');
}
