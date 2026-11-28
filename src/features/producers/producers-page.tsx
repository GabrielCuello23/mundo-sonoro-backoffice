import { CalendarPlus, ExternalLink, Gift, Loader2, Music2, Search, ShieldCheck, Users, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { getProducers, grantProducerFreeAccess, revokeProducerFreeAccess, type ProducerSummary } from './producers-api';
import { useLanguage } from '@/providers/language-provider';
import { useAuthStore } from '@/stores/auth-store';
import { getApiErrorMessage } from '@/lib/auth';
import { capitalizeFirstLetter } from '@/lib/utils';

const publicAppUrl = (import.meta.env.VITE_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/$/, '');
function formatDate(value: string, language: string): string { return new Intl.DateTimeFormat(language, { dateStyle: 'medium' }).format(new Date(value)); }

export function ProducersPage() {
  const { t, language } = useLanguage();
  const [search, setSearch] = useState('');
  const currentUser = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const { data: producers = [], isLoading, isError } = useQuery({ queryKey: ['producers'], queryFn: getProducers });
  const grantMutation = useMutation({ mutationFn: ({ id, months }: { id: string; months: number }) => grantProducerFreeAccess(id, months), onSuccess: () => { toast.success(t('freeGranted')); queryClient.invalidateQueries({ queryKey: ['producers'] }); }, onError: (error) => toast.error(getApiErrorMessage(error)) });
  const revokeMutation = useMutation({ mutationFn: revokeProducerFreeAccess, onSuccess: () => { toast.success(t('freeRevoked')); queryClient.invalidateQueries({ queryKey: ['producers'] }); }, onError: (error) => toast.error(getApiErrorMessage(error)) });
  const filteredProducers = useMemo(() => producers.filter((producer) => `${producer.displayName} ${producer.username} ${producer.email}`.toLowerCase().includes(search.toLowerCase().trim())), [producers, search]);
  return <div className="space-y-6"><div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{t('producers')}</h1><p className="mt-1 text-sm text-slate-500">{t('producersDescription')}</p></div><div className="relative w-full sm:w-72"><Search className="absolute left-3 top-2.5 text-slate-400" size={17} /><Input value={search} onChange={(event) => setSearch(event.target.value)} className="pl-9" placeholder={t('searchProducer')} /></div></div><Card><CardHeader><div><CardTitle>{t('producerList')}</CardTitle><p className="mt-1 text-xs text-slate-500">{t('producerListHint')}</p></div><Users className="text-brand-600" size={21} /></CardHeader><CardContent>{isLoading ? <div className="flex justify-center py-10"><Loader2 className="animate-spin text-brand-600" /></div> : isError ? <p className="py-10 text-center text-sm text-red-600">{t('noProducers')}</p> : filteredProducers.length === 0 ? <div className="py-10 text-center"><ShieldCheck className="mx-auto text-slate-300" size={30} /><p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">{t('noProducers')}</p></div> : <div className="space-y-3">{filteredProducers.map((producer) => <ProducerRow key={producer.id} producer={producer} language={language} t={t} canManageFree={currentUser?.role === 'superadmin'} saving={grantMutation.isPending || revokeMutation.isPending} onGrant={(months) => grantMutation.mutate({ id: producer.id, months })} onRevoke={() => revokeMutation.mutate(producer.id)} />)}</div>}</CardContent></Card></div>;
}

function ProducerRow({ producer, language, t, canManageFree, saving, onGrant, onRevoke }: { producer: ProducerSummary; language: string; t: (key: string) => string; canManageFree: boolean; saving: boolean; onGrant: (months: number) => void; onRevoke: () => void }) {
  const profileUrl = `${publicAppUrl}/${encodeURIComponent(producer.username)}`;
  const [months, setMonths] = useState(1);
  return <div className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 transition hover:border-brand-300 hover:shadow-sm dark:border-slate-700 dark:hover:border-brand-700 sm:flex-row sm:items-center sm:justify-between"><div className="flex min-w-0 items-center gap-3"><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">{capitalizeFirstLetter(producer.displayName).slice(0, 1)}</div><div className="min-w-0"><a href={profileUrl} target="_blank" rel="noreferrer" className="group flex items-center gap-2 text-sm font-semibold text-slate-800 hover:text-brand-700 dark:text-white dark:hover:text-brand-300"><span className="truncate">{capitalizeFirstLetter(producer.displayName)}</span><ExternalLink size={14} className="opacity-0 transition group-hover:opacity-100" /></a><p className="mt-1 truncate text-xs text-slate-500">@{producer.username} · {producer.email}</p>{producer.isFree && producer.freeAccessEndsAt && <Badge className="mt-2 bg-amber-100 text-amber-700"><Gift size={12} /> {t('freeUntil')} {formatDate(producer.freeAccessEndsAt, language)}</Badge>}</div></div><div className="flex flex-col gap-3 sm:items-end"><div className="flex items-center justify-between gap-4 sm:justify-end"><Badge className="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"><Music2 size={12} /> {producer.publishedBeatCount} {t('publishedBeatsCount')}</Badge><span className="text-xs text-slate-400">{t('since')} {formatDate(producer.createdAt, language)}</span></div>{canManageFree && <div className="flex flex-wrap items-center justify-end gap-2">{producer.isFree ? <Button type="button" variant="outline" size="sm" onClick={onRevoke} disabled={saving}><X size={15} />{t('revokeFree')}</Button> : <form className="flex items-center gap-2" onSubmit={(event) => { event.preventDefault(); onGrant(months); }}><label className="sr-only" htmlFor={`free-months-${producer.id}`}>{t('freeMonths')}</label><Input id={`free-months-${producer.id}`} type="number" min={1} max={120} value={months} onChange={(event) => setMonths(Math.max(1, Math.min(120, Number(event.target.value) || 1)))} className="h-9 w-20" /><span className="text-xs text-slate-500">{t('freeMonths')}</span><Button type="submit" size="sm" disabled={saving}><CalendarPlus size={15} />{t('grantFree')}</Button></form>}</div>}</div></div>;
}
