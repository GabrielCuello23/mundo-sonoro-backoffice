import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink, Medal, Music2, ShoppingBag, Trophy } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { capitalizeFirstLetter, formatCurrency, formatNumber } from '@/lib/utils';
import { getRankings } from './rankings-api';
import { useLanguage } from '@/providers/language-provider';

const publicAppUrl = (import.meta.env.VITE_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/$/, '');

function rankClass(rank: number) {
  if (rank === 1) return 'bg-amber-100 text-amber-700';
  if (rank === 2) return 'bg-slate-200 text-slate-700';
  if (rank === 3) return 'bg-orange-100 text-orange-700';
  return 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300';
}

export function RankingsPage() {
  const { t, language } = useLanguage();
  const { data, isLoading, isError } = useQuery({ queryKey: ['rankings'], queryFn: getRankings });
  if (isLoading) return <div className="space-y-4"><div className="h-10 w-64 animate-pulse rounded bg-slate-200 dark:bg-slate-800" /><div className="grid gap-6 lg:grid-cols-2"><div className="h-96 animate-pulse rounded-xl bg-white dark:bg-slate-900" /><div className="h-96 animate-pulse rounded-xl bg-white dark:bg-slate-900" /></div></div>;
  if (isError || !data) return <Card><CardContent className="py-16 text-center text-sm text-red-600">{t('rankingsLoadError')}</CardContent></Card>;
  return <div className="space-y-6">
    <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-600">{t('communityInMotion')}</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">{t('rankings')}</h1><p className="mt-1 text-sm text-slate-500">{t('rankingsDescription')}</p></div>
    <div className="grid gap-6 xl:grid-cols-2">
      <RankingCard title={t('topPublishers')} subtitle={t('topPublishersHint')} icon={<Music2 className="text-brand-600" size={21} />}>
        {data.topPublishers.map((producer) => <RankingRow key={producer.id} rank={producer.rank} name={producer.storeName || producer.displayName} username={producer.username} href={producer.username ? `${publicAppUrl}/${encodeURIComponent(producer.username)}` : undefined}><Badge className="bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">{formatNumber(producer.publishedBeats)} {t('beats')}</Badge></RankingRow>)}
        {data.topPublishers.length === 0 && <EmptyRanking />}
      </RankingCard>
      <RankingCard title={t('topSellers')} subtitle={t('topSellersHint')} icon={<ShoppingBag className="text-coral-600" size={21} />}>
        {data.topSellers.map((producer) => <RankingRow key={producer.id} rank={producer.rank} name={producer.storeName || producer.displayName} username={producer.username} href={producer.username ? `${publicAppUrl}/${encodeURIComponent(producer.username)}` : undefined}><div className="text-right"><Badge className="bg-coral-50 text-coral-700 dark:bg-coral-500/10 dark:text-coral-300">{formatNumber(producer.sales)} {t('sales')}</Badge><p className="mt-1 text-[11px] text-slate-500">{formatCurrency(producer.revenue)}</p></div></RankingRow>)}
        {data.topSellers.length === 0 && <EmptyRanking />}
      </RankingCard>
    </div>
    <p className="text-xs text-slate-400">{t('updatedAt')}: {new Intl.DateTimeFormat(language === 'es' ? 'es-AR' : language, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(data.generatedAt))}. {t('paidOrdersOnly')}</p>
  </div>;
}

function RankingCard({ title, subtitle, icon, children }: { title: string; subtitle: string; icon: ReactNode; children: ReactNode }) {
  return <Card><CardHeader><div><CardTitle className="flex items-center gap-2"><Trophy className="text-amber-500" size={19} /> {title}</CardTitle><p className="mt-1 text-xs text-slate-500">{subtitle}</p></div>{icon}</CardHeader><CardContent className="space-y-2">{children}</CardContent></Card>;
}

function RankingRow({ rank, name, username, href, children }: { rank: number; name: string; username: string | null; href?: string; children: ReactNode }) {
  const { t } = useLanguage();
  const content = <><span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${rankClass(rank)}`}>{rank <= 3 ? <Medal size={16} /> : rank}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{capitalizeFirstLetter(name)}</p><p className="truncate text-xs text-slate-500">{username ? `@${username}` : t('noPublicUsername')}</p></div>{children}{href && <ExternalLink className="shrink-0 text-slate-400" size={15} />}</>;
  return href ? <a href={href} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 transition hover:border-brand-300 dark:border-slate-700">{content}</a> : <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">{content}</div>;
}

function EmptyRanking() {
  const { t } = useLanguage();
  return <p className="py-10 text-center text-sm text-slate-500">{t('noRankingData')}</p>;
}
