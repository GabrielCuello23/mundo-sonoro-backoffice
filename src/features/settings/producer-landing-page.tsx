import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, Globe2, Lock, Save, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getApiErrorMessage } from '@/lib/auth';
import { useLanguage } from '@/providers/language-provider';
import { getProducerSubscription } from './subscription-api';
import { getProducerLanding, updateProducerLanding, type ProducerLanding } from './landing-api';

const frontendUrl = import.meta.env.VITE_FRONTEND_URL || import.meta.env.VITE_PUBLIC_APP_URL || 'http://localhost:3000';
const storeDomain = (import.meta.env.VITE_STORE_DOMAIN || new URL(frontendUrl).hostname).replace(/^https?:\/\//, '').replace(/\/$/, '');

export function ProducerLandingPage() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const landingQuery = useQuery({ queryKey: ['producer-landing'], queryFn: getProducerLanding });
  const subscriptionQuery = useQuery({ queryKey: ['producer-subscription'], queryFn: getProducerSubscription });
  const [draft, setDraft] = useState<ProducerLanding | null>(null);

  useEffect(() => {
    if (landingQuery.data) setDraft(landingQuery.data.public);
  }, [landingQuery.data]);

  const saveMutation = useMutation({
    mutationFn: () => updateProducerLanding(draft ?? {}),
    onSuccess: (result) => {
      queryClient.setQueryData(['producer-landing'], result);
      toast.success('Landing guardada.');
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });

  const update = (patch: Partial<ProducerLanding>) => setDraft((current) => current ? { ...current, ...patch } : current);
  if (landingQuery.isLoading || subscriptionQuery.isLoading || !draft) {
    return <div className="py-16 text-center text-sm text-slate-500">{t('loading')}</div>;
  }

  const canCustomize = landingQuery.data?.canCustomize && subscriptionQuery.data?.canUseProStorefront;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">Plan Pro</p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Mi landing</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">Construí una web propia para presentar tus beats, kits y servicios en un subdominio de Mundo Sonoro.</p>
        </div>
        {canCustomize && <Badge className="w-fit bg-brand-100 text-brand-700"><Sparkles size={13} /> Landing Pro activa</Badge>}
      </div>

      {!canCustomize && (
        <Card className="overflow-hidden border-brand-200 dark:border-brand-500/30">
          <CardContent className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300"><Lock size={19} /></span>
              <div><h2 className="font-bold text-slate-900 dark:text-white">Disponible con el Plan Pro</h2><p className="mt-1 max-w-xl text-sm leading-6 text-slate-500">Activá la landing propia por ARS 20.000 mensuales y usá una URL como <strong>tu-nombre.{storeDomain}</strong>.</p></div>
            </div>
            <a href={`${frontendUrl}/subscribe?plan=PRO`} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-700">Activar Plan Pro <ExternalLink size={15} /></a>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.1fr_.9fr]">
        <Card className={!canCustomize ? 'opacity-60' : ''}>
          <CardHeader><CardTitle className="flex items-center gap-2"><Globe2 size={19} className="text-brand-600" /> Configuración pública</CardTitle></CardHeader>
          <CardContent className="space-y-5">
            <fieldset disabled={!canCustomize || saveMutation.isPending} className="space-y-5">
              <div><Label htmlFor="landing-hero-title">Título principal</Label><Input id="landing-hero-title" value={draft.heroTitle ?? ''} onChange={(event) => update({ heroTitle: event.target.value })} placeholder="DJ Nombre" /></div>
              <div><Label htmlFor="landing-hero-subtitle">Texto de presentación</Label><textarea id="landing-hero-subtitle" value={draft.heroSubtitle ?? ''} onChange={(event) => update({ heroSubtitle: event.target.value })} rows={4} maxLength={280} placeholder="Beats, sonidos y servicios para llevar tus ideas más lejos." className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white" /></div>
              <div className="grid gap-4 sm:grid-cols-2"><div><Label htmlFor="landing-logo-url">URL del logo</Label><Input id="landing-logo-url" type="url" value={draft.logoUrl ?? ''} onChange={(event) => update({ logoUrl: event.target.value })} placeholder="https://..." /></div><div><Label htmlFor="landing-cover-url">URL de portada</Label><Input id="landing-cover-url" type="url" value={draft.coverUrl ?? ''} onChange={(event) => update({ coverUrl: event.target.value })} placeholder="https://..." /></div></div>
              <div className="grid gap-4 sm:grid-cols-2"><div><Label htmlFor="landing-primary-color">Color principal</Label><Input id="landing-primary-color" type="color" value={draft.primaryColor} onChange={(event) => update({ primaryColor: event.target.value })} className="h-10 p-1" /></div><div><Label htmlFor="landing-secondary-color">Color secundario</Label><Input id="landing-secondary-color" type="color" value={draft.secondaryColor} onChange={(event) => update({ secondaryColor: event.target.value })} className="h-10 p-1" /></div></div>
              <div><Label htmlFor="landing-seo-title">Título SEO</Label><Input id="landing-seo-title" value={draft.seoTitle ?? ''} onChange={(event) => update({ seoTitle: event.target.value })} placeholder="DJ Nombre · Beats y servicios" /></div>
              <div><Label htmlFor="landing-seo-description">Descripción SEO</Label><textarea id="landing-seo-description" value={draft.seoDescription ?? ''} onChange={(event) => update({ seoDescription: event.target.value })} rows={3} maxLength={320} placeholder="Encontrá beats, kits y servicios de DJ Nombre." className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white" /></div>
              <label className="flex items-center gap-3 text-sm font-semibold text-slate-700 dark:text-slate-200"><input type="checkbox" checked={draft.enabled} onChange={(event) => update({ enabled: event.target.checked })} /> Publicar mi landing Pro</label>
            </fieldset>
            <div className="flex justify-end border-t border-slate-100 pt-4 dark:border-slate-800"><Button type="button" onClick={() => saveMutation.mutate()} disabled={!canCustomize || saveMutation.isPending}><Save size={16} /> {saveMutation.isPending ? 'Guardando…' : 'Guardar landing'}</Button></div>
          </CardContent>
        </Card>

        <Card className="overflow-hidden"><CardHeader><CardTitle>Vista previa</CardTitle></CardHeader><div className="relative min-h-[360px] overflow-hidden p-6 text-white" style={{ backgroundColor: '#0b0d0b', backgroundImage: draft.coverUrl ? `linear-gradient(rgba(11,13,11,.72), rgba(11,13,11,.96)), url(${draft.coverUrl})` : undefined, backgroundSize: 'cover', backgroundPosition: 'center' }}><div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl text-2xl font-bold" style={{ backgroundColor: draft.primaryColor, color: '#0b0d0b' }}>{draft.logoUrl ? <img src={draft.logoUrl} alt="" className="h-full w-full object-cover" /> : 'M'}</div><p className="mt-8 text-xs font-bold uppercase tracking-[0.2em]" style={{ color: draft.primaryColor }}>Tu tienda Pro</p><h2 className="mt-3 text-4xl font-black tracking-tight">{draft.heroTitle || 'Tu nombre artístico'}</h2><p className="mt-4 max-w-md text-sm leading-6 text-white/65">{draft.heroSubtitle || 'Tu presentación aparecerá aquí.'}</p><div className="mt-8 flex gap-2"><span className="rounded-full px-4 py-2 text-xs font-bold" style={{ backgroundColor: draft.primaryColor, color: '#0b0d0b' }}>Escuchar beats</span><span className="rounded-full border border-white/20 px-4 py-2 text-xs font-bold">Contactar</span></div></div></Card>
      </div>
    </div>
  );
}
