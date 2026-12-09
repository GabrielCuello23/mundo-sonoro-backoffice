import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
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
  MoveVertical,
  Plus,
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
import type { LandingBlock, LandingBlockType, LandingDocument, LandingColorTargets } from './landing-api';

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

function OptionalBlockColor({ label, color, fallback, onChange }: { label: string; color: string; fallback: string; onChange: (color: string) => void }) {
  const { t } = useLanguage();
  const [hex, setHex] = useState(color);
  useEffect(() => setHex(color), [color]);
  const valid = /^#[0-9a-f]{6}$/i;
  return <div className="space-y-1.5">
    <Label>{label}</Label>
    <div className="flex items-center gap-2">
      <input type="color" aria-label={label} value={valid.test(color) ? color : valid.test(fallback) ? fallback : '#000000'} onChange={(event) => onChange(event.target.value)} className="h-10 w-14 cursor-pointer rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-950" />
      <Input aria-label={`${label} — ${t('landingHexCode')}`} value={hex} maxLength={7} spellCheck={false} placeholder={t('landingColorDefault')} onChange={(event) => { const next = event.target.value; setHex(next); if (valid.test(next)) onChange(next); else if (!next) onChange(''); }} onBlur={() => setHex(color)} className="min-w-0 font-mono uppercase" />
    </div>
    {color && <button type="button" className="text-xs font-semibold text-brand-700 underline dark:text-brand-300" onClick={() => onChange('')}>{t('landingUseDefaultColor')}</button>}
  </div>;
}

function BlockColorSettings({ block, landing, colorTargets, colorTargetsUnavailable, onChange }: { block: LandingBlock; landing: import('./landing-api').ProducerLanding; colorTargets?: LandingColorTargets; colorTargetsUnavailable: boolean; onChange: (block: LandingBlock) => void }) {
  const { t, language } = useLanguage();
  if (block.type === 'spacer') return null;
  const change = (key: string, color: string) => onChange(setValue(block, key, color));
  const supportsButton = ['hero', 'catalog', 'cta', 'services', 'contact', 'licenseInfo'].includes(block.type);
  return <div className="mt-6 space-y-4 border-t border-slate-200 pt-5 dark:border-slate-700">
    <div><h4 className="text-sm font-bold text-slate-900 dark:text-white">{t('landingSectionColors')}</h4><p className="mt-1 text-xs leading-5 text-slate-500">{t('landingSectionColorsHint')}</p></div>
    <OptionalBlockColor key={`${block.id}-section`} label={t('landingSectionBackground')} color={value(block, 'sectionColor')} fallback={block.type === 'cta' ? landing.secondaryColor : '#151515'} onChange={(color) => change('sectionColor', color)} />
    {supportsButton && <OptionalBlockColor key={`${block.id}-button`} label={t('landingSectionButtonColor')} color={value(block, 'buttonColor')} fallback={landing.primaryColor} onChange={(color) => change('buttonColor', color)} />}
    {block.type === 'stats' && <div className="space-y-4"><p className="text-xs font-semibold text-slate-500">{t('landingIndividualCardsHint')}</p>{[1, 2, 3].map((index) => <OptionalBlockColor key={`${block.id}-stat-${index}`} label={t('landingCardColor').replace('{number}', index.toLocaleString(language))} color={value(block, `stat${index}Color`)} fallback="#151515" onChange={(color) => change(`stat${index}Color`, color)} />)}</div>}
    {(block.type === 'catalog' || block.type === 'licenseInfo') && <details className="rounded-lg border border-slate-200 p-3 dark:border-slate-700"><summary className="cursor-pointer text-sm font-semibold text-slate-700 dark:text-slate-200">{t('landingIndividualItems')}</summary><div className="mt-3 space-y-4">{colorTargetsUnavailable ? <p className="text-xs text-slate-500">{t('landingIndividualItemsUnavailable')}</p> : !colorTargets ? <p className="text-xs text-slate-500">{t('loading')}</p> : (block.type === 'catalog' ? colorTargets.beats : colorTargets.licenses).length === 0 ? <p className="text-xs text-slate-500">{t('landingIndividualItemsEmpty')}</p> : (block.type === 'catalog' ? colorTargets.beats : colorTargets.licenses).map((item) => <div key={item.id} className="space-y-3 border-t border-slate-200 pt-3 dark:border-slate-700"><p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{item.label}</p><OptionalBlockColor key={`${block.id}-${item.id}-card`} label={t('landingItemBackground')} color={value(block, `${block.type === 'catalog' ? 'beat' : 'license'}CardColor:${item.id}`)} fallback="#151515" onChange={(color) => change(`${block.type === 'catalog' ? 'beat' : 'license'}CardColor:${item.id}`, color)} /><OptionalBlockColor key={`${block.id}-${item.id}-button`} label={t('landingItemButton')} color={value(block, `${block.type === 'catalog' ? 'beat' : 'license'}ButtonColor:${item.id}`)} fallback={value(block, 'buttonColor') || landing.primaryColor} onChange={(color) => change(`${block.type === 'catalog' ? 'beat' : 'license'}ButtonColor:${item.id}`, color)} /></div>)}</div></details>}
  </div>;
}

