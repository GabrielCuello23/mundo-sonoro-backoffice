import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Clock3, ClipboardList, Download, FileText, Loader2, PackageOpen, RefreshCw, ShoppingCart, X, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { capitalizeFirstLetter, formatCurrency } from '@/lib/utils';
import { acceptPurchaseContract, completeServiceOrder, downloadPurchaseContracts, getDigitalPurchaseDownloads, getDigitalPurchases, getPurchaseContracts, getPurchaseDownloads, getPurchases, getServiceOrders, requestServiceRevision, type BuyerServiceOrder, type Purchase } from './purchases-api';
import { useState } from 'react';
import { useLanguage } from '@/providers/language-provider';
import { PaginationControls } from '@/components/shared/pagination-controls';

function formatDate(value: string, language: string) {
  return new Intl.DateTimeFormat(language === 'es' ? 'es-AR' : language, { dateStyle: 'medium' }).format(new Date(value));
}

function statusLabel(status: Purchase['status'], t: (key: string) => string) {
  if (status === 'PAID') return t('paid');
  if (status === 'PENDING') return t('pending');
  if (status === 'REFUNDED') return t('refunded');
  if (status === 'CANCELLED') return t('cancelled');
  return t('rejected');
}

function statusIcon(status: Purchase['status']) {
  if (status === 'PAID') return <CheckCircle2 size={14} />;
  if (status === 'PENDING') return <Clock3 size={14} />;
  return <XCircle size={14} />;
}

function statusClass(status: Purchase['status']) {
  if (status === 'PAID') return 'bg-emerald-100 text-emerald-700';
  if (status === 'PENDING') return 'bg-amber-100 text-amber-700';
  return 'bg-red-100 text-red-700';
}

