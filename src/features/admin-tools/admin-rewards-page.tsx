import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, BarChart3, Loader2, Search, SlidersHorizontal, Trophy } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useLanguage } from '@/providers/language-provider';
import {
  adjustAdminRewardPoints,
  getAdminRewardAnalytics,
  getAdminRewardTransactions,
  type AdminRewardTransaction,
} from './admin-tools-api';

function formatDate(value: string, language: string) {
  return new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

export function AdminRewardsPage() {
  const { t, language } = useLanguage();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [type, setType] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [selectedProducer, setSelectedProducer] = useState<AdminRewardTransaction['producer'] | null>(null);
  const [pointsDelta, setPointsDelta] = useState('');
  const [reason, setReason] = useState('');
  const query = useQuery({
    queryKey: ['admin-reward-transactions', page, pageSize, search, type, from, to],
    queryFn: () => getAdminRewardTransactions({ page, pageSize, q: search, type, from: from || undefined, to: to || undefined }),
  });
  const analytics = useQuery({
    queryKey: ['admin-reward-analytics', from, to],
    queryFn: () => getAdminRewardAnalytics({ from: from || undefined, to: to || undefined }),
  });
  const adjustment = useMutation({
    mutationFn: () => adjustAdminRewardPoints(selectedProducer!.id, Number(pointsDelta), reason),
    onSuccess: () => {
      toast.success(t('rewardAdjustmentSaved'));
      setSelectedProducer(null);
      setPointsDelta('');
      setReason('');
      void queryClient.invalidateQueries({ queryKey: ['admin-reward-transactions'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-audit'] });
    },
    onError: () => toast.error(t('rewardAdjustmentError')),
  });
  const numberFormatter = new Intl.NumberFormat(language);
  const chartTooltip = (value: number | string) => `${numberFormatter.format(Number(value))} ${t('points')}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{t('rewardManagement')}</h1>
        <p className="mt-1 text-sm text-slate-500">{t('rewardManagementHint')}</p>
      </div>
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div><CardTitle>{t('rewardAnalytics')}</CardTitle><p className="mt-1 text-xs text-slate-500">{t('rewardAnalyticsHint')}</p></div>
            <div className="flex flex-wrap items-end gap-3">
              <label className="grid gap-1 text-xs font-medium text-slate-600 dark:text-slate-300">{t('dateFrom')}<Input type="date" value={from} max={to || undefined} onChange={(event) => { setFrom(event.target.value); setPage(1); }} /></label>
              <label className="grid gap-1 text-xs font-medium text-slate-600 dark:text-slate-300">{t('dateTo')}<Input type="date" value={to} min={from || undefined} onChange={(event) => { setTo(event.target.value); setPage(1); }} /></label>
              {(from || to) && <Button type="button" variant="outline" onClick={() => { setFrom(''); setTo(''); setPage(1); }}>{t('clearDates')}</Button>}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {analytics.isLoading ? <div className="grid gap-4 lg:grid-cols-2"><div className="h-80 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" /><div className="h-80 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" /></div> : analytics.isError ? <p className="py-10 text-center text-sm text-red-600">{t('rewardAnalyticsError')}</p> : <div className="grid gap-6 lg:grid-cols-2">
            <section className="min-w-0 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
              <h2 className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white"><Trophy size={17} className="text-amber-500" />{t('topRewardBalances')}</h2>
              <p className="mt-1 text-xs text-slate-500">{t('topRewardBalancesHint')}</p>
              {!analytics.data?.topBalances.length ? <p className="py-16 text-center text-sm text-slate-500">{t('noRewardAnalytics')}</p> : <div className="mt-4 h-72" aria-label={t('topRewardBalances')}><ResponsiveContainer width="100%" height="100%"><BarChart data={analytics.data.topBalances} layout="vertical" margin={{ top: 4, right: 18, bottom: 4, left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="currentColor" className="text-slate-200 dark:text-slate-700" />
                <XAxis type="number" tickFormatter={(value: number) => numberFormatter.format(value)} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="displayName" width={105} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(value) => chartTooltip(String(value ?? 0))} />
                <Bar dataKey="points" name={t('points')} fill="#6d4aff" radius={[0, 5, 5, 0]} />
              </BarChart></ResponsiveContainer></div>}
            </section>
            <section className="min-w-0 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
              <h2 className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white"><BarChart3 size={17} className="text-brand-600" />{t('topRewardEarners')}</h2>
              <p className="mt-1 text-xs text-slate-500">{t('topRewardEarnersHint')}</p>
              {!analytics.data?.topEarners.length ? <p className="py-16 text-center text-sm text-slate-500">{t('noRewardAnalytics')}</p> : <div className="mt-4 h-72" aria-label={t('topRewardEarners')}><ResponsiveContainer width="100%" height="100%"><BarChart data={analytics.data.topEarners} layout="vertical" margin={{ top: 4, right: 18, bottom: 4, left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="currentColor" className="text-slate-200 dark:text-slate-700" />
                <XAxis type="number" tickFormatter={(value: number) => numberFormatter.format(value)} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="displayName" width={105} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(value) => chartTooltip(String(value ?? 0))} />
                <Bar dataKey="points" name={t('points')} fill="#10a77a" radius={[0, 5, 5, 0]} />
              </BarChart></ResponsiveContainer></div>}
            </section>
          </div>}
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>{t('rewardLedger')}</CardTitle>
            <p className="mt-1 text-xs text-slate-500">{t('rewardLedgerHint')}</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative sm:w-64">
              <Search className="absolute left-3 top-2.5 text-slate-400" size={17} />
              <Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder={t('searchRewardActivity')} className="pl-9" />
            </div>
            <select value={type} onChange={(event) => { setType(event.target.value); setPage(1); }} aria-label={t('filterRewardActivity')} className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
              <option value="all">{t('allActivity')}</option>
              {['REFERRAL_PURCHASE', 'DAILY_SPIN', 'MONTH_REDEEMED', 'ADMIN_ADJUSTMENT'].map((value) => <option key={value} value={value}>{t(`rewardType_${value}`)}</option>)}
            </select>
          </div>
        </CardHeader>
        <CardContent>
          {query.isLoading ? <div className="flex justify-center py-12"><Loader2 className="animate-spin text-brand-600" /></div> : query.isError ? <p className="py-10 text-center text-sm text-red-600">{t('rewardActivityError')}</p> : !query.data?.items.length ? <p className="py-10 text-center text-sm text-slate-500">{t('noRewardActivity')}</p> : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <THead><TR><TH>{t('date')}</TH><TH>{t('producer')}</TH><TH>{t('activity')}</TH><TH>{t('points')}</TH><TH>{t('rewardEvidence')}</TH><TH>{t('actions')}</TH></TR></THead>
                  <TBody>
                    {query.data.items.map((item) => {
                      const suspicious = item.type === 'REFERRAL_PURCHASE' && (!item.order || item.order.status !== 'PAID' || item.order.buyerEmail.toLowerCase() === item.producer.email.toLowerCase() || item.order.referralCode?.toLowerCase() !== item.producer.referralCode?.toLowerCase());
                      return <TR key={item.id}>
                        <TD className="whitespace-nowrap text-xs">{formatDate(item.createdAt, language)}</TD>
                        <TD><p className="font-medium">{item.producer.displayName}</p><p className="text-xs text-slate-500">{item.producer.email}</p><p className="text-xs text-slate-500">{t('pointsBalance')}: {new Intl.NumberFormat(language).format(item.producer.pointsBalance)}</p></TD>
                        <TD><Badge className="bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">{t(`rewardType_${item.type}`)}</Badge><p className="mt-1 max-w-56 text-xs text-slate-500">{item.description}</p>{suspicious && <p className="mt-2 flex items-center gap-1 text-xs font-semibold text-amber-700"><AlertTriangle size={13} />{t('reviewRewardActivity')}</p>}</TD>
                        <TD className={item.pointsDelta < 0 ? 'font-bold text-rose-600' : 'font-bold text-emerald-700'}>{item.pointsDelta > 0 ? '+' : ''}{new Intl.NumberFormat(language).format(item.pointsDelta)}</TD>
                        <TD className="text-xs">{item.order ? <><p>{item.order.status} · {item.order.id.slice(0, 8)}</p><p className="text-slate-500">{item.order.buyerEmail}</p><p className="text-slate-500">{new Intl.NumberFormat(language, { style: 'currency', currency: item.order.currency }).format(item.order.totalCents / 100)}</p></> : <span className="text-slate-400">{t('noOrderEvidence')}</span>}</TD>
                        <TD><Button size="sm" variant="outline" onClick={() => { setSelectedProducer(item.producer); setPointsDelta(''); setReason(''); }}><SlidersHorizontal size={14} />{t('adjustPoints')}</Button></TD>
                      </TR>;
                    })}
                  </TBody>
                </Table>
              </div>
              <PaginationControls page={query.data.pagination.page} pageSize={query.data.pagination.pageSize} total={query.data.pagination.total} totalPages={query.data.pagination.totalPages} language={language} t={t} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />
            </>
          )}
        </CardContent>
      </Card>
      {selectedProducer && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true" aria-labelledby="reward-adjustment-title">
        <Card className="w-full max-w-lg shadow-2xl">
          <CardHeader><CardTitle id="reward-adjustment-title">{t('adjustPoints')}</CardTitle><p className="text-sm text-slate-500">{selectedProducer.displayName} · {selectedProducer.email}</p></CardHeader>
          <CardContent className="space-y-4">
            <label className="block text-sm font-medium">{t('pointsDelta')}<Input type="number" min={-1000} max={1000} value={pointsDelta} onChange={(event) => setPointsDelta(event.target.value)} placeholder={t('pointsDeltaHint')} /></label>
            <label className="block text-sm font-medium">{t('adjustmentReason')}<textarea className="mt-1 min-h-24 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-900" maxLength={240} value={reason} onChange={(event) => setReason(event.target.value)} /></label>
            <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setSelectedProducer(null)}>{t('cancel')}</Button><Button disabled={adjustment.isPending || !Number(pointsDelta) || !reason.trim()} onClick={() => adjustment.mutate()}>{adjustment.isPending ? <Loader2 className="animate-spin" size={15} /> : null}{t('saveAdjustment')}</Button></div>
          </CardContent>
        </Card>
      </div>}
    </div>
  );
}
