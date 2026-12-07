import { useMemo, useState, type ReactNode } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  BriefcaseBusiness,
  Copy,
  FileText,
  GripVertical,
  Image as ImageIcon,
  LayoutTemplate,
  Megaphone,
  Minus,
  MoveVertical,
  Quote,
  Save,
  Sparkles,
  Trash2,
  Type,
  Video,
  Mail,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useLanguage } from '@/providers/language-provider';
import type { LandingBlock, LandingBlockType, LandingDocument } from './landing-api';

type BlockValue = string | number | boolean | null;

const blockIcons: Record<LandingBlockType, typeof LayoutTemplate> = {
  hero: Sparkles,
  richText: Type,
  image: ImageIcon,
  catalog: LayoutTemplate,
  stats: BarChart3,
  cta: Megaphone,
  spacer: MoveVertical,
  video: Video,
  services: BriefcaseBusiness,
  contact: Mail,
  licenseInfo: FileText,
};

const newId = () => `block-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export function createLandingDocument(title = ''): LandingDocument {
  return {
    version: 1,
    blocks: [
      {
        id: newId(),
        type: 'hero',
        settings: {
          eyebrow: 'Mundo Sonoro',
          title: title || '',
          description: '',
          buttonLabel: '',
          buttonUrl: '#store-catalog',
          imageUrl: '',
          align: 'left',
        },
      },
      {
        id: newId(),
        type: 'catalog',
        settings: { eyebrow: '', title: '', description: '', showLink: true, layout: 'list' },
      },
      {
        id: newId(),
        type: 'cta',
        settings: { eyebrow: '', title: '', description: '', buttonLabel: '', buttonUrl: '' },
      },
    ],
  };
}

export function normalizeLandingDocument(
  document: LandingDocument | null | undefined,
  title = '',
): LandingDocument {
  if (!document || !Array.isArray(document.blocks) || document.blocks.length === 0) {
    return createLandingDocument(title);
  }
  return {
    version: 1,
    blocks: document.blocks.map((block) => ({
      ...block,
      id: block.id || newId(),
      settings: block.settings ?? {},
    })),
  };
}

function value(block: LandingBlock, key: string): string {
  const item = block.settings[key];
  return item === null || item === undefined ? '' : String(item);
}

function setValue(block: LandingBlock, key: string, next: BlockValue): LandingBlock {
  return { ...block, settings: { ...block.settings, [key]: next } };
}

function BlockPreview({ block, accent }: { block: LandingBlock; accent: string }) {
  const title = value(block, 'title');
  const description = value(block, 'description');
  const imageUrl = value(block, 'imageUrl');
  if (block.type === 'spacer') return <div className="h-7 border-y border-dashed border-slate-300 dark:border-slate-700" />;
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-950 text-white dark:border-slate-700">
      {imageUrl && (block.type === 'hero' || block.type === 'image' || block.type === 'cta') && (
        <div className="h-14 bg-cover bg-center opacity-70" style={{ backgroundImage: `url(${imageUrl})` }} />
      )}
      <div className={`p-4 ${value(block, 'align') === 'center' ? 'text-center' : ''}`}>
        {value(block, 'eyebrow') && <p className="text-[9px] font-bold uppercase tracking-[0.2em]" style={{ color: accent }}>{value(block, 'eyebrow')}</p>}
        <div className="mt-2 flex items-center gap-2 text-sm font-black tracking-tight">
          {block.type === 'stats' ? <BarChart3 size={15} style={{ color: accent }} /> : block.type === 'richText' ? <Quote size={15} style={{ color: accent }} /> : null}
          <span>{title || block.type}</span>
        </div>
        {description && <p className="mt-1 line-clamp-2 text-xs text-white/55">{description}</p>}
        {block.type === 'catalog' && <div className="mt-3 grid grid-cols-3 gap-2">{[1, 2, 3].map((item) => <span key={item} className="h-8 rounded bg-white/10" />)}</div>}
        {block.type === 'stats' && <div className="mt-3 grid grid-cols-3 gap-2">{[1, 2, 3].map((item) => <span key={item} className="h-7 rounded bg-white/10" />)}</div>}
      </div>
    </div>
  );
}

function SettingsField({ label, children }: { label: string; children: ReactNode }) {
  return <div className="space-y-1.5"><Label>{label}</Label>{children}</div>;
}

function BlockSettings({ block, onChange }: { block: LandingBlock; onChange: (block: LandingBlock) => void }) {
  const { t } = useLanguage();
  const update = (key: string, next: BlockValue) => onChange(setValue(block, key, next));
  if (block.type === 'catalog') return <div className="space-y-4"><SettingsField label={t('landingEyebrow')}><Input value={value(block, 'eyebrow')} onChange={(event) => update('eyebrow', event.target.value)} /></SettingsField><SettingsField label={t('landingSectionTitle')}><Input value={value(block, 'title')} onChange={(event) => update('title', event.target.value)} /></SettingsField><SettingsField label={t('landingSectionDescription')}><textarea value={value(block, 'description')} onChange={(event) => update('description', event.target.value)} rows={3} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white" /></SettingsField><SettingsField label={t('landingCatalogLayout')}><select value={value(block, 'layout') || 'list'} onChange={(event) => update('layout', event.target.value)} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"><option value="grid">{t('landingCatalogGrid')}</option><option value="list">{t('landingCatalogList')}</option></select></SettingsField></div>;
  if (block.type === 'spacer') {
    return <SettingsField label={t('landingSpacerHeight')}><select value={value(block, 'height') || 'medium'} onChange={(event) => update('height', event.target.value)} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"><option value="small">{t('landingSpacerSmall')}</option><option value="medium">{t('landingSpacerMedium')}</option><option value="large">{t('landingSpacerLarge')}</option></select></SettingsField>;
  }
  if (block.type === 'image') {
    return <div className="space-y-4"><SettingsField label={t('landingImageUrl')}><Input value={value(block, 'imageUrl')} onChange={(event) => update('imageUrl', event.target.value)} placeholder={t('landingImageUrlPlaceholder')} /></SettingsField><SettingsField label={t('landingImageAlt')}><Input value={value(block, 'alt')} onChange={(event) => update('alt', event.target.value)} placeholder={t('landingImageAltPlaceholder')} /></SettingsField><SettingsField label={t('landingImageCaption')}><Input value={value(block, 'caption')} onChange={(event) => update('caption', event.target.value)} /></SettingsField></div>;
  }
  if (block.type === 'stats') {
    return <div className="space-y-4"><SettingsField label={t('landingSectionTitle')}><Input value={value(block, 'title')} onChange={(event) => update('title', event.target.value)} /></SettingsField><SettingsField label={t('landingSectionDescription')}><Input value={value(block, 'description')} onChange={(event) => update('description', event.target.value)} /></SettingsField><div className="grid gap-3 sm:grid-cols-3">{[1, 2, 3].map((index) => <div key={index} className="space-y-2 rounded-lg border border-slate-200 p-3 dark:border-slate-700"><Input aria-label={`${t('landingStatValue')} ${index}`} value={value(block, `stat${index}Value`)} onChange={(event) => update(`stat${index}Value`, event.target.value)} placeholder={t('landingStatValue')} /><Input aria-label={`${t('landingStatLabel')} ${index}`} value={value(block, `stat${index}Label`)} onChange={(event) => update(`stat${index}Label`, event.target.value)} placeholder={t('landingStatLabel')} /></div>)}</div></div>;
  }
  if (block.type === 'video') return <div className="space-y-4"><SettingsField label={t('landingSectionTitle')}><Input value={value(block, 'title')} onChange={(event) => update('title', event.target.value)} /></SettingsField><SettingsField label={t('landingSectionDescription')}><textarea value={value(block, 'description')} onChange={(event) => update('description', event.target.value)} rows={3} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white" /></SettingsField><SettingsField label={t('landingVideoUrl')}><Input type="url" value={value(block, 'videoUrl')} onChange={(event) => update('videoUrl', event.target.value)} placeholder={t('landingVideoUrlPlaceholder')} /></SettingsField></div>;
  if (block.type === 'services' || block.type === 'contact' || block.type === 'licenseInfo') return <div className="space-y-4"><SettingsField label={t('landingSectionTitle')}><Input value={value(block, 'title')} onChange={(event) => update('title', event.target.value)} /></SettingsField><SettingsField label={t('landingSectionDescription')}><textarea value={value(block, 'description')} onChange={(event) => update('description', event.target.value)} rows={3} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white" /></SettingsField></div>;
  const hasImage = block.type === 'hero' || block.type === 'cta';
  return <div className="space-y-4"><div className="grid gap-4 sm:grid-cols-2"><SettingsField label={t('landingEyebrow')}><Input value={value(block, 'eyebrow')} onChange={(event) => update('eyebrow', event.target.value)} /></SettingsField><SettingsField label={t('landingAlignment')}><select value={value(block, 'align') || 'left'} onChange={(event) => update('align', event.target.value)} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"><option value="left">{t('landingAlignLeft')}</option><option value="center">{t('landingAlignCenter')}</option></select></SettingsField></div><SettingsField label={t('landingSectionTitle')}><Input value={value(block, 'title')} onChange={(event) => update('title', event.target.value)} /></SettingsField><SettingsField label={t('landingSectionDescription')}><textarea value={value(block, 'description')} onChange={(event) => update('description', event.target.value)} rows={3} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white" /></SettingsField>{hasImage && <SettingsField label={t('landingBackgroundImage')}><Input value={value(block, 'imageUrl')} onChange={(event) => update('imageUrl', event.target.value)} placeholder={t('landingImageUrlPlaceholder')} /></SettingsField>}{(block.type === 'hero' || block.type === 'cta') && <div className="grid gap-4 sm:grid-cols-2"><SettingsField label={t('landingButtonLabel')}><Input value={value(block, 'buttonLabel')} onChange={(event) => update('buttonLabel', event.target.value)} /></SettingsField><SettingsField label={t('landingButtonUrl')}><Input value={value(block, 'buttonUrl')} onChange={(event) => update('buttonUrl', event.target.value)} placeholder="#store-catalog" /></SettingsField></div>}</div>;
}

export function LandingBuilder({ value: initialValue, title, primaryColor, onChange, onSave, saving, hasChanges }: { value: LandingDocument | null | undefined; title?: string; primaryColor: string; onChange: (value: LandingDocument) => void; onSave: () => void; saving: boolean; hasChanges: boolean }) {
  const { t } = useLanguage();
  const [document, setDocument] = useState(() => normalizeLandingDocument(initialValue, title));
  const [selectedId, setSelectedId] = useState(document.blocks[0]?.id ?? null);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const selected = useMemo(() => document.blocks.find((block) => block.id === selectedId) ?? document.blocks[0], [document.blocks, selectedId]);
  const commit = (next: LandingDocument) => { setDocument(next); onChange(next); };
  const move = (index: number, direction: -1 | 1) => { const target = index + direction; if (target < 0 || target >= document.blocks.length) return; const blocks = [...document.blocks]; [blocks[index], blocks[target]] = [blocks[target], blocks[index]]; commit({ ...document, blocks }); };
  const addBlock = (type: LandingBlockType) => {
    const settings: LandingBlock['settings'] = type === 'spacer'
      ? { height: 'medium' }
      : type === 'stats'
        ? { title: '', description: '', stat1Value: '', stat1Label: '', stat2Value: '', stat2Label: '', stat3Value: '', stat3Label: '' }
        : type === 'video'
          ? { title: '', description: '', videoUrl: '' }
          : type === 'services' || type === 'contact' || type === 'licenseInfo'
            ? { title: '', description: '' }
            : { title: '', description: '', eyebrow: '', buttonLabel: '', buttonUrl: '', imageUrl: '', align: 'left', ...(type === 'catalog' ? { layout: 'list' } : {}) };
    const block: LandingBlock = { id: newId(), type, settings };
    const blocks = [...document.blocks, block];
    commit({ ...document, blocks });
    setSelectedId(block.id);
  };
  const remove = (id: string) => { const blocks = document.blocks.filter((block) => block.id !== id); commit({ ...document, blocks }); setSelectedId(blocks[0]?.id ?? null); };
  const duplicate = (block: LandingBlock) => { const copy = { ...block, id: newId(), settings: { ...block.settings } }; const index = document.blocks.findIndex((item) => item.id === block.id); const blocks = [...document.blocks]; blocks.splice(index + 1, 0, copy); commit({ ...document, blocks }); setSelectedId(copy.id); };
  const drop = (targetId: string) => { if (!draggedId || draggedId === targetId) return; const from = document.blocks.findIndex((block) => block.id === draggedId); const to = document.blocks.findIndex((block) => block.id === targetId); const blocks = [...document.blocks]; const [moved] = blocks.splice(from, 1); blocks.splice(to, 0, moved); commit({ ...document, blocks }); setDraggedId(null); };

  return <div className="space-y-5"><div className="flex flex-col gap-3 rounded-xl border border-brand-200 bg-brand-50/60 p-4 dark:border-brand-500/20 dark:bg-brand-500/5 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-bold text-slate-900 dark:text-white">{t('landingBuilderTitle')}</p><p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-300">{t('landingBuilderHint')}</p></div><Button type="button" onClick={onSave} disabled={saving || !hasChanges}><Save size={16} /> {saving ? t('saving') : t('saveLanding')}</Button></div><div className="grid gap-5 xl:grid-cols-[17rem_minmax(0,1fr)_19rem]"><aside className="space-y-3"><div className="flex items-center justify-between"><h3 className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">{t('landingStructure')}</h3><span className="text-xs text-slate-400">{document.blocks.length}</span></div><div className="space-y-2">{document.blocks.map((block, index) => { const Icon = blockIcons[block.type]; return <div key={block.id} draggable onDragStart={() => setDraggedId(block.id)} onDragOver={(event) => event.preventDefault()} onDrop={() => drop(block.id)} onClick={() => setSelectedId(block.id)} className={`group flex cursor-pointer items-center gap-2 rounded-lg border px-2 py-2 transition ${selected?.id === block.id ? 'border-brand-400 bg-brand-50 dark:border-brand-500 dark:bg-brand-500/10' : 'border-slate-200 bg-white hover:border-brand-200 dark:border-slate-700 dark:bg-slate-900'}`}><GripVertical size={14} className="shrink-0 text-slate-400" /><Icon size={15} className="shrink-0 text-brand-600" /><span className="min-w-0 flex-1 truncate text-xs font-semibold text-slate-700 dark:text-slate-200">{t(`landingBlock${block.type}`)}</span><div className="hidden items-center gap-0.5 group-hover:flex"><button type="button" aria-label={t('moveUp')} onClick={(event) => { event.stopPropagation(); move(index, -1); }} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800"><ArrowUp size={12} /></button><button type="button" aria-label={t('moveDown')} onClick={(event) => { event.stopPropagation(); move(index, 1); }} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800"><ArrowDown size={12} /></button></div></div>; })}</div><div className="rounded-xl border border-dashed border-slate-300 p-3 dark:border-slate-700"><p className="mb-2 text-xs font-bold text-slate-500">{t('landingAddBlock')}</p><div className="grid grid-cols-2 gap-2">{(['hero', 'richText', 'image', 'catalog', 'stats', 'cta', 'video', 'services', 'contact', 'licenseInfo', 'spacer'] as LandingBlockType[]).map((type) => { const Icon = blockIcons[type]; return <button key={type} type="button" onClick={() => addBlock(type)} className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-2 py-2 text-left text-[11px] font-semibold text-slate-600 hover:border-brand-400 hover:text-brand-700 dark:border-slate-700 dark:text-slate-300"><Icon size={13} />{t(`landingBlock${type}`)}</button>; })}</div></div></aside><main className="min-h-[34rem] rounded-2xl border border-slate-200 bg-slate-100 p-3 dark:border-slate-700 dark:bg-slate-950/70 sm:p-5"><div className="mx-auto max-w-3xl space-y-3">{document.blocks.map((block) => <button type="button" key={block.id} onClick={() => setSelectedId(block.id)} className={`block w-full rounded-xl text-left transition ${selected?.id === block.id ? 'ring-2 ring-brand-400 ring-offset-2 ring-offset-slate-100 dark:ring-offset-slate-950' : 'opacity-80 hover:opacity-100'}`}><BlockPreview block={block} accent={primaryColor} /></button>)}</div></main><aside className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900"><div className="mb-4 flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">{t('landingInspector')}</p><p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">{selected ? t(`landingBlock${selected.type}`) : t('landingSelectBlock')}</p></div>{selected && <div className="flex gap-1"><button type="button" aria-label={t('duplicateBlock')} onClick={() => duplicate(selected)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"><Copy size={15} /></button><button type="button" aria-label={t('deleteBlock')} onClick={() => remove(selected.id)} className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"><Trash2 size={15} /></button></div>}</div>{selected ? <BlockSettings block={selected} onChange={(next) => commit({ ...document, blocks: document.blocks.map((item) => item.id === next.id ? next : item) })} /> : <p className="text-sm text-slate-500">{t('landingSelectBlock')}</p>}</aside></div><div className="flex items-center gap-2 text-xs text-slate-500"><Minus size={14} />{t('landingBuilderFooter')}</div></div>;
}
