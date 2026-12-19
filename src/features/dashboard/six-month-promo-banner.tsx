import { useQuery } from '@tanstack/react-query';
import { Gift, Ticket } from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { useLanguage } from '@/providers/language-provider';
import { getProducerSubscription } from '@/features/settings/subscription-api';

export function SixMonthPromoBanner() {
  const user = useAuthStore((state) => state.user);
  const { t } = useLanguage();
  const subscription = useQuery({
    queryKey: ['producer-subscription'],
    queryFn: getProducerSubscription,
    enabled: user?.role === 'producer',
    refetchInterval: 30_000,
  });

  if (user?.role !== 'producer' || !subscription.data?.sixMonthPromoAvailable) return null;

  const publicUrl = import.meta.env.VITE_PUBLIC_APP_URL || 'https://mundosonoro.com';
  const redeemUrl = `${publicUrl}/subscribe?plan=PRO&mode=code`;

  return (
    <aside className="mb-6 flex flex-col gap-4 rounded-2xl border border-lime-300 bg-lime-50 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5 dark:border-lime-800 dark:bg-lime-950/30">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-lime-200 text-lime-800 dark:bg-lime-900 dark:text-lime-200">
          <Gift size={19} />
        </span>
        <div>
          <h2 className="font-bold text-slate-900 dark:text-white">{t('sixMonthPromoTitle')}</h2>
          <p className="mt-1 max-w-2xl text-sm leading-5 text-slate-600 dark:text-slate-300">{t('sixMonthPromoHint')}</p>
        </div>
      </div>
      <a
        href={redeemUrl}
        target="_blank"
        rel="noreferrer"
        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700 dark:bg-lime-300 dark:text-slate-950 dark:hover:bg-lime-200"
      >
        <Ticket size={16} />
        {t('sixMonthPromoAction')}
      </a>
    </aside>
  );
}
