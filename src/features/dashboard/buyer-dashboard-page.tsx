import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { CalendarDays, GripVertical, Heart, ListMusic, Music2, UsersRound } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { capitalizeFirstLetter } from '@/lib/utils';
import { getBuyerDashboard } from './dashboard-api';
import { addBeatToPlaylist, getPlaylists, type Playlist } from '../playlists/playlists-api';
import { useLanguage } from '@/providers/language-provider';

function formatDate(value: string, language: string) {
  return new Intl.DateTimeFormat(language, { dateStyle: 'long' }).format(new Date(value));
}

export function BuyerDashboardPage() {
  const { t, language } = useLanguage();
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useQuery({ queryKey: ['buyer-dashboard'], queryFn: getBuyerDashboard });
  const playlistsQuery = useQuery({ queryKey: ['playlists'], queryFn: getPlaylists });
  const [draggedBeatId, setDraggedBeatId] = useState<string | null>(null);
  const addToPlaylistMutation = useMutation({
    mutationFn: ({ playlistId, beatId }: { playlistId: string; beatId: string }) => addBeatToPlaylist(playlistId, beatId),
    onSuccess: (playlist) => {
      queryClient.setQueryData<Playlist[]>(['playlists'], (current) => (current ?? []).map((item) => item.id === playlist.id ? playlist : item));
      setDraggedBeatId(null);
    },
  });
  if (isLoading) return <div className="space-y-4"><div className="h-10 w-64 animate-pulse rounded bg-slate-200 dark:bg-slate-800" /><div className="grid gap-4 md:grid-cols-3"><div className="h-28 animate-pulse rounded-xl bg-white dark:bg-slate-900" /><div className="h-28 animate-pulse rounded-xl bg-white dark:bg-slate-900" /><div className="h-28 animate-pulse rounded-xl bg-white dark:bg-slate-900" /></div></div>;
  if (isError || !data) return <Card><CardContent className="py-16 text-center text-sm text-red-600">{t('buyerDashboardError')}</CardContent></Card>;
  return <div className="space-y-6">
    <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-600">{t('buyerDashboard')}</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">{t('helloBuyer').replace('{name}', capitalizeFirstLetter(data.user.displayName))}</h1><p className="mt-1 text-sm text-slate-500">{t('buyerDashboardHint')}</p></div>
    <div className="grid gap-4 md:grid-cols-3">
      <Card><CardContent className="flex items-center justify-between pt-5"><div><p className="text-sm text-slate-500">{t('buyerLikedBeats')}</p><p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">{data.stats.likedBeats}</p></div><span className="rounded-xl bg-coral-50 p-3 text-coral-600"><Heart size={22} fill="currentColor" /></span></CardContent></Card>
      <Card><CardContent className="flex items-center justify-between pt-5"><div><p className="text-sm text-slate-500">{t('favoriteProducers')}</p><p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">{data.stats.favoriteProducers}</p></div><span className="rounded-xl bg-mint-50 p-3 text-mint-700"><UsersRound size={22} /></span></CardContent></Card>
      <Card><CardContent className="flex items-center justify-between pt-5"><div><p className="text-sm text-slate-500">{t('joinedOn')}</p><p className="mt-2 text-sm font-bold text-slate-900 dark:text-white">{formatDate(data.user.createdAt, language)}</p></div><span className="rounded-xl bg-brand-50 p-3 text-brand-700"><CalendarDays size={22} /></span></CardContent></Card>
    </div>
    <div className="grid gap-6 xl:grid-cols-2">
      <Card><CardHeader><CardTitle className="flex items-center gap-2"><Heart className="text-coral-500" size={20} /> {t('buyerLikedBeats')}</CardTitle><p className="mt-1 text-xs text-slate-500">{t('dragBeatToPlaylist')}</p></CardHeader><CardContent className="space-y-3">{data.likedBeats.length === 0 ? <EmptyState icon={<Music2 size={22} />} text={t('noFavoriteBeats')} /> : data.likedBeats.map((item) => <div key={item.id} draggable onDragStart={() => setDraggedBeatId(item.beat.id)} onDragEnd={() => setDraggedBeatId(null)} className={`flex cursor-grab items-center justify-between gap-3 rounded-xl border p-3 transition active:cursor-grabbing ${draggedBeatId === item.beat.id ? 'border-brand-500 bg-brand-50 opacity-60 dark:bg-brand-500/10' : 'border-slate-200 dark:border-slate-700'}`}><div className="flex min-w-0 items-center gap-2"><GripVertical className="shrink-0 text-slate-400" size={16} /><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{item.beat.title}</p><p className="mt-1 truncate text-xs text-slate-500">{capitalizeFirstLetter(item.beat.owner.displayName)} · {item.beat.genre ?? t('beat')} · {item.beat.likeCount} {t('likes')}</p></div></div>{item.beat.owner.username && <a href={`${import.meta.env.VITE_PUBLIC_APP_URL || 'http://localhost:3000'}/${item.beat.owner.username}#beat-${item.beat.id}`} target="_blank" rel="noreferrer" className="shrink-0 rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-brand-100 dark:bg-slate-800 dark:text-slate-200">{t('viewBeat')}</a>}</div>)}</CardContent></Card>
      <Card><CardHeader><CardTitle className="flex items-center gap-2"><UsersRound className="text-mint-700" size={20} /> {t('favoriteProducers')}</CardTitle></CardHeader><CardContent className="space-y-3">{data.favoriteProducers.length === 0 ? <EmptyState icon={<UsersRound size={22} />} text={t('noFavoriteProducers')} /> : data.favoriteProducers.map((item) => <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700"><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{capitalizeFirstLetter(item.producer.storeName || item.producer.displayName)}</p><p className="mt-1 text-xs text-slate-500">{item.producer.publishedBeats.toLocaleString(language)} {t('publishedBeats')}</p></div>{item.producer.username && <a href={`${import.meta.env.VITE_PUBLIC_APP_URL || 'http://localhost:3000'}/${item.producer.username}`} target="_blank" rel="noreferrer" className="shrink-0 rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-brand-100 dark:bg-slate-800 dark:text-slate-200">{t('visitStore')}</a>}</div>)}</CardContent></Card>
    </div>
    <Card>
      <CardHeader><CardTitle className="flex items-center gap-2"><ListMusic className="text-brand-600" size={20} /> {t('saveToPlaylist')}</CardTitle><p className="mt-1 text-xs text-slate-500">{t('dropFavoriteBeat')}</p></CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {(playlistsQuery.data ?? []).length === 0 ? <EmptyState icon={<ListMusic size={22} />} text={t('createPlaylistToOrganize')} /> : (playlistsQuery.data ?? []).map((playlist) => <div key={playlist.id} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); if (draggedBeatId) addToPlaylistMutation.mutate({ playlistId: playlist.id, beatId: draggedBeatId }); }} className={`rounded-xl border-2 border-dashed p-4 transition ${draggedBeatId ? 'border-brand-400 bg-brand-50 dark:bg-brand-500/10' : 'border-slate-200 dark:border-slate-700'}`}><div className="flex items-center justify-between gap-3"><div className="min-w-0"><p className="truncate font-semibold text-slate-900 dark:text-white">{playlist.name}</p><p className="mt-1 text-xs text-slate-500">{playlist.items.length.toLocaleString(language)} {t('beats')}</p></div><ListMusic className="shrink-0 text-brand-600" size={20} /></div><p className="mt-4 text-xs text-slate-500">{draggedBeatId ? t('dropToAdd') : t('favoritesDestination')}</p></div>)}
      </CardContent>
    </Card>
    <Card><CardHeader><CardTitle>{t('yourAccount')}</CardTitle></CardHeader><CardContent className="grid gap-3 text-sm sm:grid-cols-2"><div><span className="text-slate-500">{t('name')}</span><p className="mt-1 font-semibold text-slate-900 dark:text-white">{capitalizeFirstLetter(data.user.displayName)}</p></div><div><span className="text-slate-500">{t('email')}</span><p className="mt-1 font-semibold text-slate-900 dark:text-white">{data.user.email}</p></div></CardContent></Card>
  </div>;
}

function EmptyState({ icon, text }: { icon: ReactNode; text: string }) {
  return <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700"><span className="mx-auto flex w-fit text-slate-400">{icon}</span><p className="mt-3">{text}</p></div>;
}
