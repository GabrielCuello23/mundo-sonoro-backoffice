import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Loader2, Pencil, Plus, Save, Star, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useLanguage } from '@/providers/language-provider';
import {
  deleteLandingRecommendation,
  getLandingRecommendations,
  reorderLandingRecommendations,
  saveLandingRecommendation,
  updateLandingRecommendationCount,
  type LandingRecommendation,
} from './admin-tools-api';

type RecommendationDraft = { quote: string; authorName: string; authorRole: string; rating: number; enabled: boolean };
const emptyDraft: RecommendationDraft = { quote: '', authorName: '', authorRole: '', rating: 5, enabled: true };

export function RecommendationsPage() {
  const { t, language } = useLanguage();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['landing-recommendations'], queryFn: getLandingRecommendations });
  const [filter, setFilter] = useState('relevant');
  const [draft, setDraft] = useState<RecommendationDraft>(emptyDraft);
  const [editing, setEditing] = useState<string | null>(null);
  const [displayCount, setDisplayCount] = useState(4);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  useEffect(() => {
    if (query.data) setDisplayCount(query.data.displayCount);
  }, [query.data]);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['landing-recommendations'] });
  const saveMutation = useMutation({
    mutationFn: () => saveLandingRecommendation(draft, editing ?? undefined),
    onSuccess: () => {
      toast.success(t(editing ? 'recommendationUpdated' : 'recommendationCreated'));
      setDraft(emptyDraft);
      setEditing(null);
      void refresh();
    },
    onError: () => toast.error(t('recommendationSaveError')),
  });
  const countMutation = useMutation({
    mutationFn: () => updateLandingRecommendationCount(displayCount),
    onSuccess: () => { toast.success(t('recommendationCountSaved')); void refresh(); },
    onError: () => toast.error(t('recommendationSaveError')),
  });
  const orderMutation = useMutation({
    mutationFn: reorderLandingRecommendations,
    onSuccess: () => { void refresh(); },
    onError: () => toast.error(t('recommendationOrderError')),
  });
  const deleteMutation = useMutation({
    mutationFn: deleteLandingRecommendation,
    onSuccess: () => { toast.success(t('recommendationDeleted')); setConfirmDelete(null); void refresh(); },
    onError: () => toast.error(t('recommendationDeleteError')),
  });

  const allItems = useMemo(() => query.data?.items ?? [], [query.data?.items]);
  const visibleItems = useMemo(() => {
    const items = [...allItems];
    if (filter === 'latest') return items.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
    if (filter === 'high') return items.sort((a, b) => b.rating - a.rating || a.sortOrder - b.sortOrder);
    if (filter === 'low') return items.sort((a, b) => a.rating - b.rating || a.sortOrder - b.sortOrder);
    if (filter === 'neutral') return items.filter((item) => item.rating === 3).sort((a, b) => a.sortOrder - b.sortOrder);
    return items.sort((a, b) => Number(b.enabled) - Number(a.enabled) || a.sortOrder - b.sortOrder);
  }, [allItems, filter]);

  const beginEdit = (item: LandingRecommendation) => {
    setEditing(item.id);
    setDraft({ quote: item.quote, authorName: item.authorName, authorRole: item.authorRole, rating: item.rating, enabled: item.enabled });
  };
  const moveItem = (itemId: string, direction: -1 | 1) => {
    const ids = [...allItems].sort((a, b) => a.sortOrder - b.sortOrder).map((item) => item.id);
    const index = ids.indexOf(itemId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    orderMutation.mutate(ids);
  };
  const cancelEdit = () => { setDraft(emptyDraft); setEditing(null); };
  const canSave = draft.quote.trim().length >= 3 && draft.authorName.trim().length >= 2 && draft.authorRole.trim().length >= 2;

  return <div className="space-y-6">
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{t('recommendationsTitle')}</h1>
      <p className="mt-1 text-sm text-slate-500">{t('recommendationsDescription')}</p>
    </div>

    <Card>
      <CardHeader><CardTitle>{t('recommendationDisplaySettings')}</CardTitle><p className="mt-1 text-sm text-slate-500">{t('recommendationDisplayHint')}</p></CardHeader>
      <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <label className="block max-w-xs flex-1 text-sm font-medium">{t('recommendationCount')}
          <Input className="mt-1" type="number" min={1} max={12} value={displayCount} onChange={(event) => setDisplayCount(Math.max(1, Math.min(12, Number(event.target.value) || 1)))}/>
        </label>
        <Button disabled={countMutation.isPending || displayCount === query.data?.displayCount} onClick={() => countMutation.mutate()}>{countMutation.isPending ? <Loader2 className="animate-spin" size={16}/> : <Save size={16}/>} {t('save')}</Button>
        <p className="text-xs text-slate-500">{t('recommendationActiveCount').replace('{count}', String(allItems.filter((item) => item.enabled).length))}</p>
      </CardContent>
    </Card>

    <Card>
      <CardHeader className="flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div><CardTitle>{editing ? t('editRecommendation') : t('newRecommendation')}</CardTitle><p className="mt-1 text-sm text-slate-500">{t('recommendationFormHint')}</p></div>
        <span className="text-xs text-slate-500">{t('recommendationQuoteLength').replace('{count}', String(draft.quote.length))}</span>
      </CardHeader>
      <CardContent>
        <form className="grid gap-4 md:grid-cols-2" onSubmit={(event) => { event.preventDefault(); saveMutation.mutate(); }}>
          <label className="text-sm font-medium md:col-span-2">{t('recommendationQuote')}
            <textarea required minLength={3} maxLength={500} className="mt-1 min-h-24 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-900" value={draft.quote} onChange={(event) => setDraft({ ...draft, quote: event.target.value })}/>
          </label>
          <label className="text-sm font-medium">{t('recommendationAuthor')}<Input required minLength={2} maxLength={120} className="mt-1" value={draft.authorName} onChange={(event) => setDraft({ ...draft, authorName: event.target.value })}/></label>
          <label className="text-sm font-medium">{t('recommendationRole')}<Input required minLength={2} maxLength={120} className="mt-1" value={draft.authorRole} onChange={(event) => setDraft({ ...draft, authorRole: event.target.value })}/></label>
          <label className="text-sm font-medium">{t('recommendationStars')}
            <select className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 dark:border-slate-700 dark:bg-slate-900" value={draft.rating} onChange={(event) => setDraft({ ...draft, rating: Number(event.target.value) })}>{[1, 2, 3, 4, 5].map((rating) => <option key={rating} value={rating}>{rating} / 5</option>)}</select>
          </label>
          <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={draft.enabled} onChange={(event) => setDraft({ ...draft, enabled: event.target.checked })}/>{t('recommendationShowInLanding')}</label>
          <div className="flex justify-end gap-2 md:col-span-2">{editing && <Button type="button" variant="outline" onClick={cancelEdit}><X size={16}/>{t('cancel')}</Button>}<Button type="submit" disabled={!canSave || saveMutation.isPending}>{saveMutation.isPending ? <Loader2 className="animate-spin" size={16}/> : editing ? <Save size={16}/> : <Plus size={16}/>} {t(editing ? 'saveRecommendation' : 'addRecommendation')}</Button></div>
        </form>
      </CardContent>
    </Card>

    <Card>
      <CardHeader className="flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><CardTitle>{t('recommendationList')}</CardTitle><p className="mt-1 text-sm text-slate-500">{t('recommendationOrderHint')}</p></div>
        <label className="text-sm font-medium">{t('recommendationFilter')}
          <select className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 sm:w-64 dark:border-slate-700 dark:bg-slate-900" value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="relevant">{t('recommendationRelevant')}</option><option value="latest">{t('recommendationLatest')}</option><option value="high">{t('recommendationHighest')}</option><option value="low">{t('recommendationLowest')}</option><option value="neutral">{t('recommendationNeutral')}</option>
          </select>
        </label>
      </CardHeader>
      <CardContent className="space-y-3">
        {query.isLoading ? <div className="flex justify-center py-10"><Loader2 className="animate-spin text-brand-600"/></div> : query.isError ? <p className="py-8 text-center text-sm text-red-600">{t('recommendationLoadError')}</p> : visibleItems.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">{t('recommendationEmpty')}</p> : visibleItems.map((item) => {
          const ordered = [...allItems].sort((a, b) => a.sortOrder - b.sortOrder);
          const orderIndex = ordered.findIndex((entry) => entry.id === item.id);
          return <article key={item.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
              <div className="flex items-center gap-1 text-amber-500" aria-label={t('recommendationRatingLabel').replace('{rating}', String(item.rating))}>{Array.from({ length: item.rating }, (_, index) => <Star key={index} size={15} fill="currentColor"/>)}<span className="ml-1 text-xs text-slate-500">{item.rating}/5</span></div>
              <div className="min-w-0 flex-1"><p className="font-semibold text-slate-900 dark:text-white">“{item.quote}”</p><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{item.authorName} · {item.authorRole}</p><p className="mt-1 text-xs text-slate-400">{new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(item.createdAt))}</p></div>
              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${item.enabled ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>{t(item.enabled ? 'recommendationPublished' : 'recommendationHidden')}</span>
                <Button size="sm" variant="outline" aria-label={t('moveRecommendationUp')} disabled={filter !== 'relevant' || orderIndex <= 0 || orderMutation.isPending} onClick={() => moveItem(item.id, -1)}><ArrowUp size={15}/></Button>
                <Button size="sm" variant="outline" aria-label={t('moveRecommendationDown')} disabled={filter !== 'relevant' || orderIndex < 0 || orderIndex >= allItems.length - 1 || orderMutation.isPending} onClick={() => moveItem(item.id, 1)}><ArrowDown size={15}/></Button>
                <Button size="sm" variant="outline" onClick={() => beginEdit(item)}><Pencil size={15}/>{t('edit')}</Button>
                <Button size="sm" variant="outline" className="text-rose-600" onClick={() => setConfirmDelete(item.id)}><Trash2 size={15}/>{t('delete')}</Button>
              </div>
            </div>
            {confirmDelete === item.id && <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 pt-3 dark:border-slate-700"><span className="mr-auto text-sm text-rose-700">{t('confirmDeleteRecommendation')}</span><Button size="sm" variant="outline" onClick={() => setConfirmDelete(null)}>{t('cancel')}</Button><Button size="sm" disabled={deleteMutation.isPending} className="bg-rose-600 hover:bg-rose-700" onClick={() => deleteMutation.mutate(item.id)}>{deleteMutation.isPending ? <Loader2 className="animate-spin" size={15}/> : <Trash2 size={15}/>} {t('delete')}</Button></div>}
          </article>;
        })}
      </CardContent>
    </Card>
  </div>;
}
