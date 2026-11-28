import { useState } from "react";
import { createPortal } from "react-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Edit3, History, Loader2, Plus, Save, Star, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getApiErrorMessage } from "@/lib/auth";
import {
  createLicensePreset,
  deleteLicensePreset,
  getLicenseAudit,
  getLicensePresets,
  updateLicensePreset,
  type LicensePresetPayload,
} from "./settings-api";
import type {
  BeatLicense,
  LicensePreset,
} from "@/features/catalog/catalog-api";
import { useLanguage } from "@/providers/language-provider";

type ItemDraft = Omit<
  BeatLicense,
  "id" | "maxStreams" | "maxDownloads" | "maxVideos" | "version" | "contractVersion"
> & { maxStreams: string; maxDownloads: string; maxVideos: string; contractVersion?: string };
type PresetDraft = {
  id?: string;
  name: string;
  description: string;
  isDefault: boolean;
  contractVersion: string;
  items: ItemDraft[];
};

const DEFAULT_ITEMS: ItemDraft[] = [
  {
    type: "BASIC",
    name: "MP3 Lease",
    priceCents: 2999,
    deliveryFormat: "MP3",
    maxStreams: "2500",
    maxDownloads: "500",
    maxVideos: "1",
    commercialUse: true,
    exclusive: false,
    contractVersion: "1.0",
    enabled: true,
    sortOrder: 0,
  },
  {
    type: "PREMIUM",
    name: "WAV Lease",
    priceCents: 5999,
    deliveryFormat: "WAV + MP3",
    maxStreams: "10000",
    maxDownloads: "2000",
    maxVideos: "2",
    commercialUse: true,
    exclusive: false,
    contractVersion: "1.0",
    enabled: true,
    sortOrder: 1,
  },
  {
    type: "UNLIMITED",
    name: "Unlimited",
    priceCents: 9999,
    deliveryFormat: "WAV + MP3",
    maxStreams: "",
    maxDownloads: "",
    maxVideos: "",
    commercialUse: true,
    exclusive: false,
    contractVersion: "1.0",
    enabled: true,
    sortOrder: 2,
  },
  {
    type: "EXCLUSIVE",
    name: "Exclusiva",
    priceCents: 29999,
    deliveryFormat: "WAV + MP3",
    maxStreams: "",
    maxDownloads: "",
    maxVideos: "",
    commercialUse: true,
    exclusive: true,
    contractVersion: "1.0",
    enabled: false,
    sortOrder: 3,
  },
];

function toDraft(preset?: LicensePreset): PresetDraft {
  if (!preset)
    return {
      name: "",
      description: "",
      isDefault: false,
      contractVersion: "1.0",
      items: DEFAULT_ITEMS.map((item) => ({ ...item, contractVersion: "1.0" })),
    };
  return {
    id: preset.id,
    name: preset.name,
    description: preset.description ?? "",
    isDefault: preset.isDefault,
    contractVersion: preset.contractVersion ?? "1.0",
    items: preset.items.map((item) => ({
      ...item,
      maxStreams: item.maxStreams?.toString() ?? "",
      maxDownloads: item.maxDownloads?.toString() ?? "",
      maxVideos: item.maxVideos?.toString() ?? "",
      contractVersion: item.contractVersion ?? "1.0",
    })),
  };
}

function toPayload(draft: PresetDraft): LicensePresetPayload {
  const limit = (value: string) => (value.trim() ? Number(value) : null);
  return {
    name: draft.name.trim(),
    description: draft.description.trim() || undefined,
    isDefault: draft.isDefault,
    contractVersion: draft.contractVersion.trim() || "1.0",
    items: draft.items.map((item) => ({
      ...item,
      maxStreams: limit(item.maxStreams),
      maxDownloads: limit(item.maxDownloads),
      maxVideos: limit(item.maxVideos),
    })),
  };
}

