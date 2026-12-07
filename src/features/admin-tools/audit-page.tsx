import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Loader2, Search } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { useLanguage } from '@/providers/language-provider';
import { getAdminAuditLogs } from './admin-tools-api';

const entityTypes = ['', 'USER', 'PRODUCER_SUBSCRIPTION', 'SUBSCRIPTION_TICKET', 'REWARD_ACCOUNT', 'BEAT', 'LICENSE_PRESET', 'BEAT_LICENSE'];

export function AuditPage() {
  const { t, language } = useLanguage();
  const [search, setSearch] = useState('');
  const [entityType, setEntityType] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const query = useQuery({ queryKey: ['admin-audit', page, pageSize, search, entityType], queryFn: () => getAdminAuditLogs({ page, pageSize, q: search, entityType }) });
  return <div className="space-y-6">
    <div><h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{t('auditLog')}</h1><p className="mt-1 text-sm text-slate-500">{t('auditLogHint')}</p></div>
    <Card><CardHeader className="flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><CardTitle>{t('adminActivity')}</CardTitle><p className="mt-1 text-xs text-slate-500">{t('adminActivityHint')}</p></div><div className="flex flex-col gap-2 sm:flex-row"><div className="relative sm:w-64"><Search className="absolute left-3 top-2.5 text-slate-400" size={17}/><Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder={t('searchAudit')} className="pl-9"/></div><select value={entityType} onChange={(event) => { setEntityType(event.target.value); setPage(1); }} aria-label={t('filterAuditEntity')} className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900">{entityTypes.map((value) => <option key={value || 'all'} value={value}>{value ? t(`auditEntity_${value}`) : t('allEntities')}</option>)}</select></div></CardHeader><CardContent>
      {query.isLoading ? <div className="flex justify-center py-12"><Loader2 className="animate-spin text-brand-600"/></div> : query.isError ? <p className="py-10 text-center text-sm text-red-600">{t('auditLoadError')}</p> : !query.data?.items.length ? <p className="py-10 text-center text-sm text-slate-500">{t('noAuditEntries')}</p> : <div className="space-y-3">{query.data.items.map((entry) => <article key={entry.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold text-slate-900 dark:text-white">{t(`auditAction_${entry.action}`)}</p><p className="mt-1 text-xs text-slate-500">{entry.user ? `${entry.user.displayName} · ${entry.user.email}` : t('systemActor')} · {t(`auditEntity_${entry.entityType}`)}{entry.entityId ? ` · ${entry.entityId}` : ''}</p></div><time className="text-xs text-slate-400">{new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(entry.createdAt))}</time></div>{entry.metadata != null && <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-900 dark:text-slate-300">{JSON.stringify(entry.metadata, null, 2)}</pre>}</article>)}</div>}
      {query.data && <PaginationControls page={query.data.pagination.page} pageSize={query.data.pagination.pageSize} total={query.data.pagination.total} totalPages={query.data.pagination.totalPages} language={language} t={t} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}/>}
    </CardContent></Card>
  </div>;
}
