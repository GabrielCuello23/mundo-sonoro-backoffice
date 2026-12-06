import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { CheckCircle2, Coins, Copy, Gift, History, Loader2, Mail, RotateCw, Sparkles, Trophy, X } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getApiErrorMessage } from '@/lib/auth';
import { formatNumber } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth-store';
import { requestEmailVerification, verifyEmailVerification } from '../settings/profile-api';
import { getRewards, redeemRewards, spinRewards, type RewardsData } from './rewards-api';
import { useLanguage } from '@/providers/language-provider';

function formatDate(value: string | null, language: string) {
  if (!value) return null;
  return new Intl.DateTimeFormat(language === 'es' ? 'es-AR' : language, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

export function RewardsPage() {
  const { t, language } = useLanguage();
  const queryClient = useQueryClient();
  const { user, signIn } = useAuthStore();
  const { data, isLoading, isError } = useQuery({ queryKey: ['producer-rewards'], queryFn: getRewards });
  const [verificationOpen, setVerificationOpen] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [verificationSent, setVerificationSent] = useState(false);
  const spinMutation = useMutation({ mutationFn: spinRewards, onSuccess: (result) => { queryClient.setQueryData(['producer-rewards'], result); toast.success(t('rewardWon').replace('{points}', String(result.points))); }, onError: (error) => toast.error(getApiErrorMessage(error)) });
  const redeemMutation = useMutation({ mutationFn: redeemRewards, onSuccess: (result) => { queryClient.setQueryData(['producer-rewards'], result); toast.success(t('rewardRedeemed')); }, onError: (error) => toast.error(getApiErrorMessage(error)) });
  const requestVerificationMutation = useMutation({ mutationFn: requestEmailVerification, onSuccess: (result) => { setVerificationSent(true); toast.success(result.devCode ? `${t('developmentCode')}: ${result.devCode}` : result.message); }, onError: (error) => toast.error(getApiErrorMessage(error)) });
  const verifyMutation = useMutation({ mutationFn: verifyEmailVerification, onSuccess: () => { queryClient.setQueryData<RewardsData>(['producer-rewards'], (current) => current ? { ...current, emailVerified: true } : current); if (user) signIn({ ...user, emailVerified: true }); setVerificationOpen(false); setVerificationCode(''); setVerificationSent(false); toast.success(t('emailVerifiedSpin')); }, onError: (error) => toast.error(getApiErrorMessage(error)) });

  if (isLoading) return <div className="space-y-4"><div className="h-10 w-64 animate-pulse rounded bg-slate-200 dark:bg-slate-800" /><div className="h-48 animate-pulse rounded-xl bg-white dark:bg-slate-900" /></div>;
  if (isError || !data) return <Card><CardContent className="py-16 text-center text-sm text-red-600">{t('rewardsLoadError')}</CardContent></Card>;
  const rewards = data;
  const progress = Math.min(100, Math.round((data.pointsBalance / data.pointsToFreeMonth) * 100));
  const nextSpin = formatDate(data.nextSpinAt, language);

  async function copyReferralCode() {
    if (!rewards.referralCode) return;
    await navigator.clipboard.writeText(rewards.referralCode);
    toast.success(t('codeCopied',));
  }

  return <div className="space-y-6">
    <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-600">{t('growthProgram')}</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">{t('rewards')}</h1><p className="mt-1 text-sm text-slate-500">{t('rewardsDescription')}</p></div>
    <div className="grid gap-4 md:grid-cols-3">
      <Card><CardContent className="pt-5"><div className="flex items-start justify-between"><div><p className="text-sm text-slate-500">{t('pointsAvailable')}</p><p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">{formatNumber(data.pointsBalance)}</p></div><span className="rounded-xl bg-brand-50 p-3 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300"><Coins size={22} /></span></div><div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${progress}%` }} /></div><p className="mt-2 text-xs text-slate-500">{formatNumber(data.pointsBalance)} / {formatNumber(data.pointsToFreeMonth)} {t('forFreeMonth')}</p></CardContent></Card>
      <Card><CardContent className="pt-5"><div className="flex items-start justify-between"><div><p className="text-sm text-slate-500">{t('dailyWheel')}</p><p className="mt-2 text-sm font-bold text-slate-900 dark:text-white">{data.canSpin ? t('spinAvailable') : `${t('available')} ${nextSpin ? `${t('on')} ${nextSpin}` : t('soon')}`}</p></div><span className="rounded-xl bg-coral-50 p-3 text-coral-600"><RotateCw size={22} /></span></div><Button className="mt-4 w-full" disabled={!data.canSpin || spinMutation.isPending} onClick={() => { if (!data.emailVerified) { setVerificationOpen(true); return; } spinMutation.mutate(); }}><Sparkles size={16} /> {spinMutation.isPending ? t('spinning') : t('spinWheel')}</Button></CardContent></Card>
      <Card><CardContent className="pt-5"><div className="flex items-start justify-between"><div><p className="text-sm text-slate-500">{t('monthlyRedeem')}</p><p className="mt-2 text-sm font-bold text-slate-900 dark:text-white">{data.canRedeem ? t('readyToRedeem') : `${t('pointsMissing')} ${formatNumber(Math.max(0, data.pointsToFreeMonth - data.pointsBalance))}`}</p></div><span className="rounded-xl bg-mint-50 p-3 text-mint-700"><Gift size={22} /></span></div><Button variant="outline" className="mt-4 w-full" disabled={!data.canRedeem || redeemMutation.isPending} onClick={() => redeemMutation.mutate()}><Gift size={16} /> {redeemMutation.isPending ? t('redeeming') : t('redeemFreeMonth')}</Button></CardContent></Card>
    </div>
    <Card><CardHeader><CardTitle className="flex items-center gap-2"><Trophy className="text-amber-500" size={20} /> {t('referralCodeTitle')}</CardTitle></CardHeader><CardContent><p className="text-sm text-slate-500">{t('referralCodeHint')}</p><div className="mt-4 flex flex-col gap-3 sm:flex-row"><div className="flex-1 rounded-xl border border-dashed border-brand-300 bg-brand-50 px-4 py-3 font-mono text-lg font-bold tracking-[0.2em] text-brand-800 dark:border-brand-700 dark:bg-brand-500/10 dark:text-brand-200">{data.referralCode ?? t('generating')}</div><Button type="button" variant="outline" onClick={() => void copyReferralCode()} disabled={!data.referralCode}><Copy size={16} /> {t('copyCode')}</Button></div></CardContent></Card>
    <Card><CardHeader><CardTitle className="flex items-center gap-2"><History className="text-brand-600" size={20} /> {t('pointsHistory')}</CardTitle></CardHeader><CardContent>{data.transactions.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">{t('noPointActivity')}</p> : <div className="space-y-3">{data.transactions.map((transaction) => <div key={transaction.id} className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-3 dark:border-slate-700"><div><p className="text-sm font-semibold text-slate-900 dark:text-white">{transaction.description}</p><p className="mt-1 text-xs text-slate-500">{formatDate(transaction.createdAt, language)}</p></div><Badge className={transaction.pointsDelta >= 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-coral-100 text-coral-700'}>{transaction.pointsDelta > 0 ? '+' : ''}{formatNumber(transaction.pointsDelta)} {t('points')}</Badge></div>)}</div>}</CardContent></Card>
    {verificationOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true" aria-labelledby="email-verification-title"><Card className="w-full max-w-md shadow-2xl"><CardHeader><div className="flex items-start justify-between gap-4"><div><CardTitle id="email-verification-title" className="flex items-center gap-2"><Mail className="text-brand-600" size={20} /> {t('verifyEmailTitle')}</CardTitle><p className="mt-2 text-sm text-slate-500">{t('verifyEmailHint')}</p></div><Button type="button" variant="ghost" size="icon" onClick={() => { setVerificationOpen(false); setVerificationCode(''); setVerificationSent(false); }} aria-label={t('cancel')}><X size={18} /></Button></div></CardHeader><CardContent className="space-y-4"><Button type="button" className="w-full" onClick={() => requestVerificationMutation.mutate()} disabled={requestVerificationMutation.isPending}>{requestVerificationMutation.isPending ? <Loader2 className="animate-spin" size={16} /> : <Mail size={16} />} {verificationSent ? t('sendAnotherCode') : t('sendVerificationCode')}</Button>{verificationSent && <div className="space-y-3"><label className="block text-sm font-medium text-slate-700 dark:text-slate-200" htmlFor="rewards-verification-code">{t('receivedCode')}</label><div className="flex gap-2"><input id="rewards-verification-code" inputMode="numeric" maxLength={6} value={verificationCode} onChange={(event) => setVerificationCode(event.target.value.replace(/\D/g, ''))} placeholder="123456" className="h-10 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm tracking-[0.2em] text-slate-900 outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white" /><Button type="button" disabled={verifyMutation.isPending || verificationCode.length !== 6} onClick={() => verifyMutation.mutate(verificationCode)}>{verifyMutation.isPending ? <Loader2 className="animate-spin" size={16} /> : <CheckCircle2 size={16} />} {t('verify')}</Button></div></div>}<Button type="button" variant="ghost" className="w-full" onClick={() => { setVerificationOpen(false); setVerificationCode(''); setVerificationSent(false); }}>{t('cancel')}</Button></CardContent></Card></div>}
  </div>;
}
