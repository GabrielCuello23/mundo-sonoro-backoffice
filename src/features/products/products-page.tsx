import { useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BriefcaseBusiness, CheckCircle2, Loader2, Package, Plus, UploadCloud } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getApiErrorMessage } from '@/lib/auth';
import {
  attachDigitalProductFile, createDigitalProduct, createServiceOffering, getDigitalProducts,
  getServiceOfferings, updateDigitalProductStatus, uploadProductFile,
} from './products-api';

const kitTypes = ['SOUND_KIT', 'SAMPLE_PACK', 'PRESET_PACK', 'MIDI_PACK', 'VOCAL_PACK'];
const serviceCategories = ['CUSTOM_BEAT', 'MIXING', 'MASTERING', 'VOCAL_PRODUCTION', 'AUDIO_EDITING', 'RECORDING'];

export function ProductsPage() {
  const queryClient = useQueryClient();
  const [showKit, setShowKit] = useState(false);
  const [showService, setShowService] = useState(false);
  const [kit, setKit] = useState({ title: '', description: '', type: 'SOUND_KIT', price: '', licenseName: 'Licencia comercial estándar', tags: '', clearanceNote: '' });
  const [kitPreview, setKitPreview] = useState<File | null>(null);
  const [kitCover, setKitCover] = useState<File | null>(null);
  const [kitZip, setKitZip] = useState<File | null>(null);
  const [service, setService] = useState({ title: '', category: 'CUSTOM_BEAT', description: '', price: '', deliveryDays: '7', revisions: '1', includes: '' });
  const products = useQuery({ queryKey: ['digital-products'], queryFn: getDigitalProducts });
  const services = useQuery({ queryKey: ['service-offerings'], queryFn: getServiceOfferings });
  const invalidate = () => { void queryClient.invalidateQueries({ queryKey: ['digital-products'] }); void queryClient.invalidateQueries({ queryKey: ['service-offerings'] }); };
  const kitMutation = useMutation({
    mutationFn: async () => {
      if (!kitPreview || !kitZip) throw new Error('El preview y el ZIP son obligatorios.');
      const preview = await uploadProductFile(kitPreview, 'AUDIO');
      const cover = kitCover ? await uploadProductFile(kitCover, 'IMAGE') : undefined;
      const created = await createDigitalProduct({ title: kit.title, description: kit.description || undefined, type: kit.type, tags: kit.tags.split(',').map((tag) => tag.trim()).filter(Boolean), priceCents: Math.round(Number(kit.price) * 100), licenseName: kit.licenseName, clearanceNote: kit.clearanceNote || undefined, previewAudioAssetId: preview.id, coverAssetId: cover?.id, status: 'DRAFT' });
      const zip = await uploadProductFile(kitZip, 'DOCUMENT');
      await attachDigitalProductFile(created.id, zip.id, kitZip.name);
      await updateDigitalProductStatus(created.id, 'PUBLISHED');
    },
    onSuccess: () => { toast.success('Sound kit publicado.'); setShowKit(false); setKit({ title: '', description: '', type: 'SOUND_KIT', price: '', licenseName: 'Licencia comercial estándar', tags: '', clearanceNote: '' }); setKitPreview(null); setKitCover(null); setKitZip(null); invalidate(); },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });
  const serviceMutation = useMutation({
    mutationFn: () => createServiceOffering({ title: service.title, category: service.category, description: service.description, priceCents: Math.round(Number(service.price) * 100), deliveryDays: Number(service.deliveryDays), revisionsIncluded: Number(service.revisions), includes: service.includes.split('\n').map((line) => line.trim()).filter(Boolean), status: 'PUBLISHED' }),
    onSuccess: () => { toast.success('Servicio publicado.'); setShowService(false); setService({ title: '', category: 'CUSTOM_BEAT', description: '', price: '', deliveryDays: '7', revisions: '1', includes: '' }); invalidate(); },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });
  const publishMutation = useMutation({ mutationFn: (id: string) => updateDigitalProductStatus(id, 'PUBLISHED'), onSuccess: invalidate, onError: (error) => toast.error(getApiErrorMessage(error)) });

  return <div className="space-y-6">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Kits y servicios</h1><p className="mt-1 text-sm text-slate-500">Vendé productos digitales y recibí pedidos personalizados desde tu tienda.</p></div><div className="flex gap-2"><Button onClick={() => setShowKit(true)}><Package size={16} /> Nuevo sound kit</Button><Button variant="outline" onClick={() => setShowService(true)}><BriefcaseBusiness size={16} /> Nuevo servicio</Button></div></div>
    {showKit && <Card><CardHeader><CardTitle>Crear sound kit</CardTitle></CardHeader><CardContent><div className="grid gap-4 md:grid-cols-2"><Field label="Nombre"><Input value={kit.title} onChange={(event) => setKit({ ...kit, title: event.target.value })} placeholder="Neón nocturno · Drum kit" /></Field><Field label="Tipo"><select className="h-10 rounded-md border border-slate-300 bg-transparent px-3 text-sm dark:border-white/10" value={kit.type} onChange={(event) => setKit({ ...kit, type: event.target.value })}>{kitTypes.map((type) => <option key={type}>{type}</option>)}</select></Field><Field label="Precio ARS"><Input type="number" min="0" value={kit.price} onChange={(event) => setKit({ ...kit, price: event.target.value })} /></Field><Field label="Licencia"><Input value={kit.licenseName} onChange={(event) => setKit({ ...kit, licenseName: event.target.value })} /></Field><Field label="Tags (separados por coma)"><Input value={kit.tags} onChange={(event) => setKit({ ...kit, tags: event.target.value })} placeholder="trap, drums, dark" /></Field><Field label="Nota de clearance"><Input value={kit.clearanceNote} onChange={(event) => setKit({ ...kit, clearanceNote: event.target.value })} placeholder="Samples propios / royalty-free" /></Field><Field label="Descripción" wide><textarea className="min-h-24 w-full rounded-md border border-slate-300 bg-transparent p-3 text-sm dark:border-white/10" value={kit.description} onChange={(event) => setKit({ ...kit, description: event.target.value })} /></Field><Field label="Preview de audio"><Input type="file" accept="audio/*" onChange={(event) => setKitPreview(event.target.files?.[0] ?? null)} /></Field><Field label="Portada"><Input type="file" accept="image/*" onChange={(event) => setKitCover(event.target.files?.[0] ?? null)} /></Field><Field label="ZIP/RAR descargable" wide><Input type="file" accept=".zip,.rar,.7z" onChange={(event) => setKitZip(event.target.files?.[0] ?? null)} /></Field></div><div className="mt-5 flex justify-end gap-2"><Button variant="outline" onClick={() => setShowKit(false)}>Cancelar</Button><Button disabled={kitMutation.isPending || !kit.title || !kit.price || !kitPreview || !kitZip} onClick={() => kitMutation.mutate()}>{kitMutation.isPending ? <Loader2 className="animate-spin" size={16} /> : <UploadCloud size={16} />} Publicar kit</Button></div></CardContent></Card>}
    {showService && <Card><CardHeader><CardTitle>Crear servicio</CardTitle></CardHeader><CardContent><div className="grid gap-4 md:grid-cols-2"><Field label="Nombre" wide><Input value={service.title} onChange={(event) => setService({ ...service, title: event.target.value })} placeholder="Beat personalizado para tu próximo lanzamiento" /></Field><Field label="Categoría"><select className="h-10 rounded-md border border-slate-300 bg-transparent px-3 text-sm dark:border-white/10" value={service.category} onChange={(event) => setService({ ...service, category: event.target.value })}>{serviceCategories.map((category) => <option key={category}>{category}</option>)}</select></Field><Field label="Precio inicial ARS"><Input type="number" min="0" value={service.price} onChange={(event) => setService({ ...service, price: event.target.value })} /></Field><Field label="Días de entrega"><Input type="number" min="1" value={service.deliveryDays} onChange={(event) => setService({ ...service, deliveryDays: event.target.value })} /></Field><Field label="Revisiones incluidas"><Input type="number" min="0" value={service.revisions} onChange={(event) => setService({ ...service, revisions: event.target.value })} /></Field><Field label="Descripción" wide><textarea className="min-h-28 w-full rounded-md border border-slate-300 bg-transparent p-3 text-sm dark:border-white/10" value={service.description} onChange={(event) => setService({ ...service, description: event.target.value })} /></Field><Field label="Incluye (una línea por punto)" wide><textarea className="min-h-24 w-full rounded-md border border-slate-300 bg-transparent p-3 text-sm dark:border-white/10" value={service.includes} onChange={(event) => setService({ ...service, includes: event.target.value })} /></Field></div><div className="mt-5 flex justify-end gap-2"><Button variant="outline" onClick={() => setShowService(false)}>Cancelar</Button><Button disabled={serviceMutation.isPending || !service.title || !service.description || !service.price} onClick={() => serviceMutation.mutate()}>{serviceMutation.isPending ? <Loader2 className="animate-spin" size={16} /> : <Plus size={16} />} Publicar servicio</Button></div></CardContent></Card>}
    <div className="grid gap-6 lg:grid-cols-2"><Card><CardHeader><CardTitle className="flex items-center gap-2"><Package size={18} /> Mis sound kits</CardTitle></CardHeader><CardContent className="space-y-3">{products.isLoading ? <Loader2 className="mx-auto animate-spin" /> : products.data?.length ? products.data.map((product) => <div key={product.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-white/10"><div><p className="font-semibold text-slate-900 dark:text-white">{product.title}</p><p className="text-xs text-slate-500">{product.type} · ${(product.priceCents / 100).toLocaleString('es-AR')} · {product.status}</p></div>{product.status !== 'PUBLISHED' && <Button size="sm" onClick={() => publishMutation.mutate(product.id)} disabled={publishMutation.isPending}><CheckCircle2 size={15} /> Publicar</Button>}</div>) : <p className="text-sm text-slate-500">Todavía no publicaste sound kits.</p>}</CardContent></Card><Card><CardHeader><CardTitle className="flex items-center gap-2"><BriefcaseBusiness size={18} /> Mis servicios</CardTitle></CardHeader><CardContent className="space-y-3">{services.isLoading ? <Loader2 className="mx-auto animate-spin" /> : services.data?.length ? services.data.map((item) => <div key={item.id} className="rounded-xl border border-slate-200 p-3 dark:border-white/10"><div className="flex items-center justify-between gap-3"><div><p className="font-semibold text-slate-900 dark:text-white">{item.title}</p><p className="text-xs text-slate-500">{item.category} · ${(item.priceCents / 100).toLocaleString('es-AR')} · {item.status}</p></div><span className="text-xs text-slate-500">{item.deliveryDays} días</span></div></div>) : <p className="text-sm text-slate-500">Todavía no publicaste servicios.</p>}</CardContent></Card></div>
  </div>;
}

function Field({ label, children, wide = false }: { label: string; children: ReactNode; wide?: boolean }) {
  return <label className={`space-y-1 text-sm font-medium text-slate-700 dark:text-slate-200 ${wide ? 'md:col-span-2' : ''}`}><span>{label}</span>{children}</label>;
}
