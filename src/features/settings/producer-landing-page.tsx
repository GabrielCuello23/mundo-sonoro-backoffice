import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Globe2, Lock, Settings2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getApiErrorMessage } from '@/lib/auth';
import { useLanguage } from '@/providers/language-provider';
import { getProducerSubscription } from './subscription-api';
import { getProducerLanding, updateProducerLanding, type ProducerLanding } from './landing-api';
import { LandingBuilder, normalizeLandingDocument } from './landing-builder';
import { PlanActivationModal } from './plan-activation-modal';
import { Button } from '@/components/ui/button';

const frontendUrl = import.meta.env.VITE_FRONTEND_URL || import.meta.env.VITE_PUBLIC_APP_URL || 'http://localhost:3000';
const storeDomain = (import.meta.env.VITE_STORE_DOMAIN || new URL(frontendUrl).hostname).replace(/^https?:\/\//, '').replace(/\/$/, '');

export function ProducerLandingPage() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const landingQuery = useQuery({ queryKey: ['producer-landing'], queryFn: getProducerLanding });
  const subscriptionQuery = useQuery({ queryKey: ['producer-subscription'], queryFn: getProducerSubscription });
  const [draft, setDraft] = useState<ProducerLanding | null>(null);
  const [activatePlanModalOpen, setActivatePlanModalOpen] = useState(false);

  useEffect(() => {
    if (landingQuery.data) setDraft(landingQuery.data.public);
  }, [landingQuery.data]);

  const saveMutation = useMutation({
    mutationFn: () => updateProducerLanding(draft ?? {}),
    onSuccess: (result) => {
      queryClient.setQueryData(['producer-landing'], result);
      setDraft(result.public);
      toast.success(t('landingSaved'));
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });

  const update = (patch: Partial<ProducerLanding>) => setDraft((current) => current ? { ...current, ...patch } : current);
  if (landingQuery.isLoading || subscriptionQuery.isLoading || !draft) return <div className="py-16 text-center text-sm text-slate-500">{t('loading')}</div>;

  const canCustomize = landingQuery.data?.canCustomize && subscriptionQuery.data?.canUseProStorefront;
  const document = normalizeLandingDocument(draft.document, draft.heroTitle ?? '');

  return <div className="space-y-6">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">{t('landingPlanLabel')}</p><h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{t('myLanding')}</h1><p className="mt-1 max-w-2xl text-sm text-slate-500">{t('landingDescription')}</p></div>{canCustomize && <Badge className="w-fit bg-brand-100 text-brand-700"><Sparkles size={13} /> {t('landingProActive')}</Badge>}</div>
    {!canCustomize && <Card className="overflow-hidden border-brand-200 dark:border-brand-500/30"><CardContent className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-start gap-4"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300"><Lock size={19} /></span><div><h2 className="font-bold text-slate-900 dark:text-white">{t('landingProRequired')}</h2><p className="mt-1 max-w-xl text-sm leading-6 text-slate-500">{t('landingProRequiredDescription')} <strong>{t('storeSubdomainHint').replace('{domain}', storeDomain)}</strong>.</p></div></div><Button type="button" onClick={() => setActivatePlanModalOpen(true)} className="shrink-0">{t('activatePro')}</Button></CardContent></Card>}
    <Card className={!canCustomize ? 'opacity-60' : ''}><CardHeader><CardTitle className="flex items-center gap-2"><Globe2 size={19} className="text-brand-600" /> {t('landingBuilderSection')}</CardTitle><span className="hidden items-center gap-1 text-xs text-slate-500 sm:flex"><Settings2 size={13} /> {t('landingBuilderMode')}</span></CardHeader><CardContent><fieldset disabled={!canCustomize || saveMutation.isPending}><LandingBuilder value={document} title={draft.heroTitle ?? ''} primaryColor={draft.primaryColor} onChange={(next) => update({ document: next })} onSave={() => saveMutation.mutate()} saving={saveMutation.isPending} /></fieldset></CardContent></Card>
    <Card className={!canCustomize ? 'opacity-60' : ''}><CardHeader><CardTitle>{t('landingAdvancedSettings')}</CardTitle></CardHeader><CardContent className="space-y-5"><fieldset disabled={!canCustomize || saveMutation.isPending} className="space-y-5"><div className="grid gap-4 sm:grid-cols-2"><div><Label htmlFor="landing-primary-color">{t('landingPrimaryColor')}</Label><Input id="landing-primary-color" type="color" value={draft.primaryColor} onChange={(event) => update({ primaryColor: event.target.value })} className="h-10 p-1" /></div><div><Label htmlFor="landing-secondary-color">{t('landingSecondaryColor')}</Label><Input id="landing-secondary-color" type="color" value={draft.secondaryColor} onChange={(event) => update({ secondaryColor: event.target.value })} className="h-10 p-1" /></div></div><div className="grid gap-4 sm:grid-cols-2"><div><Label htmlFor="landing-logo-url">{t('landingLogoUrl')}</Label><Input id="landing-logo-url" type="url" value={draft.logoUrl ?? ''} onChange={(event) => update({ logoUrl: event.target.value })} placeholder="https://…" /></div><div><Label htmlFor="landing-cover-url">{t('landingCoverUrl')}</Label><Input id="landing-cover-url" type="url" value={draft.coverUrl ?? ''} onChange={(event) => update({ coverUrl: event.target.value })} placeholder="https://…" /></div></div><div><Label htmlFor="landing-seo-title">{t('landingSeoTitle')}</Label><Input id="landing-seo-title" value={draft.seoTitle ?? ''} onChange={(event) => update({ seoTitle: event.target.value })} /></div><div><Label htmlFor="landing-seo-description">{t('landingSeoDescription')}</Label><textarea id="landing-seo-description" value={draft.seoDescription ?? ''} onChange={(event) => update({ seoDescription: event.target.value })} rows={3} maxLength={320} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white" /></div><label className="flex items-center gap-3 text-sm font-semibold text-slate-700 dark:text-slate-200"><input type="checkbox" checked={draft.enabled} onChange={(event) => update({ enabled: event.target.checked })} /> {t('publishLanding')}</label></fieldset></CardContent></Card>
    <PlanActivationModal
      open={activatePlanModalOpen}
      onClose={() => setActivatePlanModalOpen(false)}
      plan="PRO"
      paymentLabel="activatePro"
    />
  </div>;
}