export function PurchasesPage() {
  const { t, language } = useLanguage();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['purchases', page, pageSize],
    queryFn: () => getPurchases(page, pageSize),
  });
  const serviceOrders = useQuery({ queryKey: ['buyer-service-orders'], queryFn: getServiceOrders });
  const digitalPurchases = useQuery({ queryKey: ['digital-purchases'], queryFn: getDigitalPurchases });
  const revisionMutation = useMutation({ mutationFn: ({ id, note }: { id: string; note: string }) => requestServiceRevision(id, note), onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ['buyer-service-orders'] }); }, onError: () => undefined });
  const completeMutation = useMutation({ mutationFn: completeServiceOrder, onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ['buyer-service-orders'] }); }, onError: () => undefined });

  if (isLoading) {
    return <div className="space-y-6"><div className="h-10 w-56 animate-pulse rounded bg-slate-200 dark:bg-slate-800" /><div className="h-64 animate-pulse rounded-xl bg-white dark:bg-slate-900" /></div>;
  }

  if (isError || !data) {
    return <Card><CardContent className="flex flex-col items-center gap-4 py-16 text-center"><XCircle className="text-red-500" size={30} /><div><p className="font-semibold text-slate-900 dark:text-white">{t('purchaseLoadError')}</p><p className="mt-1 text-sm text-slate-500">{t('checkConnection')}</p></div><Button type="button" variant="outline" onClick={() => void refetch()}><RefreshCw size={16} />{t('retry')}</Button></CardContent></Card>;
  }

  return <div className="space-y-6">
    <div><h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{t('purchasesTitle')}</h1><p className="mt-1 text-sm text-slate-500">{t('purchasesDescription')}</p></div>
    <Card>
      <CardHeader><div><CardTitle>{t('purchaseHistory')}</CardTitle><p className="mt-1 text-xs text-slate-500">{data.pagination.total} {data.pagination.total === 1 ? t('registeredPurchase') : t('registeredPurchases')}</p></div><ShoppingCart className="text-brand-600" size={21} /></CardHeader>
      <CardContent>
        {data.items.length === 0 ? <div className="flex min-h-56 flex-col items-center justify-center text-center"><div className="mb-4 rounded-2xl bg-brand-50 p-4 text-brand-600 dark:bg-brand-500/10"><PackageOpen size={30} /></div><h2 className="font-semibold text-slate-900 dark:text-white">{t('noPurchases')}</h2><p className="mt-2 max-w-md text-sm text-slate-500">{t('noPurchasesHint')}</p></div> : <div className="space-y-3">{data.items.map((purchase) => <div key={purchase.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"><div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><p className="font-semibold text-slate-900 dark:text-white">{purchase.items.map((item) => item.title).join(', ')}</p><p className="mt-1 text-xs text-slate-500">{formatDate(purchase.createdAt, language)} · {t('order')} {purchase.id.slice(0, 8).toUpperCase()}</p></div><div className="flex items-center gap-3"><Badge className={statusClass(purchase.status)}>{statusIcon(purchase.status)}{statusLabel(purchase.status, t)}</Badge><span className="font-semibold text-slate-900 dark:text-white">{formatCurrency(purchase.totalCents / 100)}</span></div></div><div className="mt-3 flex flex-wrap items-center gap-2">{purchase.items.map((item) => <Badge key={item.id} className="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">{item.licenseName} · {capitalizeFirstLetter(item.producer.displayName)}</Badge>)}{purchase.status === 'PAID' && <><DownloadButton orderId={purchase.id} /><ContractButton orderId={purchase.id} /></>}</div></div>)}</div>}
        <PaginationControls page={data.pagination.page} pageSize={data.pagination.pageSize} total={data.pagination.total} totalPages={data.pagination.totalPages} language={language} t={t} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />
      </CardContent>
    </Card>
    <Card><CardHeader><CardTitle className="flex items-center gap-2"><ClipboardList size={20} /> {t('myServices')}</CardTitle></CardHeader><CardContent className="space-y-4">{serviceOrders.isLoading ? <Loader2 className="mx-auto animate-spin" /> : serviceOrders.data?.length ? serviceOrders.data.map((order) => <ServiceOrderCard key={order.id} order={order} onRevision={(note) => revisionMutation.mutate({ id: order.id, note })} onComplete={() => completeMutation.mutate(order.id)} />) : <p className="text-sm text-slate-500">{t('noServiceOrdersYet')}</p>}</CardContent></Card>
    <Card><CardHeader><CardTitle className="flex items-center gap-2"><PackageOpen size={20} /> {t('mySoundKits')}</CardTitle></CardHeader><CardContent className="space-y-3">{digitalPurchases.isLoading ? <Loader2 className="mx-auto animate-spin" /> : digitalPurchases.data?.length ? digitalPurchases.data.map((purchase) => <DigitalPurchaseCard key={purchase.id} purchase={purchase} />) : <p className="text-sm text-slate-500">{t('noSoundKitsYet')}</p>}</CardContent></Card>
  </div>;
}

function DigitalPurchaseCard({ purchase }: { purchase: import('./purchases-api').DigitalPurchase }) {
  const { t, language } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  async function download() { setLoading(true); setError(false); try { const files = await getDigitalPurchaseDownloads(purchase.id); files.filter((file) => file.downloadUrl).forEach((file) => window.open(file.downloadUrl!, '_blank', 'noopener,noreferrer')); } catch { setError(true); } finally { setLoading(false); } }
  return <div className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-700"><div><p className="font-semibold text-slate-900 dark:text-white">{purchase.product.title}</p><p className="mt-1 text-xs text-slate-500">{purchase.product.licenseName} · {purchase.status} · {new Date(purchase.createdAt).toLocaleDateString(language === 'es' ? 'es-AR' : language)}</p></div>{purchase.status === 'PAID' && <Button size="sm" variant="outline" onClick={() => void download()} disabled={loading}><Download size={14} />{error ? t('retry') : loading ? t('preparing') : t('downloadKit')}</Button>}</div>;
}

function ServiceOrderCard({ order, onRevision, onComplete }: { order: BuyerServiceOrder; onRevision: (note: string) => void; onComplete: () => void }) {
  const { t } = useLanguage();
  const [note, setNote] = useState('');
  return <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"><div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><p className="font-semibold text-slate-900 dark:text-white">{order.offering.title}</p><p className="mt-1 text-xs text-slate-500">{order.status} · {t('paymentStatusLabel')} {order.paymentStatus} · {t('revisionsLabel')} {order.revisionCount}/{order.revisionsIncluded}</p><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600 dark:text-slate-300">{order.brief}</p></div>{order.agreedPriceCents !== null && <span className="font-semibold text-slate-900 dark:text-white">{formatCurrency(order.agreedPriceCents / 100)}</span>}</div>{order.deliveries.length > 0 && <div className="mt-4 space-y-2">{order.deliveries.map((delivery) => <div key={delivery.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300"><span>{delivery.message ?? t('deliveredFile')} · {delivery.asset?.originalName ?? t('noFile')}</span>{delivery.asset?.downloadUrl && <a href={delivery.asset.downloadUrl} target="_blank" rel="noreferrer" className="font-semibold underline">{t('download')}</a>}</div>)}</div>}{order.status === 'DELIVERED' && <div className="mt-4 flex flex-col gap-2 sm:flex-row"><input value={note} onChange={(event) => setNote(event.target.value)} placeholder={t('revisionCommentPlaceholder')} className="min-w-0 flex-1 rounded-md border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-white/10" /><Button size="sm" variant="outline" disabled={!note.trim()} onClick={() => { onRevision(note.trim()); setNote(''); }}>{t('requestRevision')}</Button><Button size="sm" onClick={onComplete}>{t('acceptDelivery')}</Button></div>}</div>;
}

function DownloadButton({ orderId }: { orderId: string }) {
  const { t } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  async function download() {
    setLoading(true);
    setError(false);
    try {
      const files = await getPurchaseDownloads(orderId);
      files.filter((file) => file.url).forEach((file) => window.open(file.url!, '_blank', 'noopener,noreferrer'));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }
  return <Button type="button" size="sm" variant="outline" onClick={() => void download()} disabled={loading}><Download size={14} />{error ? t('retry') : loading ? t('preparing') : t('downloadFiles')}</Button>;
}

function ContractButton({ orderId }: { orderId: string }) {
  const { t } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [contracts, setContracts] = useState<Array<{
    orderItemId: string;
    title: string;
    licenseName: string;
    contract: { id: string; status: string; content: string; contentHash: string; acceptedAt: string | null } | null;
  }> | null>(null);

  async function openContracts() {
    setLoading(true);
    setError(null);
    try {
      setContracts(await getPurchaseContracts(orderId));
    } catch {
      setError(t('loadContractsError'));
    } finally {
      setLoading(false);
    }
  }

  async function accept(contractId: string) {
    setLoading(true);
    setError(null);
    try {
      const result = await acceptPurchaseContract(orderId, contractId);
      setContracts((current) => current?.map((item) => item.contract?.id === contractId ? { ...item, contract: item.contract ? { ...item.contract, acceptedAt: result.acceptedAt } : item.contract } : item) ?? null);
    } catch {
      setError(t('acceptContractError'));
    } finally {
      setLoading(false);
    }
  }

  async function downloadPdf() {
    setLoading(true);
    setError(null);
    try {
      const blob = await downloadPurchaseContracts(orderId);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `contratos-${orderId.slice(0, 8)}.pdf`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch {
      setError(t('downloadPdfError'));
    } finally {
      setLoading(false);
    }
  }

  return <>
    <Button type="button" size="sm" variant="outline" onClick={() => void openContracts()} disabled={loading}><FileText size={14} />{error ? t('retry') : loading ? t('preparing') : t('purchaseContracts')}</Button>
    {contracts && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label={t('purchaseContracts')}>
      <div className="max-h-[88vh] w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-slate-950">
        <div className="flex items-center justify-between border-b border-slate-200 p-5 dark:border-slate-800"><div><h2 className="font-semibold text-slate-900 dark:text-white">{t('licenseContracts')}</h2><p className="mt-1 text-xs text-slate-500">{t('reviewContractRights')}</p></div><button type="button" onClick={() => setContracts(null)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label={t('close')}><X size={18} /></button></div>
        <div className="max-h-[62vh] space-y-4 overflow-y-auto p-5">{contracts.map((item) => item.contract && <div key={item.contract.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"><div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><p className="font-semibold text-slate-900 dark:text-white">{item.title}</p><p className="text-xs text-slate-500">{item.licenseName}</p></div>{item.contract.acceptedAt ? <Badge className="bg-emerald-100 text-emerald-700">{t('contractAccepted')}</Badge> : <Button type="button" size="sm" onClick={() => void accept(item.contract!.id)} disabled={loading}><CheckCircle2 size={14} />{t('acceptContract')}</Button>}</div><pre className="mt-4 max-h-64 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-600 dark:bg-slate-900 dark:text-slate-300">{item.contract.content}</pre></div>)}</div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 p-5 dark:border-slate-800">{error ? <p className="text-xs text-red-600">{error}</p> : <span className="text-xs text-slate-500">{t('contractPdfHash')}</span>}<Button type="button" variant="outline" onClick={() => void downloadPdf()} disabled={loading}><Download size={14} />{t('downloadPdf')}</Button></div>
      </div>
    </div>}
  </>;
}
