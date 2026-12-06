import { useEffect, useMemo, useRef, useState, type DragEventHandler } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Compass, GripVertical, ListMusic, Pause, Pencil, Play, Plus, Save, Sparkles, Trash2, WandSparkles, X } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { getApiErrorMessage } from '@/lib/auth';
import { capitalizeFirstLetter } from '@/lib/utils';
import { useLanguage } from '@/providers/language-provider';
import { addBeatToPlaylist, createPlaylist, getPlaylists, getRecommendations, removeBeatFromPlaylist, reorderPlaylist, updatePlaylist, type Playlist, type PlaylistBeat } from './playlists-api';

function BeatRow({ beat, active, onPlay, onAdd, actionLabel, actionDisabled = false, isInPlaylist = false, dragEnabled = false, isDragged = false, onDragStart, onDragOver, onDrop, onDragEnd }: { beat: PlaylistBeat; active: boolean; onPlay: () => void; onAdd?: () => void; actionLabel?: string; actionDisabled?: boolean; isInPlaylist?: boolean; dragEnabled?: boolean; isDragged?: boolean; onDragStart?: DragEventHandler<HTMLDivElement>; onDragOver?: DragEventHandler<HTMLDivElement>; onDrop?: DragEventHandler<HTMLDivElement>; onDragEnd?: DragEventHandler<HTMLDivElement> }) {
  return <div draggable={dragEnabled} onDragStart={onDragStart} onDragOver={onDragOver} onDrop={onDrop} onDragEnd={onDragEnd} className={`flex items-center gap-3 rounded-xl border border-slate-200 p-3 transition dark:border-slate-700 ${dragEnabled ? 'cursor-grab active:cursor-grabbing' : ''} ${isDragged ? 'border-brand-500 bg-brand-50 opacity-60 dark:bg-brand-500/10' : ''}`}>
    {dragEnabled && <GripVertical className="shrink-0 text-slate-400" size={18} aria-label="Arrastrar para reordenar" />}
    <button type="button" onClick={onPlay} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white hover:bg-brand-700" aria-label={`${active ? 'Pausar' : 'Reproducir'} ${beat.title}`}>
      {active ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
    </button>
    <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{beat.title}</p><p className="mt-1 truncate text-xs text-slate-500">{capitalizeFirstLetter(beat.producer?.displayName ?? 'Mundo Sonoro')} · {beat.genre ?? 'Beat'}{beat.bpm ? ` · ${beat.bpm} BPM` : ''}</p></div>
    {onAdd && <Button type="button" variant="outline" size="icon" disabled={actionDisabled} onClick={onAdd} aria-label={actionLabel} title={actionLabel}>{isInPlaylist ? <Trash2 size={15} /> : <Plus size={15} />}</Button>}
  </div>;
}

export function PlaylistsPage() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [activeBeatId, setActiveBeatId] = useState<string | null>(null);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [genre, setGenre] = useState('Todos');
  const [sort, setSort] = useState<'popular' | 'recent'>('popular');
  const [surprise, setSurprise] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [newPlaylistDescription, setNewPlaylistDescription] = useState('');
  const [editingPlaylistId, setEditingPlaylistId] = useState<string | null>(null);
  const [editingPlaylistName, setEditingPlaylistName] = useState('');
  const [editingPlaylistDescription, setEditingPlaylistDescription] = useState('');
  const [draggedPlaylistItemId, setDraggedPlaylistItemId] = useState<string | null>(null);
  const [pendingRemoval, setPendingRemoval] = useState<{ playlistId: string; beatId: string; beatTitle: string } | null>(null);
  const playlistsQuery = useQuery({ queryKey: ['playlists'], queryFn: getPlaylists });
  const recommendationsQuery = useQuery({ queryKey: ['playlist-recommendations', genre, sort, surprise], queryFn: () => getRecommendations({ genre, sort, surprise }) });
  const playlists = useMemo(() => playlistsQuery.data ?? [], [playlistsQuery.data]);
  const selectedPlaylist = playlists.find((playlist) => playlist.id === selectedPlaylistId) ?? playlists[0] ?? null;
  const genres = useMemo(() => ['Todos', ...new Set((recommendationsQuery.data?.items ?? []).map((beat) => beat.genre).filter(Boolean) as string[])], [recommendationsQuery.data?.items]);
  useEffect(() => { if (!selectedPlaylistId && playlists[0]) setSelectedPlaylistId(playlists[0].id); }, [playlists, selectedPlaylistId]);
  const createMutation = useMutation({
    mutationFn: () => createPlaylist(newPlaylistName.trim(), newPlaylistDescription.trim()),
    onSuccess: (playlist) => { queryClient.setQueryData<Playlist[]>(['playlists'], (current) => [playlist, ...(current ?? [])]); setSelectedPlaylistId(playlist.id); setNewPlaylistName(''); setNewPlaylistDescription(''); toast.success('Playlist creada'); },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });
  const updateMutation = useMutation({
    mutationFn: () => updatePlaylist(editingPlaylistId!, { name: editingPlaylistName.trim(), description: editingPlaylistDescription.trim() || null }),
    onSuccess: (playlist) => { queryClient.setQueryData<Playlist[]>(['playlists'], (current) => (current ?? []).map((item) => item.id === playlist.id ? playlist : item)); setEditingPlaylistId(null); toast.success('Playlist actualizada'); },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });
  const addMutation = useMutation({
    mutationFn: ({ playlistId, beatId }: { playlistId: string; beatId: string }) => addBeatToPlaylist(playlistId, beatId),
    onSuccess: (playlist) => { queryClient.setQueryData<Playlist[]>(['playlists'], (current) => (current ?? []).map((item) => (item.id === playlist.id ? playlist : item))); setSelectedPlaylistId(playlist.id); toast.success(t('playlistBeatAdded')); },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });
  const removeMutation = useMutation({
    mutationFn: ({ playlistId, beatId }: { playlistId: string; beatId: string }) => removeBeatFromPlaylist(playlistId, beatId),
    onSuccess: (playlist) => { queryClient.setQueryData<Playlist[]>(['playlists'], (current) => (current ?? []).map((item) => (item.id === playlist.id ? playlist : item))); setPendingRemoval(null); toast.success(t('playlistBeatRemoved')); },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });
  useEffect(() => {
    if (!pendingRemoval) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !removeMutation.isPending) setPendingRemoval(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pendingRemoval, removeMutation.isPending]);
  const visibilityMutation = useMutation({
    mutationFn: ({ playlistId, isPublic }: { playlistId: string; isPublic: boolean }) => updatePlaylist(playlistId, { isPublic }),
    onSuccess: (playlist) => { queryClient.setQueryData<Playlist[]>(['playlists'], (current) => (current ?? []).map((item) => (item.id === playlist.id ? playlist : item))); toast.success(t(playlist.isPublic ? 'playlistNowPublic' : 'playlistNowPrivate')); },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });
  const reorderMutation = useMutation({
    mutationFn: ({ playlistId, beatIds }: { playlistId: string; beatIds: string[] }) => reorderPlaylist(playlistId, beatIds),
    onSuccess: (playlist) => { queryClient.setQueryData<Playlist[]>(['playlists'], (current) => (current ?? []).map((item) => item.id === playlist.id ? playlist : item)); setDraggedPlaylistItemId(null); toast.success('Orden de la playlist actualizado'); },
    onError: (error) => { void queryClient.invalidateQueries({ queryKey: ['playlists'] }); setDraggedPlaylistItemId(null); toast.error(getApiErrorMessage(error)); },
  });
  const handlePlaylistItemDrop = (playlistId: string, targetItemId: string) => {
    if (!draggedPlaylistItemId || draggedPlaylistItemId === targetItemId || reorderMutation.isPending) return;
    const playlist = playlists.find((item) => item.id === playlistId);
    if (!playlist) return;
    const nextItems = [...playlist.items];
    const sourceIndex = nextItems.findIndex((item) => item.id === draggedPlaylistItemId);
    const targetIndex = nextItems.findIndex((item) => item.id === targetItemId);
    if (sourceIndex < 0 || targetIndex < 0) return;
    const [movedItem] = nextItems.splice(sourceIndex, 1);
    nextItems.splice(sourceIndex < targetIndex ? targetIndex - 1 : targetIndex, 0, movedItem);
    queryClient.setQueryData<Playlist[]>(['playlists'], (current) => (current ?? []).map((item) => item.id === playlistId ? { ...item, items: nextItems } : item));
    reorderMutation.mutate({ playlistId, beatIds: nextItems.map((item) => item.beat.id) });
  };
  const playBeat = (beat: PlaylistBeat) => {
    if (!beat.audio?.audioUrl) return;
    if (activeBeatId === beat.id) { audioRef.current?.pause(); setActiveBeatId(null); return; }
    audioRef.current?.pause();
    const audio = new Audio(beat.audio.audioUrl); audio.onended = () => setActiveBeatId(null); audioRef.current = audio;
    void audio.play().catch(() => setActiveBeatId(null)); setActiveBeatId(beat.id);
  };

  return <div className="space-y-6">
    <div><h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Playlists</h1><p className="mt-1 text-sm text-slate-500">Escuchá, guardá y descubrí beats según tus gustos.</p></div>
    <div className="grid gap-6 xl:grid-cols-[.85fr_1.15fr]">
      <Card>
        <CardHeader><div><CardTitle className="flex items-center gap-2"><ListMusic size={20} className="text-brand-600" /> Mis playlists</CardTitle><p className="mt-1 text-xs text-slate-500">Tus selecciones guardadas y listas para escuchar.</p></div></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2"><div className="flex gap-2"><Input value={newPlaylistName} onChange={(event) => setNewPlaylistName(event.target.value)} placeholder="Nombre de la playlist" /><Button type="button" disabled={!newPlaylistName.trim() || createMutation.isPending} onClick={() => createMutation.mutate()}><Plus size={16} /> Crear</Button></div><Input value={newPlaylistDescription} onChange={(event) => setNewPlaylistDescription(event.target.value)} placeholder="Descripción opcional: mood, proyecto o contexto" /></div>
          {playlists.length === 0 ? <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700">Todavía no tenés playlists. Creá la primera y agregá beats desde las recomendaciones.</div> : playlists.map((playlist) => <button key={playlist.id} type="button" onClick={() => setSelectedPlaylistId(playlist.id)} className={`w-full rounded-xl border p-4 text-left transition ${selectedPlaylist?.id === playlist.id ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/10' : 'border-slate-200 dark:border-slate-700'}`}><div className="flex items-center justify-between gap-3"><span className="font-semibold text-slate-900 dark:text-white">{playlist.name}</span><div className="flex items-center gap-2"><Badge>{playlist.items.length} beats</Badge><Badge>{t(playlist.isPublic ? 'playlistPublic' : 'playlistPrivate')}</Badge></div></div></button>)}
          {selectedPlaylist && <div className="border-t border-slate-200 pt-4 dark:border-slate-700">
            {editingPlaylistId === selectedPlaylist.id ? <div className="mb-4 rounded-xl border border-brand-200 bg-brand-50 p-3 dark:border-brand-500/30 dark:bg-brand-500/10"><div className="space-y-2"><Input value={editingPlaylistName} onChange={(event) => setEditingPlaylistName(event.target.value)} placeholder="Nombre de la playlist" /><Input value={editingPlaylistDescription} onChange={(event) => setEditingPlaylistDescription(event.target.value)} placeholder="Descripción de la playlist" /></div><p className="mt-3 text-xs font-medium text-brand-700 dark:text-brand-300">Modo edición activo: arrastrá las canciones para cambiar su orden.</p><div className="mt-3 flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => { setEditingPlaylistId(null); setDraggedPlaylistItemId(null); }}><X size={15} /> Cancelar</Button><Button type="button" disabled={!editingPlaylistName.trim() || updateMutation.isPending} onClick={() => updateMutation.mutate()}><Save size={15} /> Guardar</Button></div></div> : <div className="mb-3 flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{selectedPlaylist.name}</p><p className="mt-1 text-sm text-slate-500">{selectedPlaylist.description || 'Sin descripción'}</p></div><div className="flex flex-wrap gap-2"><Button type="button" variant="outline" size="sm" disabled={visibilityMutation.isPending} onClick={() => visibilityMutation.mutate({ playlistId: selectedPlaylist.id, isPublic: !selectedPlaylist.isPublic })}>{t(selectedPlaylist.isPublic ? 'makePlaylistPrivate' : 'makePlaylistPublic')}</Button><Button type="button" variant="ghost" size="sm" onClick={() => { setEditingPlaylistId(selectedPlaylist.id); setEditingPlaylistName(selectedPlaylist.name); setEditingPlaylistDescription(selectedPlaylist.description ?? ''); }}><Pencil size={15} /> Editar</Button></div></div>}
            <div className="space-y-2">{selectedPlaylist.items.length === 0 ? <p className="text-sm text-slate-500">Playlist vacía.</p> : selectedPlaylist.items.map((item) => <BeatRow key={item.id} beat={item.beat} active={activeBeatId === item.beat.id} onPlay={() => playBeat(item.beat)} onAdd={() => setPendingRemoval({ playlistId: selectedPlaylist.id, beatId: item.beat.id, beatTitle: item.beat.title })} actionLabel={t('removeBeatFromPlaylist')} actionDisabled={removeMutation.isPending} isInPlaylist dragEnabled={editingPlaylistId === selectedPlaylist.id} isDragged={draggedPlaylistItemId === item.id} onDragStart={() => setDraggedPlaylistItemId(item.id)} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); handlePlaylistItemDrop(selectedPlaylist.id, item.id); }} onDragEnd={() => setDraggedPlaylistItemId(null)} />)}</div>
          </div>}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><div><CardTitle className="flex items-center gap-2"><Compass size={20} className="text-brand-600" /> Recomendado para vos</CardTitle><p className="mt-1 text-xs text-slate-500">Basado en tus géneros favoritos. Podés cambiar el criterio cuando quieras.</p></div><Sparkles className="text-brand-600" size={21} /></CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2"><Button type="button" size="sm" variant={surprise ? 'default' : 'outline'} onClick={() => setSurprise((value) => !value)}><WandSparkles size={15} /> Sorprendeme</Button>{genres.map((item) => <Button key={item} type="button" size="sm" variant={!surprise && genre === item ? 'default' : 'outline'} onClick={() => { setSurprise(false); setGenre(item); }}>{item}</Button>)}<Button type="button" size="sm" variant={sort === 'popular' ? 'default' : 'outline'} onClick={() => setSort('popular')}>Más likes</Button><Button type="button" size="sm" variant={sort === 'recent' ? 'default' : 'outline'} onClick={() => setSort('recent')}>Más recientes</Button></div>
          <div className="mt-5 max-h-[36rem] space-y-2 overflow-y-auto overscroll-contain pr-2">
            {recommendationsQuery.isLoading ? <p className="py-10 text-center text-sm text-slate-500">Buscando beats para vos…</p> : recommendationsQuery.data?.items.length ? recommendationsQuery.data.items.map((beat) => {
              const isInPlaylist = selectedPlaylist?.items.some((item) => item.beat.id === beat.id) ?? false;
              const canToggle = Boolean(selectedPlaylist);
              return <BeatRow key={beat.id} beat={beat} active={activeBeatId === beat.id} onPlay={() => playBeat(beat)} actionDisabled={addMutation.isPending || removeMutation.isPending} onAdd={canToggle ? () => {
                if (!selectedPlaylist) return;
                const payload = { playlistId: selectedPlaylist.id, beatId: beat.id };
                if (isInPlaylist) setPendingRemoval({ ...payload, beatTitle: beat.title });
                else addMutation.mutate(payload);
              } : undefined} actionLabel={t(isInPlaylist ? 'removeBeatFromPlaylist' : 'addBeatToPlaylist')} isInPlaylist={isInPlaylist} />;
            }) : <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700">No encontramos beats con ese filtro. Probá “Sorprendeme” o cambiá el género.</div>}
          </div>
          {!selectedPlaylist && <p className="mt-4 text-xs text-slate-500">{t('createPlaylistFirst')}</p>}
          {recommendationsQuery.data?.preferences?.length ? <p className="mt-5 text-xs text-slate-500">Tus gustos: <span className="font-semibold text-slate-700 dark:text-slate-300">{recommendationsQuery.data.preferences.join(', ')}</span></p> : null}
        </CardContent>
      </Card>
    </div>
    {pendingRemoval && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4" onClick={() => { if (!removeMutation.isPending) setPendingRemoval(null); }}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="remove-playlist-beat-title" aria-describedby="remove-playlist-beat-description" className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900" onClick={(event) => event.stopPropagation()}>
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-500/10 dark:text-red-300"><Trash2 size={20} /></div>
        <h2 id="remove-playlist-beat-title" className="text-lg font-semibold text-slate-900 dark:text-white">{t('removePlaylistBeatTitle')}</h2>
        <p id="remove-playlist-beat-description" className="mt-2 text-sm leading-6 text-slate-500">{t('removePlaylistBeatDescription')} <span className="font-semibold text-slate-700 dark:text-slate-200">{pendingRemoval.beatTitle}</span></p>
        <div className="mt-6 flex justify-end gap-2">
          <Button type="button" variant="outline" autoFocus disabled={removeMutation.isPending} onClick={() => setPendingRemoval(null)}>{t('cancel')}</Button>
          <Button type="button" variant="danger" disabled={removeMutation.isPending} onClick={() => removeMutation.mutate({ playlistId: pendingRemoval.playlistId, beatId: pendingRemoval.beatId })}><Trash2 size={15} />{t('removePlaylistBeatConfirm')}</Button>
        </div>
      </div>
    </div>}
  </div>;
}
