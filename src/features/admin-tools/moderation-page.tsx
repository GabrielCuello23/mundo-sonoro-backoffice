import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Loader2, Search, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { useLanguage } from '@/providers/language-provider';
import { decideBeatModeration, getModerationDecisions, getModerationQueue, type AdminAuditLog, type ModerationBeat } from './admin-tools-api';

function metadataOf(entry: AdminAuditLog) {
  return entry.metadata && typeof entry.metadata === 'object' ? entry.metadata as Record<string, unknown> : {};
}

export function ModerationPage() {
  const { t, language } = useLanguage();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [historyPage, setHistoryPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [historyPageSize, setHistoryPageSize] = useState(5);
  const [selected, setSelected] = useState<{ beat: ModerationBeat; decision: 'approve' | 'reject' } | null>(null);
  const [reason, setReason] = useState('');
  const queue = useQuery({ queryKey: ['moderation-queue', page, pageSize, search], queryFn: () => getModerationQueue(page, search, pageSize) });
  const history = useQuery({ queryKey: ['moderation-decisions', historyPage, historyPageSize], queryFn: () => getModerationDecisions(historyPage, historyPageSize) });
  const decisionMutation = useMutation({
    mutationFn: (input: { beatId: string; decision: 'approve' | 'reject'; reason?: string }) =>
      decideBeatModeration(input.beatId, input.decision, input.reason),
    onSuccess: (_result, variables) => {
      toast.success(t(variables.decision === 'approve' ? 'beatApproved' : 'beatRejected'));
      setSelected(null);
      setReason('');
      void queryClient.invalidateQueries({ queryKey: ['moderation-queue'] });
      void queryClient.invalidateQueries({ queryKey: ['moderation-decisions'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-audit'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: () => toast.error(t('moderationDecisionError')),
  });

  return <div className="space-y-6">
    <div><h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{t('moderation')}</h1><p className="mt-1 text-sm text-slate-500">{t('moderationHint')}</p></div>
    <Card>
      <CardHeader className="flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><CardTitle>{t('pendingBeatReview')}</CardTitle><p className="mt-1 text-xs text-slate-500">{t('draftsReviewNote')}</p></div><div className="relative sm:w-72"><Search className="absolute left-3 top-2.5 text-slate-400" size={17}/><Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder={t('searchModeration')} className="pl-9"/></div></CardHeader>
      <CardContent className="space-y-4">
        {queue.isLoading ? <div className="flex justify-center py-12"><Loader2 className="animate-spin text-brand-600"/></div> : queue.isError ? <p className="py-10 text-center text-sm text-red-600">{t('moderationLoadError')}</p> : !queue.data?.items.length ? <p className="py-10 text-center text-sm text-slate-500">{t('noPendingBeats')}</p> : <>
          {queue.data.items.map((beat) => <article key={beat.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
            <div className="flex flex-col gap-4 md:flex-row">
              {beat.cover?.imageUrl && <img src={beat.cover.imageUrl} alt="" className="h-24 w-24 rounded-lg object-cover"/>}
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold text-slate-900 dark:text-white">{beat.title}</h3>
                <p className="mt-1 text-xs text-slate-500">{beat.producer.displayName} · {beat.producer.email}{beat.genre ? ` · ${beat.genre}` : ''}{beat.bpm ? ` · ${beat.bpm} BPM` : ''}</p>
                <p className="mt-1 text-xs text-slate-500">{new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(beat.createdAt))}</p>
                <div className="mt-3 flex flex-wrap gap-2">{beat.licenses.map((license) => <span key={license.id} className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">{license.name} · {license.enabled ? t('enabled') : t('disabled')}</span>)}</div>
                {beat.audio.audioUrl ? <audio className="mt-4 w-full max-w-xl" controls preload="none" src={beat.audio.audioUrl}/> : <p className="mt-3 text-xs text-amber-700">{t('previewUnavailable')}</p>}
              </div>
              <div className="flex shrink-0 gap-2 md:flex-col"><Button size="sm" disabled={decisionMutation.isPending} onClick={() => decisionMutation.mutate({ beatId: beat.id, decision: 'approve' })}><Check size={15}/>{t('approveBeat')}</Button><Button size="sm" variant="outline" className="text-rose-600" disabled={decisionMutation.isPending} onClick={() => { setSelected({ beat, decision: 'reject' }); setReason(''); }}><X size={15}/>{t('rejectBeat')}</Button></div>
            </div>
          </article>)}
          <PaginationControls page={queue.data.pagination.page} pageSize={queue.data.pagination.pageSize} total={queue.data.pagination.total} totalPages={queue.data.pagination.totalPages} language={language} t={t} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}/>
        </>}
      </CardContent>
    </Card>
    <Card><CardHeader><CardTitle>{t('moderationHistory')}</CardTitle><p className="mt-1 text-xs text-slate-500">{t('moderationHistoryHint')}</p></CardHeader><CardContent>
      {history.isLoading ? <div className="flex justify-center py-8"><Loader2 className="animate-spin text-brand-600"/></div> : history.isError ? <p className="py-8 text-center text-sm text-red-600">{t('moderationLoadError')}</p> : !history.data?.items.length ? <p className="py-8 text-center text-sm text-slate-500">{t('noModerationHistory')}</p> : <div className="space-y-3">{history.data.items.map((entry) => { const metadata = metadataOf(entry); return <div key={entry.id} className="rounded-lg border border-slate-200 p-3 dark:border-slate-700"><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-medium">{String(metadata.title ?? entry.entityId)}</p><p className="text-xs text-slate-500">{entry.action === 'BEAT_MODERATION_APPROVED' ? t('approved') : t('rejected')} · {String(metadata.producerName ?? t('unknownProducer'))} · {entry.user?.displayName ?? t('systemActor')}</p></div><time className="text-xs text-slate-400">{new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(entry.createdAt))}</time></div><p className="mt-2 text-sm text-slate-600 dark:text-slate-300"><span className="font-medium">{t('decisionReason')}:</span> {String(metadata.reason ?? t('notAvailable'))}</p></div>; })}</div>}
      {history.data && <PaginationControls page={history.data.pagination.page} pageSize={history.data.pagination.pageSize} total={history.data.pagination.total} totalPages={history.data.pagination.totalPages} language={language} t={t} onPageChange={setHistoryPage} onPageSizeChange={(size) => { setHistoryPageSize(size); setHistoryPage(1); }}/>}
    </CardContent></Card>
    {selected && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true" aria-labelledby="moderation-reason-title"><Card className="w-full max-w-lg shadow-2xl"><CardHeader><CardTitle id="moderation-reason-title">{t('rejectBeat')}</CardTitle><p className="text-sm text-slate-500">{selected.beat.title} · {selected.beat.producer.displayName}</p></CardHeader><CardContent className="space-y-4"><label className="block text-sm font-medium">{t('decisionReason')}<textarea className="mt-1 min-h-28 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-900" value={reason} maxLength={500} onChange={(event) => setReason(event.target.value)} placeholder={t('decisionReasonHint')}/></label><div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setSelected(null)}>{t('cancel')}</Button><Button disabled={decisionMutation.isPending || reason.trim().length < 5} onClick={() => decisionMutation.mutate({ beatId: selected.beat.id, decision: 'reject', reason })}>{decisionMutation.isPending ? <Loader2 className="animate-spin" size={15}/> : null}{t('saveDecision')}</Button></div></CardContent></Card></div>}
  </div>;
}