export function LandingBuilder({ colorTargets, colorTargetsUnavailable, value: initialValue, title, previewUrl, landing, onChange, activeStep = 'content', selectedBlockId = null, onSelectBlock = () => {}, onSave: _onSave, saving: _saving, hasChanges: _hasChanges }: { colorTargets?: LandingColorTargets; colorTargetsUnavailable: boolean; value: LandingDocument | null | undefined; title?: string; previewUrl: string | null; landing: import("./landing-api").ProducerLanding; onChange: (value: LandingDocument) => void; activeStep?: 'content' | 'design' | 'publish'; selectedBlockId?: string | null; onSelectBlock?: (blockId: string) => void; onSave?: () => void; saving?: boolean; hasChanges?: boolean }) {
  const { t } = useLanguage();
  const [document, setDocument] = useState(() => normalizeLandingDocument(initialValue, title));
  const [selectedId, setSelectedId] = useState(document.blocks[0]?.id ?? null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  useEffect(() => { if (selectedBlockId && document.blocks.some((block) => block.id === selectedBlockId)) setSelectedId(selectedBlockId); }, [selectedBlockId, document.blocks]);
  const sendDraft = useCallback(() => {
    if (!previewUrl) return;
    frameRef.current?.contentWindow?.postMessage({ type: 'mundo-sonoro-landing-draft', landing: { ...landing, document } }, new URL(previewUrl).origin);
  }, [previewUrl, landing, document]);
  useEffect(() => { sendDraft(); }, [sendDraft]);
  useEffect(() => {
    if (!previewUrl) return;
    const receive = (event: MessageEvent) => {
      if (event.origin !== new URL(previewUrl).origin || event.source !== frameRef.current?.contentWindow) return;
      if (event.data?.type === 'mundo-sonoro-preview-ready') sendDraft();
      if (event.data?.type === 'mundo-sonoro-preview-select' && typeof event.data.blockId === 'string') { setSelectedId(event.data.blockId); onSelectBlock(event.data.blockId); }
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [previewUrl, sendDraft, onSelectBlock]);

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

  const firstUse = !landing.document?.blocks?.length;
  const applyTemplate = (kind: 'showcase' | 'services' | 'blank') => {
    const content: LandingBlock[] = kind === 'showcase'
      ? [
          { id: newId(), type: 'hero' as const, settings: { eyebrow: t('landingTemplateShowcaseEyebrow'), title: title || t('landingTemplateShowcaseTitle'), description: t('landingTemplateShowcaseDescription'), buttonLabel: t('landingTemplateShowcaseButton'), buttonUrl: '#store-catalog', align: 'center' } },
          { id: newId(), type: 'catalog' as const, settings: { eyebrow: '', title: t('landingTemplateCatalogTitle'), description: '', layout: 'list' } },
          { id: newId(), type: 'licenseInfo' as const, settings: { title: t('landingTemplateLicenseTitle'), description: '' } },
        ]
      : kind === 'services'
        ? [
            { id: newId(), type: 'hero' as const, settings: { eyebrow: t('landingTemplateServicesEyebrow'), title: title || t('landingTemplateServicesTitle'), description: t('landingTemplateServicesDescription'), buttonLabel: t('landingTemplateServicesButton'), buttonUrl: '#store-catalog', align: 'left' } },
            { id: newId(), type: 'catalog' as const, settings: { eyebrow: '', title: t('landingTemplateCatalogTitle'), description: '', layout: 'list' } },
            { id: newId(), type: 'services' as const, settings: { title: t('landingTemplateServicesBlockTitle'), description: '' } },
            { id: newId(), type: 'contact' as const, settings: { title: t('landingTemplateContactTitle'), description: '' } },
          ]
        : [
            { id: newId(), type: 'hero' as const, settings: { eyebrow: '', title: title || '', description: '', buttonLabel: '', buttonUrl: '#store-catalog', align: 'left' } },
            { id: newId(), type: 'catalog' as const, settings: { eyebrow: '', title: '', description: '', layout: 'list' } },
          ];
    const next = { version: 1 as const, blocks: content };
    commit(next);
    setSelectedId(content[0]?.id ?? null);
  };

  return (
    <div className="space-y-5">
      {firstUse && <section className="rounded-xl border border-brand-200 bg-brand-50/60 p-4 dark:border-brand-500/20 dark:bg-brand-500/5"><p className="text-sm font-bold text-slate-900 dark:text-white">{t('landingChooseStartingPoint')}</p><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t('landingChooseStartingPointHint')}</p><div className="mt-3 grid gap-2 sm:grid-cols-3">{(['showcase', 'services', 'blank'] as const).map((kind) => <Button key={kind} type="button" variant={kind === 'showcase' ? 'default' : 'outline'} onClick={() => applyTemplate(kind)}>{t(`landingTemplate${kind === 'showcase' ? 'Showcase' : kind === 'services' ? 'Services' : 'Blank'}`)}</Button>)}</div></section>}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-bold text-slate-900 dark:text-white">{t(activeStep === 'content' ? 'landingStepContent' : activeStep === 'design' ? 'landingStepDesign' : 'landingStepPublish')}</p>
          <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">{t(activeStep === 'content' ? 'landingStepContentHint' : activeStep === 'design' ? 'landingStepDesignHint' : 'landingStepPublishHint')}</p>
        </div>
      </div>
      <div className={`grid items-start gap-5 ${activeStep === 'publish' ? 'xl:grid-cols-[19rem_minmax(0,1fr)]' : 'xl:grid-cols-[16rem_19rem_minmax(0,1fr)]'}`}>
        <aside className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900">
          <div><h3 className="text-sm font-bold text-slate-900 dark:text-white">{t('landingYourSections')}</h3><p className="mt-1 text-xs leading-5 text-slate-500">{t('landingSectionsHint')}</p></div>
          <div className="space-y-2">{document.blocks.map((block, index) => {
            const Icon = blockIcons[block.type];
            return <div key={block.id} draggable onDragStart={() => setDraggedId(block.id)} onDragOver={(event) => event.preventDefault()} onDrop={() => drop(block.id)} className={`flex items-center gap-1 rounded-lg border transition ${selected?.id === block.id ? 'border-brand-400 bg-brand-50 dark:border-brand-500 dark:bg-brand-500/10' : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-950'}`}>
              <GripVertical size={14} className="ml-2 shrink-0 text-slate-400" />
              <button type="button" onClick={() => setSelectedId(block.id)} aria-pressed={selected?.id === block.id} className="flex min-w-0 flex-1 items-center gap-2 py-3 text-left text-sm font-semibold text-slate-700 dark:text-slate-200"><Icon size={15} className="shrink-0 text-brand-600" /><span className="truncate">{t(`landingBlock${block.type}`)}</span></button>
              <button type="button" aria-label={t('moveUp')} disabled={index === 0} onClick={() => move(index, -1)} className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"><ArrowUp size={14} /></button>
              <button type="button" aria-label={t('moveDown')} disabled={index === document.blocks.length - 1} onClick={() => move(index, 1)} className="mr-1 rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"><ArrowDown size={14} /></button>
            </div>;
          })}</div>
          <details className="group rounded-lg border border-dashed border-brand-300 bg-white dark:border-brand-700 dark:bg-slate-950">
            <summary className="flex cursor-pointer list-none items-center gap-2 p-3 text-sm font-semibold text-brand-700 dark:text-brand-300"><Plus size={16} />{t('landingAddSection')}</summary>
            <div className="grid grid-cols-2 gap-2 border-t border-slate-100 p-3 dark:border-slate-800">{(['hero', 'richText', 'image', 'catalog', 'stats', 'cta', 'video', 'services', 'contact', 'licenseInfo', 'spacer'] as LandingBlockType[]).map((type) => { const Icon = blockIcons[type]; return <button key={type} type="button" onClick={() => addBlock(type)} className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-2 py-2 text-left text-xs font-semibold text-slate-600 hover:border-brand-400 hover:text-brand-700 dark:border-slate-700 dark:text-slate-300"><Icon size={13} className="shrink-0" />{t(`landingBlock${type}`)}</button>; })}</div>
          </details>
        </aside>
        {activeStep === 'publish' ? <aside className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900"><div><h3 className="text-sm font-bold text-slate-900 dark:text-white">{t('landingPublishChecklist')}</h3><p className="mt-1 text-xs leading-5 text-slate-500">{t('landingPublishChecklistHint')}</p></div>{[
          { type: 'hero', done: document.blocks.some((block) => block.type === 'hero' && Boolean(value(block, 'title').trim())) },
          { type: 'catalog', done: document.blocks.some((block) => block.type === 'catalog') },
        ].map(({ type, done }) => { const block = document.blocks.find((item) => item.type === type); return <button key={type} type="button" onClick={() => { if (block) { setSelectedId(block.id); onSelectBlock(block.id); } }} className="flex w-full items-center gap-3 rounded-lg border border-slate-200 p-3 text-left dark:border-slate-700"><span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${done ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-slate-100 text-slate-500 dark:bg-slate-800'}`}>{done ? '✓' : '•'}</span><span className="text-sm font-semibold text-slate-700 dark:text-slate-200">{t(type === 'hero' ? 'landingChecklistHero' : 'landingChecklistCatalog')}</span></button>; })}<p className="text-xs leading-5 text-slate-500">{t('landingChecklistNote')}</p></aside> : <aside className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
          <div className="mb-4 flex items-start justify-between gap-2"><div><h3 className="text-sm font-bold text-slate-900 dark:text-white">{t('landingEditSection')}</h3><p className="mt-1 text-xs text-slate-500">{selected ? t(`landingBlock${selected.type}`) : t('landingSelectBlock')}</p></div>{selected && <div className="flex gap-1"><button type="button" aria-label={t('duplicateBlock')} title={t('duplicateBlock')} onClick={() => duplicate(selected)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"><Copy size={15} /></button><button type="button" aria-label={t('deleteBlock')} title={t('deleteBlock')} onClick={() => remove(selected.id)} className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"><Trash2 size={15} /></button></div>}</div>
          {selected ? <><BlockSettings block={selected} onChange={(next) => commit({ ...document, blocks: document.blocks.map((item) => item.id === next.id ? next : item) })} /><BlockColorSettings block={selected} landing={landing} colorTargets={colorTargets} colorTargetsUnavailable={colorTargetsUnavailable} onChange={(next) => commit({ ...document, blocks: document.blocks.map((item) => item.id === next.id ? next : item) })} /></> : <p className="text-sm text-slate-500">{t('landingEmptySections')}</p>}
        </aside>}
        <section className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
          <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-700"><h3 className="text-sm font-bold text-slate-900 dark:text-white">{t('landingLivePreview')}</h3><p className="mt-1 text-xs text-slate-500">{t('landingPreviewHint')}</p></div>
          <div className="bg-slate-950">{previewUrl ? <iframe ref={frameRef} src={previewUrl} title={t('landingLivePreview')} onLoad={sendDraft} sandbox="allow-scripts allow-same-origin allow-forms" className="h-[800px] w-full border-0" /> : <p className="p-6 text-sm text-white">{t('landingPreviewUnavailable')}</p>}</div>
        </section>
      </div>
    </div>
  );
}