export function SettingsPage() {
  const { t, language } = useLanguage();
  const queryClient = useQueryClient();
  const { data: presets = [], isLoading } = useQuery({
    queryKey: ["license-presets"],
    queryFn: getLicensePresets,
  });
  const { data: audit = [], isLoading: auditLoading } = useQuery({
    queryKey: ["license-audit"],
    queryFn: getLicenseAudit,
  });
  const [draft, setDraft] = useState<PresetDraft | null>(null);
  const saveMutation = useMutation({
    mutationFn: (value: PresetDraft) =>
      value.id
        ? updateLicensePreset(value.id, toPayload(value))
        : createLicensePreset(toPayload(value)),
    onSuccess: () => {
      setDraft(null);
      toast.success(t("licensesSaved"));
      queryClient.invalidateQueries({ queryKey: ["license-presets"] });
    },
    onError: (saveError) => toast.error(getApiErrorMessage(saveError)),
  });
  const deleteMutation = useMutation({
    mutationFn: deleteLicensePreset,
    onSuccess: () => {
      toast.success(t("licenseConfigDeleted"));
      queryClient.invalidateQueries({ queryKey: ["license-presets"] });
    },
    onError: (deleteError) => toast.error(getApiErrorMessage(deleteError)),
  });

  function startNew() {
    setDraft(toDraft());
  }
  function startEdit(preset: LicensePreset) {
    setDraft(toDraft(preset));
  }
  function updateDraft(patch: Partial<PresetDraft>) {
    setDraft((current) => (current ? { ...current, ...patch } : current));
  }
  function updateItem(index: number, patch: Partial<ItemDraft>) {
    setDraft((current) =>
      current
        ? {
            ...current,
            items: current.items.map((item, itemIndex) =>
              itemIndex === index ? { ...item, ...patch } : item,
            ),
          }
        : current,
    );
  }
  function save() {
    if (!draft?.name.trim()) {
      toast.error(t("needPresetName"));
      return;
    }
    saveMutation.mutate(draft);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">
            {t("configuration")}
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t("licensePresetsTitle")}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {t("licensePresetsDescription")}
          </p>
        </div>
        <Button type="button" onClick={startNew}>
          <Plus size={17} /> {t("newPreset")}
        </Button>
      </div>
      <Card>
        <CardHeader>
          <div>
            <CardTitle>{t("myPresets")}</CardTitle>
            <p className="mt-1 text-xs text-slate-500">{t("presetsHint")}</p>
          </div>
          <Star className="text-brand-600" size={21} />
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="py-8 text-center text-sm text-slate-500">
              {t("loadingPresets")}
            </p>
          ) : (
            <div className="space-y-3">
              {presets.map((preset) => (
                <PresetRow
                  key={preset.id}
                  preset={preset}
                  onEdit={() => startEdit(preset)}
                  onDelete={() => deleteMutation.mutate(preset.id)}
                  deleting={
                    deleteMutation.isPending &&
                    deleteMutation.variables === preset.id
                  }
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      {draft && (
        <PresetEditorModal
          draft={draft}
          saving={saveMutation.isPending}
          onChange={updateDraft}
          onItemChange={updateItem}
          onAddItem={() => setDraft((current) => current ? {
            ...current,
            items: [...current.items, {
              type: "CUSTOM",
              name: t("customLicenseDefaultName"),
              priceCents: 0,
              deliveryFormat: "WAV + MP3",
              maxStreams: "",
              maxDownloads: "",
              maxVideos: "",
              commercialUse: true,
              exclusive: false,
              includesStems: false,
              terms: "",
              requiresCredit: true,
              contractVersion: "1.0",
              enabled: true,
              sortOrder: current.items.length,
            }],
          } : current)}
          onCancel={() => setDraft(null)}
          onSave={save}
        />
      )}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>{t("licenseAuditTitle")}</CardTitle>
            <p className="mt-1 text-xs text-slate-500">{t("licenseAuditDescription")}</p>
          </div>
          <History className="text-brand-600" size={21} />
        </CardHeader>
        <CardContent>
          {auditLoading ? <p className="py-6 text-center text-sm text-slate-500">{t("loadingLicenseAudit")}</p> : audit.length === 0 ? <p className="py-6 text-center text-sm text-slate-500">{t("noLicenseAudit")}</p> : <div className="space-y-3">{audit.map((entry) => <div key={entry.id} className="flex flex-col gap-1 rounded-xl border border-slate-200 p-3 dark:border-slate-700 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-medium text-slate-800 dark:text-white">{t(`licenseAuditAction_${entry.action}`)}</p><p className="text-xs text-slate-500">{entry.entityType} · {entry.entityId ?? t("notAvailable")}</p></div><time className="text-xs text-slate-400" dateTime={entry.createdAt}>{new Intl.DateTimeFormat(language, { dateStyle: "medium", timeStyle: "short" }).format(new Date(entry.createdAt))}</time></div>)}</div>}
        </CardContent>
      </Card>
    </div>
  );
}

function PresetRow({
  preset,
  onEdit,
  onDelete,
  deleting,
}: {
  preset: LicensePreset;
  onEdit: () => void;
  onDelete: () => void;
  deleting: boolean;
}) {
  const { t } = useLanguage();
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 dark:border-slate-700 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div className="flex items-center gap-2">
          <p className="font-semibold text-slate-800 dark:text-white">
            {preset.name}
          </p>
          {preset.isDefault && (
            <Badge className="bg-brand-100 text-brand-700">
              <Star size={12} /> {t("default")}
            </Badge>
          )}
        </div>
        <p className="mt-1 text-xs text-slate-500">
          {preset.description ?? t("noDescription")} ·{" "}
          {preset.items.filter((item) => item.enabled).length}{" "}
          {t("activeLicenses")} · {t("licenseVersionLabel")} {preset.version ?? 1} · {t("contractVersionLabel")} {preset.contractVersion ?? "1.0"}
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {preset.items.map((item) => (
            <span
              key={item.id}
              className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500 dark:bg-slate-800"
            >
              {item.name}
            </span>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onEdit}>
          <Edit3 size={15} /> {t("edit")}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`${t("delete")} ${preset.name}`}
          onClick={onDelete}
          disabled={deleting}
        >
          <Trash2 size={16} />
        </Button>
      </div>
    </div>
  );
}

function PresetEditorModal({
  draft,
  saving,
  onChange,
  onItemChange,
  onAddItem,
  onCancel,
  onSave,
}: {
  draft: PresetDraft;
  saving: boolean;
  onChange: (patch: Partial<PresetDraft>) => void;
  onItemChange: (index: number, patch: Partial<ItemDraft>) => void;
  onAddItem: () => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  const { t } = useLanguage();
  const modal = (
    <div
      className="fixed inset-0 z-[100] flex min-h-screen items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="preset-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5 dark:border-slate-800">
          <div>
            <h2
              id="preset-modal-title"
              className="text-xl font-bold text-slate-900 dark:text-white"
            >
              {draft.id ? t("editPreset") : t("newPresetModal")}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {t("presetValuesHint")}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onCancel}
            aria-label={t("close")}
            disabled={saving}
          >
            <X size={18} />
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="preset-name">{t("presetName")}</Label>
                <Input
                  id="preset-name"
                  value={draft.name}
                  onChange={(event) => onChange({ name: event.target.value })}
                  placeholder={t("standardConfig")}
                />
              </div>
              <div>
                <Label htmlFor="preset-contract-version">{t("contractVersion")}</Label>
                <Input id="preset-contract-version" value={draft.contractVersion} onChange={(event) => onChange({ contractVersion: event.target.value })} placeholder={t("contractVersionExample")} />
              </div>
              <div>
                <Label htmlFor="preset-description">
                  {t("presetDescription")}
                </Label>
                <Input
                  id="preset-description"
                  value={draft.description}
                  onChange={(event) =>
                    onChange({ description: event.target.value })
                  }
                  placeholder={t("commercialBeats")}
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={draft.isDefault}
                onChange={(event) =>
                  onChange({ isDefault: event.target.checked })
                }
                className="h-4 w-4 accent-brand-600"
              />
              {t("useDefault")}
            </label>
            <div className="grid gap-3 xl:grid-cols-2">
              {draft.items.map((item, index) => (
                <PresetItemEditor
                  key={item.type}
                  item={item}
                  onChange={(patch) => onItemChange(index, patch)}
                />
              ))}
            </div>
            {draft.items.length < 4 && <Button type="button" variant="outline" onClick={onAddItem}><Plus size={15} /> {t("addCustomLicense")}</Button>}
          </div>
        </div>
        <div className="flex flex-col-reverse gap-3 border-t border-slate-200 px-6 py-4 dark:border-slate-800 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={saving}
          >
            {t("cancel")}
          </Button>
          <Button type="button" onClick={onSave} disabled={saving}>
            {saving ? (
              <Loader2 className="animate-spin" size={16} />
            ) : (
              <Save size={16} />
            )}
            {t("savePreset")}
          </Button>
        </div>
      </div>
    </div>
  );
  return createPortal(modal, document.body);
}

function PresetItemEditor({
  item,
  onChange,
}: {
  item: ItemDraft;
  onChange: (patch: Partial<ItemDraft>) => void;
}) {
  const { t } = useLanguage();
  return (
    <div
      className={`rounded-xl border p-4 ${item.enabled ? "border-brand-200 bg-brand-50/30 dark:border-brand-900 dark:bg-brand-950/20" : "border-slate-200 dark:border-slate-700"}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-800 dark:text-white">
            {item.name}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {item.exclusive ? t("exclusive") : t("nonExclusive")}
          </p>
        </div>
        <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            checked={item.enabled}
            onChange={(event) => onChange({ enabled: event.target.checked })}
            className="h-4 w-4 accent-brand-600"
          />
          {t("offer")}
        </label>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <Label>{t("name")}</Label>
          <Input
            value={item.name}
            onChange={(event) => onChange({ name: event.target.value })}
          />
        </div>
        <div>
          <Label>{t("priceUsd")}</Label>
          <Input
            type="number"
            min="0"
            step="0.01"
            value={(item.priceCents / 100).toFixed(2)}
            onChange={(event) =>
              onChange({
                priceCents: Math.round(Number(event.target.value || 0) * 100),
              })
            }
          />
        </div>
        <div>
          <Label>{t("delivery")}</Label>
          <Input
            value={item.deliveryFormat}
            onChange={(event) =>
              onChange({ deliveryFormat: event.target.value })
            }
          />
        </div>
        <div>
          <Label>{t("streams")}</Label>
          <Input
            value={item.maxStreams}
            onChange={(event) => onChange({ maxStreams: event.target.value })}
            placeholder={t("unlimited")}
          />
        </div>
        <div>
          <Label>{t("downloads")}</Label>
          <Input
            value={item.maxDownloads}
            onChange={(event) => onChange({ maxDownloads: event.target.value })}
            placeholder={t("unlimited")}
          />
        </div>
        <div>
          <Label>{t("videos")}</Label>
          <Input
            value={item.maxVideos}
            onChange={(event) => onChange({ maxVideos: event.target.value })}
            placeholder={t("unlimited")}
          />
        </div>
        <div className="sm:col-span-2">
          <Label>{t("licenseTerms")}</Label>
          <textarea
            value={item.terms ?? ""}
            onChange={(event) => onChange({ terms: event.target.value })}
            placeholder={t("licenseTermsPlaceholder")}
            className="mt-1 min-h-24 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
          <label className="mt-3 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={item.requiresCredit ?? true}
              onChange={(event) => onChange({ requiresCredit: event.target.checked })}
              className="h-4 w-4 accent-brand-600"
            />
            {t("requiresCredit")}
          </label>
        </div>
        <div>
          <Label>{t("contractVersion")}</Label>
          <Input
            value={item.contractVersion ?? "1.0"}
            onChange={(event) => onChange({ contractVersion: event.target.value })}
            placeholder={t("contractVersionExample")}
          />
        </div>
        <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <input type="checkbox" checked={item.includesStems ?? false} onChange={(event) => onChange({ includesStems: event.target.checked })} className="h-4 w-4 accent-brand-600" />
          {t("includesStems")}
        </label>
      </div>
    </div>
  );
}
