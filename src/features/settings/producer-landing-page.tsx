import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, ExternalLink, Globe2, Lock, Settings2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getApiErrorMessage } from '@/lib/auth';
import { useLanguage } from '@/providers/language-provider';
import { getProducerSubscription } from './subscription-api';
import { getLandingColorTargets, getProducerLanding, updateProducerLanding, type ProducerLanding } from './landing-api';
import { LandingBuilder, normalizeLandingDocument } from './landing-builder';
import { PlanActivationModal } from './plan-activation-modal';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/stores/auth-store';

const frontendUrl = import.meta.env.VITE_FRONTEND_URL || import.meta.env.VITE_PUBLIC_APP_URL || 'http://localhost:3000';
const storeDomain = (import.meta.env.VITE_STORE_DOMAIN || new URL(frontendUrl).hostname).replace(/^https?:\/\//, '').replace(/\/$/, '');

function stableSerialize(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableSerialize).join(',')}]`;
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, entry]) => entry !== undefined)
      .sort(([left], [right]) => left.localeCompare(right));
    return `{${entries.map(([key, entry]) => `${JSON.stringify(key)}:${stableSerialize(entry)}`).join(',')}}`;
  }
  return JSON.stringify(value) ?? 'undefined';
}

function LandingColorField({ id, label, hint, value, onChange }: { id: string; label: string; hint: string; value: string; onChange: (value: string) => void }) {
  const { t } = useLanguage();
  const [hex, setHex] = useState(value);
  useEffect(() => setHex(value), [value]);
  return <div className="space-y-2"><Label htmlFor={`${id}-hex`}>{label}</Label><p className="text-xs leading-5 text-slate-500">{hint}</p><div className="flex items-center gap-2"><input id={id} type="color" aria-label={label} value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#000000'} onChange={(event) => onChange(event.target.value)} className="h-10 w-14 cursor-pointer rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-950" /><Input id={`${id}-hex`} value={hex} aria-label={`${label} — ${t('landingHexCode')}`} maxLength={7} spellCheck={false} onChange={(event) => { const next = event.target.value; setHex(next); if (/^#[0-9a-f]{6}$/i.test(next)) onChange(next); }} onBlur={() => setHex(value)} className="max-w-36 font-mono uppercase" /></div></div>;
}

export function ProducerLandingPage() {
  const { t, language } = useLanguage();
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const landingQuery = useQuery({ queryKey: ['producer-landing'], queryFn: getProducerLanding });
  const subscriptionQuery = useQuery({ queryKey: ['producer-subscription'], queryFn: getProducerSubscription });
  const colorTargetsQuery = useQuery({ queryKey: ['landing-color-targets', user?.username, language], queryFn: () => getLandingColorTargets(user!.username!, language), enabled: Boolean(user?.username) });
  const [draft, setDraft] = useState<ProducerLanding | null>(null);
  const [activatePlanModalOpen, setActivatePlanModalOpen] = useState(false);
  const [firstPublishModalOpen, setFirstPublishModalOpen] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [activeStep, setActiveStep] = useState<'content' | 'design' | 'publish'>('content');
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);

  useEffect(() => {
    if (landingQuery.data) setDraft(landingQuery.data.public);
  }, [landingQuery.data]);

  const saveMutation = useMutation({
    mutationFn: () => updateProducerLanding(draft ?? {}),
    onSuccess: (result) => {
      const isFirstCreation = !landingQuery.data?.public.id;
      queryClient.setQueryData(['producer-landing'], result);
      setDraft(result.public);
      toast.success(t('landingSaved'));
      if (isFirstCreation && result.public.enabled) setFirstPublishModalOpen(true);
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });

  const update = (patch: Partial<ProducerLanding>) => setDraft((current) => current ? { ...current, ...patch } : current);
  const publicUrl = useMemo(() => {
    if (!user?.username) return null;
    const frontend = new URL(frontendUrl);
    return `${frontend.protocol}//${user.username}.${storeDomain}`;
  }, [user?.username]);
  if (landingQuery.isLoading || subscriptionQuery.isLoading || !draft) return <div className="py-16 text-center text-sm text-slate-500">{t('loading')}</div>;

  const canCustomize = landingQuery.data?.canCustomize && subscriptionQuery.data?.canUseProStorefront;
  const document = normalizeLandingDocument(draft.document, draft.heroTitle ?? '');
  const hasChanges = stableSerialize(draft) !== stableSerialize(landingQuery.data?.public);
  const copyPublicUrl = async () => {
    if (!publicUrl) return;
    await navigator.clipboard.writeText(publicUrl);
    setCopiedUrl(true);
    window.setTimeout(() => setCopiedUrl(false), 1800);
  };

  return <div className="space-y-6">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">{t('landingPlanLabel')}</p><h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{t('myLanding')}</h1><p className="mt-1 max-w-2xl text-sm text-slate-500">{t('landingDescription')}</p></div>{canCustomize && <Badge className="w-fit bg-brand-100 text-brand-700"><Sparkles size={13} /> {t('landingProActive')}</Badge>}</div>
    {publicUrl && <Card><CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t(landingQuery.data?.public.enabled ? 'landingPublishedStatus' : 'landingUnpublishedStatus')}</p><a href={publicUrl} target="_blank" rel="noreferrer" className="mt-1 block truncate text-sm font-semibold text-brand-700 hover:underline dark:text-brand-300">{publicUrl}</a></div><div className="flex shrink-0 gap-2"><Button type="button" variant="outline" onClick={copyPublicUrl}><Copy size={15} />{copiedUrl ? t('landingUrlCopied') : t('landingCopyUrl')}</Button><Button type="button" variant="outline" onClick={() => window.open(publicUrl, '_blank', 'noopener,noreferrer')} disabled={!landingQuery.data?.public.enabled}><ExternalLink size={15} />{t('landingOpenWebsite')}</Button></div></CardContent></Card>}
    {!canCustomize && <Card className="overflow-hidden border-brand-200 dark:border-brand-500/30"><CardContent className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-start gap-4"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300"><Lock size={19} /></span><div><h2 className="font-bold text-slate-900 dark:text-white">{t('landingProRequired')}</h2><p className="mt-1 max-w-xl text-sm leading-6 text-slate-500">{t('landingProRequiredDescription')} <strong>{t('storeSubdomainHint').replace('{domain}', storeDomain)}</strong>.</p></div></div><Button type="button" onClick={() => setActivatePlanModalOpen(true)} className="shrink-0">{t('activatePro')}</Button></CardContent></Card>}
    <nav aria-label={t('landingWorkflow')} className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900">{(['content', 'design', 'publish'] as const).map((step, index) => <button key={step} type="button" aria-current={activeStep === step ? 'step' : undefined} onClick={() => setActiveStep(step)} className={`rounded-lg px-3 py-3 text-left transition ${activeStep === step ? 'bg-brand-100 text-brand-800 dark:bg-brand-500/15 dark:text-brand-200' : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'}`}><span className="block text-[11px] font-bold uppercase tracking-wide">{t('landingWorkflowStep').replace('{number}', String(index + 1))}</span><span className="mt-1 block text-sm font-bold">{t(step === 'content' ? 'landingStepContent' : step === 'design' ? 'landingStepDesign' : 'landingStepPublish')}</span></button>)}</nav>
    {hasChanges && <div role="status" className="flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-500/30 dark:bg-amber-500/10 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-bold text-amber-900 dark:text-amber-200">{t(landingQuery.data?.public.enabled ? 'landingChangesUnpublished' : 'landingChangesUnsaved')}</p><p className="mt-1 text-xs text-amber-800 dark:text-amber-300">{t(draft.enabled ? 'landingSaveToUpdateLive' : landingQuery.data?.public.enabled ? 'landingSaveToUnpublish' : 'landingSaveToUpdateLive')}</p></div><Button type="button" onClick={() => saveMutation.mutate()} disabled={!canCustomize || saveMutation.isPending}>{saveMutation.isPending ? t('saving') : t(draft.enabled ? 'landingSaveAndPublish' : landingQuery.data?.public.enabled ? 'landingSaveAndUnpublish' : 'landingSaveDraft')}</Button></div>}
    {activeStep === 'design' && <Card className={!canCustomize ? 'opacity-60' : ''}><CardHeader><CardTitle>{t('landingColorsTitle')}</CardTitle><p className="text-sm text-slate-500">{t('landingColorsHint')}</p></CardHeader><CardContent><fieldset disabled={!canCustomize || saveMutation.isPending} className="grid gap-5 sm:grid-cols-2"><LandingColorField id="landing-primary-color" label={t('landingPrimaryColor')} hint={t('landingPrimaryColorHint')} value={draft.primaryColor} onChange={(primaryColor) => update({ primaryColor })} /><LandingColorField id="landing-secondary-color" label={t('landingSecondaryColor')} hint={t('landingSecondaryColorHint')} value={draft.secondaryColor} onChange={(secondaryColor) => update({ secondaryColor })} /></fieldset></CardContent></Card>}
    <Card className={!canCustomize ? 'opacity-60' : ''}><CardHeader><CardTitle className="flex items-center gap-2"><Globe2 size={19} className="text-brand-600" /> {t('landingBuilderSection')}</CardTitle><span className="hidden items-center gap-1 text-xs text-slate-500 sm:flex"><Settings2 size={13} /> {t('landingBuilderMode')}</span></CardHeader><CardContent><fieldset disabled={!canCustomize || saveMutation.isPending}><LandingBuilder colorTargets={colorTargetsQuery.data} colorTargetsUnavailable={colorTargetsQuery.isError} value={document} title={draft.heroTitle ?? ''} landing={draft} previewUrl={user?.username ? new URL(`/preview/${encodeURIComponent(user.username)}`, frontendUrl).toString() : null} activeStep={activeStep} selectedBlockId={selectedBlockId} onSelectBlock={(id) => { setSelectedBlockId(id); setActiveStep('content'); }} onChange={(next) => update({ document: next })} /></fieldset></CardContent></Card>
    {activeStep === 'publish' && <Card className={!canCustomize ? 'opacity-60' : ''}><CardHeader><CardTitle>{t('landingAdvancedSettings')}</CardTitle></CardHeader><CardContent className="space-y-5"><fieldset disabled={!canCustomize || saveMutation.isPending} className="space-y-5"><div className="grid gap-4 sm:grid-cols-2"><div><Label htmlFor="landing-logo-url">{t('landingLogoUrl')}</Label><Input id="landing-logo-url" type="url" value={draft.logoUrl ?? ''} onChange={(event) => update({ logoUrl: event.target.value })} placeholder="https://…" /></div><div><Label htmlFor="landing-cover-url">{t('landingCoverUrl')}</Label><Input id="landing-cover-url" type="url" value={draft.coverUrl ?? ''} onChange={(event) => update({ coverUrl: event.target.value })} placeholder="https://…" /></div></div><div><Label htmlFor="landing-seo-title">{t('landingSeoTitle')}</Label><Input id="landing-seo-title" value={draft.seoTitle ?? ''} onChange={(event) => update({ seoTitle: event.target.value })} /></div><div><Label htmlFor="landing-seo-description">{t('landingSeoDescription')}</Label><textarea id="landing-seo-description" value={draft.seoDescription ?? ''} onChange={(event) => update({ seoDescription: event.target.value })} rows={3} maxLength={320} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white" /></div><label className="flex items-center gap-3 text-sm font-semibold text-slate-700 dark:text-slate-200"><input type="checkbox" checked={draft.enabled} onChange={(event) => update({ enabled: event.target.checked })} /> {t('publishLanding')}</label><p className="text-xs text-slate-500">{t('landingPublishHint')}</p></fieldset></CardContent></Card>}
    <PlanActivationModal
      open={activatePlanModalOpen}
      onClose={() => setActivatePlanModalOpen(false)}
      plan="PRO"
      paymentLabel="activatePro"
    />
    {firstPublishModalOpen && publicUrl && <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-slate-950/70 p-4 backdrop-blur-sm" role="presentation"><div className="landing-confetti pointer-events-none absolute inset-0" aria-hidden="true">{Array.from({ length: 48 }, (_, index) => <span key={index} style={{ left: `${(index * 37) % 100}%`, animationDelay: `${(index % 12) * 0.12}s`, backgroundColor: ['#d8fa6d', '#ff846c', '#8b5cf6', '#38bdf8', '#facc15'][index % 5] }} />)}</div><section role="dialog" aria-modal="true" aria-labelledby="landing-first-publish-title" className="relative z-10 w-full max-w-lg rounded-3xl border border-white/20 bg-white p-7 text-center shadow-2xl dark:bg-slate-900"><div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300"><Sparkles size={30} /></div><p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-600">{t('landingFirstPublishEyebrow')}</p><h2 id="landing-first-publish-title" className="mt-2 text-2xl font-black text-slate-900 dark:text-white">{t('landingFirstPublishTitle')}</h2><p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{t('landingFirstPublishDescription')}</p><p className="mt-4 break-all rounded-xl bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">{publicUrl}</p><div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row"><Button type="button" variant="outline" onClick={() => setFirstPublishModalOpen(false)}>{t('close')}</Button><Button type="button" onClick={() => window.open(publicUrl, '_blank', 'noopener,noreferrer')}><ExternalLink size={16} />{t('landingViewMyWebsite')}</Button></div></section></div>}
  </div>;
}
