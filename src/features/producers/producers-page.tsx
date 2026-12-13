import { CalendarPlus, ExternalLink, Gift, Loader2, Music2, Search, ShieldCheck, Users, X, BarChart3, MailCheck, TicketCheck, CreditCard } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { getProducerAnalytics, getProducers, grantProducerFreeAccess, revokeProducerFreeAccess, type ProducerSummary } from './producers-api';
import { useLanguage } from '@/providers/language-provider';
import { useAuthStore } from '@/stores/auth-store';
import { getApiErrorMessage } from '@/lib/auth';
import { capitalizeFirstLetter } from '@/lib/utils';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const DEFAULT_PAGE_SIZE = 5;
const publicAppUrl = (import.meta.env.VITE_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/$/, '');

function formatDate(value: string, language: string): string {
  return new Intl.DateTimeFormat(language, { dateStyle: 'medium' }).format(new Date(value));
}

export function ProducersPage() {
  const { t, language } = useLanguage();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [paymentSource, setPaymentSource] = useState<'all' | 'paid' | 'code' | 'free' | 'unpaid'>('all');
  const [emailVerification, setEmailVerification] = useState('all');
  const currentUser = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['producers', page, pageSize, debouncedSearch, paymentSource, emailVerification],
    queryFn: () => getProducers(page, pageSize, debouncedSearch, paymentSource, emailVerification),
    refetchInterval: 30_000,
  });
  const analytics = useQuery({ queryKey: ['producer-analytics'], queryFn: getProducerAnalytics, refetchInterval: 30_000 });
  const producers = data?.items ?? [];
  const chartData = (analytics.data?.monthlyRegistrations ?? []).map((item) => ({
    ...item,
    monthLabel: new Intl.DateTimeFormat(language, { month: 'short', timeZone: 'UTC' }).format(new Date(item.month)),
  }));
  const accessChartData = analytics.data ? [
    { source: t('paidMonth'), count: analytics.data.activePaid },
    { source: t('paidWithCode'), count: analytics.data.activeCodes },
    { source: t('manualFreeAccess'), count: analytics.data.activeFreeAccess },
    { source: t('activeTrials'), count: analytics.data.activeTrials },
    { source: t('withoutActivePayment'), count: Math.max(0, analytics.data.total - analytics.data.activePaid - analytics.data.activeCodes - analytics.data.activeFreeAccess - analytics.data.activeTrials) },
  ] : [];

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [search]);

  useEffect(() => {
    if (error) toast.error(getApiErrorMessage(error));
  }, [error]);

  useEffect(() => {
    const totalPages = data?.pagination.totalPages ?? 0;
    if (totalPages > 0 && page > totalPages) setPage(totalPages);
  }, [data?.pagination.totalPages, page]);

  const grantMutation = useMutation({
    mutationFn: ({ id, months }: { id: string; months: number }) => grantProducerFreeAccess(id, months),
    onSuccess: () => {
      toast.success(t('freeGranted'));
      queryClient.invalidateQueries({ queryKey: ['producers'] });
    },
    onError: (mutationError) => toast.error(getApiErrorMessage(mutationError)),
  });
  const revokeMutation = useMutation({
    mutationFn: revokeProducerFreeAccess,
    onSuccess: () => {
      toast.success(t('freeRevoked'));
      queryClient.invalidateQueries({ queryKey: ['producers'] });
    },
    onError: (mutationError) => toast.error(getApiErrorMessage(mutationError)),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{t('producers')}</h1>
          <p className="mt-1 text-sm text-slate-500">{t('producersDescription')}</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 text-slate-400" size={17} />
          <Input value={search} onChange={(event) => setSearch(event.target.value)} className="pl-9" placeholder={t('searchProducer')} />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label={t('totalProducers')} value={analytics.data?.total} language={language} icon={<Users size={18} />} />
        <MetricCard label={t('paidMonthProducers')} value={analytics.data?.activePaid} language={language} icon={<CreditCard size={18} />} />
        <MetricCard label={t('codeAccessProducers')} value={analytics.data?.activeCodes} language={language} icon={<TicketCheck size={18} />} />
        <MetricCard label={t('verifiedEmails')} value={analytics.data?.verified} language={language} icon={<MailCheck size={18} />} />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader><div><CardTitle>{t('producerGrowth')}</CardTitle><p className="mt-1 text-xs text-slate-500">{t('lastSixMonths')}</p></div><BarChart3 className="text-brand-600" size={20} /></CardHeader>
          <CardContent className="h-64">
            {analytics.isLoading ? <div className="flex h-full items-center justify-center"><Loader2 className="animate-spin text-brand-600" /></div> : <ResponsiveContainer width="100%" height="100%"><BarChart data={chartData}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="monthLabel" tickLine={false} axisLine={false} /><YAxis allowDecimals={false} tickLine={false} axisLine={false} tickFormatter={(value: number) => new Intl.NumberFormat(language).format(value)} /><Tooltip formatter={(value) => new Intl.NumberFormat(language).format(Number(value))} /><Bar dataKey="count" name={t('newProducers')} fill="#84cc16" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><div><CardTitle>{t('producerActivity')}</CardTitle><p className="mt-1 text-xs text-slate-500">{t('liveSummary')}</p></div><Users className="text-brand-600" size={20} /></CardHeader>
          <CardContent className="grid grid-cols-2 gap-3">
            <div className="col-span-2 h-40">
              {analytics.isLoading ? <div className="flex h-full items-center justify-center"><Loader2 className="animate-spin text-brand-600" /></div> : <ResponsiveContainer width="100%" height="100%"><BarChart data={accessChartData} layout="vertical" margin={{ left: 4, right: 12 }}><CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} tickFormatter={(value: number) => new Intl.NumberFormat(language).format(value)} /><YAxis type="category" dataKey="source" width={125} tickLine={false} axisLine={false} tick={{ fontSize: 11 }} /><Tooltip formatter={(value) => new Intl.NumberFormat(language).format(Number(value))} /><Bar dataKey="count" name={t('totalProducers')} fill="#38bdf8" radius={[0, 5, 5, 0]} /></BarChart></ResponsiveContainer>}
            </div>
            <SummaryTile label={t('activeTrials')} value={analytics.data?.activeTrials} language={language} />
            <SummaryTile label={t('publishedProducers')} value={analytics.data?.publishedProducers} language={language} />
            <SummaryTile label={t('monthlyPlan')} value={analytics.data?.plans.monthly} language={language} />
            <SummaryTile label={t('proPlan')} value={analytics.data?.plans.pro} language={language} />
            <SummaryTile label={t('unverifiedEmails')} value={analytics.data?.unverified} language={language} />
            {analytics.data?.updatedAt && <p className="col-span-2 text-right text-[11px] text-slate-400">{t('updatedAt')} {new Intl.DateTimeFormat(language, { timeStyle: 'short' }).format(new Date(analytics.data.updatedAt))}</p>}
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <div>
            <CardTitle>{t('producerList')}</CardTitle>
            <p className="mt-1 text-xs text-slate-500">{t('producerListHint')}</p>
          </div>
          <Users className="text-brand-600" size={21} />
        </CardHeader>
        <CardContent>
          <div className="mb-4 grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-medium text-slate-500">{t('paymentStatus')}<select value={paymentSource} onChange={(event) => { setPaymentSource(event.target.value as 'all' | 'paid' | 'code' | 'free' | 'unpaid'); setPage(1); }} className="mt-1 h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"><option value="all">{t('allPaymentStatuses')}</option><option value="paid">{t('paidMonth')}</option><option value="code">{t('paidWithCode')}</option><option value="free">{t('freeAccessStatus')}</option><option value="unpaid">{t('withoutActivePayment')}</option></select></label>
            <label className="text-xs font-medium text-slate-500">{t('emailVerification')}<select value={emailVerification} onChange={(event) => { setEmailVerification(event.target.value); setPage(1); }} className="mt-1 h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"><option value="all">{t('allStatuses')}</option><option value="verified">{t('verified')}</option><option value="unverified">{t('notVerified')}</option></select></label>
          </div>
          {isLoading ? (
            <div className="flex justify-center py-10"><Loader2 className="animate-spin text-brand-600" /></div>
          ) : isError ? (
            <p className="py-10 text-center text-sm text-red-600">{t('noProducers')}</p>
          ) : producers.length === 0 ? (
            <div className="py-10 text-center">
              <ShieldCheck className="mx-auto text-slate-300" size={30} />
              <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">{t('noProducers')}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {producers.map((producer) => (
                <ProducerRow
                  key={producer.id}
                  producer={producer}
                  language={language}
                  t={t}
                  canManageFree={currentUser?.role === 'superadmin'}
                  saving={grantMutation.isPending || revokeMutation.isPending}
                  onGrant={(months) => grantMutation.mutate({ id: producer.id, months })}
                  onRevoke={() => revokeMutation.mutate(producer.id)}
                />
              ))}
            </div>
          )}
          {!isLoading && !isError && data && (
            <PaginationControls
              page={data.pagination.page}
              pageSize={data.pagination.pageSize}
              total={data.pagination.total}
              totalPages={data.pagination.totalPages}
              language={language}
              t={t}
              onPageChange={setPage}
              onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function MetricCard({ label, value, icon, language }: { label: string; value?: number; icon: ReactNode; language: string }) {
  return <Card><CardContent className="flex items-center justify-between pt-5"><div><p className="text-xs text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{value === undefined ? '—' : new Intl.NumberFormat(language).format(value)}</p></div><span className="rounded-xl bg-brand-50 p-3 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">{icon}</span></CardContent></Card>;
}

function SummaryTile({ label, value, language }: { label: string; value?: number; language: string }) {
  return <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">{value === undefined ? '—' : new Intl.NumberFormat(language).format(value)}</p></div>;
}

function ProducerRow({
  producer,
  t,
  language,
  canManageFree,
  saving,
  onGrant,
  onRevoke,
}: {
  producer: ProducerSummary;
  t: (key: string) => string;
  language: string;
  canManageFree: boolean;
  saving: boolean;
  onGrant: (months: number) => void;
  onRevoke: () => void;
}) {
  const profileUrl = `${publicAppUrl}/${encodeURIComponent(producer.username)}`;
  const [months, setMonths] = useState(1);

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 transition hover:border-brand-300 hover:shadow-sm dark:border-slate-700 dark:hover:border-brand-700 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
          {capitalizeFirstLetter(producer.displayName).slice(0, 1)}
        </div>
        <div className="min-w-0">
          <a href={profileUrl} target="_blank" rel="noreferrer" className="group flex items-center gap-2 text-sm font-semibold text-slate-800 hover:text-brand-700 dark:text-white dark:hover:text-brand-300">
            <span className="truncate">{capitalizeFirstLetter(producer.displayName)}</span>
            <ExternalLink size={14} className="opacity-0 transition group-hover:opacity-100" />
          </a>
          <p className="mt-1 truncate text-xs text-slate-500">@{producer.username} · {producer.email}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge className={producer.emailVerified ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}>{producer.emailVerified ? t('verified') : t('notVerified')}</Badge>
            <Badge className={producer.paymentSource === 'paid' ? 'bg-blue-100 text-blue-700' : producer.paymentSource === 'code' ? 'bg-violet-100 text-violet-700' : producer.paymentSource === 'free' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'}>{t(producer.paymentSource === 'paid' ? 'paidMonth' : producer.paymentSource === 'code' ? 'paidWithCode' : producer.paymentSource === 'free' ? 'freeAccessStatus' : 'withoutActivePayment')}</Badge>
          </div>
          {producer.isFree && producer.freeAccessEndsAt && (
            <Badge className="mt-2 bg-amber-100 text-amber-700"><Gift size={12} /> {t('freeUntil')} {formatDate(producer.freeAccessEndsAt, language)}</Badge>
          )}
        </div>
      </div>
      <div className="flex flex-col gap-3 sm:items-end">
        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <Badge className="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"><Music2 size={12} /> {producer.publishedBeatCount} {t('publishedBeatsCount')}</Badge>
          <span className="text-xs text-slate-400">{t('since')} {formatDate(producer.createdAt, language)}</span>
        </div>
        {canManageFree && (
          <div className="flex flex-wrap items-center justify-end gap-2">
            {producer.isFree ? (
              <Button type="button" variant="outline" size="sm" onClick={onRevoke} disabled={saving}><X size={15} />{t('revokeFree')}</Button>
            ) : (
              <form className="flex items-center gap-2" onSubmit={(event) => { event.preventDefault(); onGrant(months); }}>
                <label className="sr-only" htmlFor={`free-months-${producer.id}`}>{t('freeMonths')}</label>
                <Input id={`free-months-${producer.id}`} type="number" min={1} max={120} value={months} onChange={(event) => setMonths(Math.max(1, Math.min(120, Number(event.target.value) || 1)))} className="h-9 w-20" />
                <span className="text-xs text-slate-500">{t('freeMonths')}</span>
                <Button type="submit" size="sm" disabled={saving}><CalendarPlus size={15} />{t('grantFree')}</Button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
