import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { useQuery } from "@tanstack/react-query";
import {
  FileAudio,
  ImagePlus,
  Info,
  Loader2,
  ShieldCheck,
  Save,
  Send,
  Tag,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getApiErrorMessage } from "@/lib/auth";
import {
  createBeat,
  getLicensePresets,
  updateBeat,
  uploadFileAsset,
  isAudioNotPlayableError,
  type AudioAsset,
  type Beat,
  type BeatLicense,
} from "./catalog-api";
import { useLanguage } from "@/providers/language-provider";
import { SetupRequirement } from "@/features/dashboard/setup-requirement";
import { useProducerSetup } from "@/features/dashboard/use-producer-setup";

type LicenseDraft = Omit<
  BeatLicense,
  "id" | "maxStreams" | "maxDownloads" | "maxVideos"
> & { maxStreams: string; maxDownloads: string; maxVideos: string };
type Tab = "details" | "files" | "licenses";

const DEFAULT_LICENSES: LicenseDraft[] = [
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
    enabled: false,
    sortOrder: 3,
  },
];

const AUDIO_ACCEPT =
  ".mp3,.wav,.flac,.m4a,audio/mpeg,audio/wav,audio/flac,audio/mp4";
const IMAGE_ACCEPT = ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp";
const MAX_AUDIO_SIZE = 500 * 1024 * 1024;
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;

function formatBytes(bytes: number): string {
  return bytes < 1024 * 1024
    ? `${(bytes / 1024).toFixed(1)} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
function toLocalDateTimeInput(value?: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
function toIsoDateTime(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}
function currentDateTimeInput(): string {
  return toLocalDateTimeInput(new Date().toISOString());
}
function parseLimit(value: string): number | null {
  const parsed = Number(value);
  return value.trim() && Number.isFinite(parsed) ? parsed : null;
}
function toLicenseDraft(license: BeatLicense): LicenseDraft {
  return {
    type: license.type,
    name: license.name,
    priceCents: license.priceCents,
    deliveryFormat: license.deliveryFormat,
    maxStreams: license.maxStreams?.toString() ?? "",
    maxDownloads: license.maxDownloads?.toString() ?? "",
    maxVideos: license.maxVideos?.toString() ?? "",
    commercialUse: license.commercialUse,
    exclusive: license.exclusive,
    includesStems: license.includesStems ?? false,
    terms: license.terms ?? "",
    contractVersion: license.contractVersion ?? "1.0",
    requiresCredit: license.requiresCredit ?? true,
    enabled: license.enabled,
    sortOrder: license.sortOrder,
  };
}
function fromBeat(beat?: Beat) {
  const scheduledAtIsFuture = beat?.scheduledAt
    ? new Date(beat.scheduledAt).getTime() > Date.now()
    : false;
  return {
    title: beat?.title ?? "",
    description: beat?.description ?? "",
    tags: beat?.tags ?? [],
    genre: beat?.genre ?? "",
    mood: beat?.mood ?? "",
    bpm: beat?.bpm?.toString() ?? "",
    musicalKey: beat?.musicalKey ?? "",
    freeDownloadEnabled: beat?.freeDownloadEnabled ?? false,
    freeDownloadMode: beat?.freeDownloadMode ?? "PERSONAL",
    scheduledAt: toLocalDateTimeInput(beat?.scheduledAt),
    scheduleEnabled: scheduledAtIsFuture,
    licenses:
      beat?.licenses.map(toLicenseDraft) ??
      DEFAULT_LICENSES.map((license) => ({ ...license })),
  };
}

export function BeatEditorModal({
  beat,
  initialTab,
  audioAssets,
  initialAudioAsset,
  onCancel,
  onSaved,
}: {
  beat?: Beat;
  initialTab?: Tab;
  audioAssets?: AudioAsset[];
  initialAudioAsset?: AudioAsset;
  onCancel: () => void;
  onSaved: (
    status: "DRAFT" | "PUBLISHED",
    editing: boolean,
    scheduledAt: string | null,
  ) => void;
}) {
  const { t } = useLanguage();
  const setup = useProducerSetup();
  const guided = !setup.data?.completed && (beat ? setup.data?.beatId === beat.id : !setup.data?.upload);
  const availableAudioAssets = audioAssets ?? [];
  const initial = fromBeat(beat);
  const [tab, setTab] = useState<Tab>(initialTab ?? (initialAudioAsset ? "files" : "details"));
  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description);
  const [tags, setTags] = useState<string[]>(initial.tags);
  const [tagInput, setTagInput] = useState("");
  const [genre, setGenre] = useState(initial.genre);
  const [mood, setMood] = useState(initial.mood);
  const [bpm, setBpm] = useState(initial.bpm);
  const [musicalKey, setMusicalKey] = useState(initial.musicalKey);
  const [freeDownloadEnabled, setFreeDownloadEnabled] = useState(
    initial.freeDownloadEnabled,
  );
  const [freeDownloadMode, setFreeDownloadMode] = useState(
    initial.freeDownloadMode,
  );
  const [scheduleEnabled, setScheduleEnabled] = useState(
    initial.scheduleEnabled,
  );
  const [scheduledAt, setScheduledAt] = useState(initial.scheduledAt);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [selectedAudioAssetId, setSelectedAudioAssetId] = useState<
    string | null
  >(initialAudioAsset?.id ?? null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [licenses, setLicenses] = useState<LicenseDraft[]>(initial.licenses);
  const [presetId, setPresetId] = useState("");
  const [progress, setProgress] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const audioInput = useRef<HTMLInputElement>(null);
  const coverInput = useRef<HTMLInputElement>(null);
  const { data: presets = [] } = useQuery({
    queryKey: ["license-presets"],
    queryFn: getLicensePresets,
  });

  useEffect(() => {
    if (!beat && presets.length > 0 && !presetId) {
      const preset = presets.find((item) => item.isDefault) ?? presets[0];
      setPresetId(preset.id);
      setLicenses(preset.items.map(toLicenseDraft));
    }
  }, [beat, presetId, presets]);

  function chooseFile(file: File | undefined, kind: "audio" | "image") {
    if (!file) return;
    const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
    const accepted =
      kind === "audio"
        ? ["mp3", "wav", "flac", "m4a"]
        : ["jpg", "jpeg", "png", "webp"];
    const maxSize = kind === "audio" ? MAX_AUDIO_SIZE : MAX_IMAGE_SIZE;
    if (!accepted.includes(extension)) {
      toast.error(
        kind === "audio" ? t("invalidAudioFormat") : t("invalidCoverFormat"),
      );
      return;
    }
    if (file.size > maxSize) {
      toast.error(kind === "audio" ? t("fileTooLarge") : t("coverTooLarge"));
      return;
    }
    if (kind === "audio") {
      setAudioFile(file);
      setSelectedAudioAssetId(null);
    } else setCoverFile(file);
  }

  function selectExistingAudio(id: string) {
    setSelectedAudioAssetId(id || null);
    if (id) setAudioFile(null);
  }

  function selectPreset(id: string) {
    setPresetId(id);
    const preset = presets.find((item) => item.id === id);
    if (preset) setLicenses(preset.items.map(toLicenseDraft));
  }

  function addTag(value: string) {
    const nextTag = value.trim();
    if (!nextTag) return;
    setTags((current) =>
      current.some((tag) => tag.toLowerCase() === nextTag.toLowerCase())
        ? current
        : [...current, nextTag],
    );
  }

  function handleTagInput(value: string) {
    const parts = value.split(",");
    parts.slice(0, -1).forEach(addTag);
    setTagInput(parts.at(-1) ?? "");
  }

  function handleTagKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addTag(tagInput);
      setTagInput("");
    } else if (event.key === "Backspace" && !tagInput && tags.length > 0) {
      setTags((current) => current.slice(0, -1));
    }
  }

  function updateLicense(index: number, patch: Partial<LicenseDraft>) {
    setLicenses((current) =>
      current.map((license, itemIndex) =>
        itemIndex === index ? { ...license, ...patch } : license,
      ),
    );
  }

  function chooseFreeDownloadMode(mode: "PERSONAL" | "COMMERCIAL") {
    setFreeDownloadMode(mode);
    if (mode !== "COMMERCIAL") return;
    setLicenses((current) =>
      current.map((license, index) =>
        index === 0
          ? {
              ...license,
              priceCents: 0,
              commercialUse: true,
              exclusive: false,
              enabled: true,
              name: t("freeCommercial"),
            }
          : license,
      ),
    );
  }

  async function save(status: "DRAFT" | "PUBLISHED") {
    if (!title.trim()) {
      setTab("details");
      toast.error(t("beatTitleRequired"));
      return;
    }
    if (!beat && !audioFile && !selectedAudioAssetId) {
      setTab("files");
      toast.error(t("beatAudioRequired"));
      return;
    }
    if (
      status === "PUBLISHED" &&
      !licenses.some((license) => license.enabled)
    ) {
      setTab("licenses");
      toast.error(t("licenseRequired"));
      return;
    }
    const scheduledAtIso =
      status === "PUBLISHED" && scheduleEnabled
        ? toIsoDateTime(scheduledAt)
        : null;
    if (status === "PUBLISHED" && scheduleEnabled && !scheduledAtIso) {
      setTab("details");
      toast.error(t("scheduleDateRequired"));
      return;
    }
    if (scheduledAtIso && new Date(scheduledAtIso).getTime() < Date.now()) {
      setTab("details");
      toast.error(t("scheduleDatePast"));
      return;
    }
    if (
      freeDownloadEnabled &&
      freeDownloadMode === "COMMERCIAL" &&
      !licenses.some(
        (license) =>
          license.enabled &&
          license.priceCents === 0 &&
          license.commercialUse &&
          !license.exclusive,
      )
    ) {
      setTab("licenses");
      toast.error(t("commercialFreeLicenseRequired"));
      return;
    }
    setIsSaving(true);
    setProgress(5);
    try {
      let audioAssetId = beat?.audio.id ?? selectedAudioAssetId ?? undefined;
      let coverAssetId = beat?.cover?.id;
      if (audioFile) {
        const audio = await uploadFileAsset(audioFile, "AUDIO", (value) =>
          setProgress(Math.round(value * (coverFile ? 0.45 : 0.8))),
        );
        audioAssetId = audio.id;
      }
      if (coverFile) {
        const cover = await uploadFileAsset(coverFile, "IMAGE", (value) =>
          setProgress(
            (audioFile ? 45 : 5) + Math.round(value * (audioFile ? 0.45 : 0.8)),
          ),
        );
        coverAssetId = cover.id;
      }
      const payload = {
        audioAssetId: audioAssetId as string,
        coverAssetId,
        title: title.trim(),
        description: description.trim() || null,
        tags,
        genre: genre.trim() || null,
        mood: mood.trim() || null,
        bpm: bpm ? Number(bpm) : null,
        musicalKey: musicalKey.trim() || null,
        freeDownloadEnabled,
        freeDownloadMode,
        scheduledAt: scheduledAtIso,
        status,
        licenses: licenses.map((license) => ({
          type: license.type,
          name: license.name,
          priceCents: license.priceCents,
          deliveryFormat: license.deliveryFormat,
          maxStreams: parseLimit(license.maxStreams),
          maxDownloads: parseLimit(license.maxDownloads),
          maxVideos: parseLimit(license.maxVideos),
          commercialUse: license.commercialUse,
          exclusive: license.exclusive,
          includesStems: license.includesStems ?? false,
          contractVersion: license.contractVersion?.trim() || "1.0",
          enabled: license.enabled,
          sortOrder: license.sortOrder,
        })),
      };
      if (beat) await updateBeat(beat.id, payload);
      else
        await createBeat({
          ...payload,
          audioAssetId: audioAssetId as string,
          coverAssetId: coverAssetId ?? undefined,
          licensePresetId: presetId || undefined,
          description: payload.description ?? undefined,
          genre: payload.genre ?? undefined,
          mood: payload.mood ?? undefined,
          bpm: payload.bpm ?? undefined,
          musicalKey: payload.musicalKey ?? undefined,
        });
      onSaved(status, Boolean(beat), scheduledAtIso);
    } catch (saveError) {
      toast.error(isAudioNotPlayableError(saveError) ? t("audioNotPlayable") : getApiErrorMessage(saveError));
    } finally {
      setIsSaving(false);
      setProgress(0);
    }
  }

  const tabs: Array<{ id: Tab; label: string; helper: string }> = [
    { id: "details", label: t("information"), helper: t("titleAndSearch") },
    { id: "files", label: t("files"), helper: t("audioAndCover") },
    { id: "licenses", label: t("licenses"), helper: t("pricesAndLimits") },
  ];
  const modal = (
    <div
      className="fixed inset-0 z-[100] flex min-h-screen items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="beat-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5 dark:border-slate-800">
          <div>
            <h2
              id="beat-modal-title"
              className="text-xl font-bold text-slate-900 dark:text-white"
            >
              {beat ? t("editBeat") : t("uploadBeat")}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {beat ? t("editBeatHint") : t("uploadBeatHint")}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onCancel}
            aria-label={t("close")}
          >
            <X size={18} />
          </Button>
        </div>
        <div className="border-b border-slate-200 px-4 dark:border-slate-800">
          <div className="flex gap-1 overflow-x-auto">
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`min-w-max border-b-2 px-4 py-3 text-left transition ${guided && ((item.id === "files" && setup.pending("beatAudio") && !audioFile && !selectedAudioAssetId) || (item.id === "licenses" && setup.pending("enableLicense") && !licenses.some((license) => license.enabled))) ? "rounded-t-lg ring-2 ring-inset ring-amber-400" : ""} ${tab === item.id ? "border-brand-600 text-brand-700 dark:text-brand-400" : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-200"}`}
              >
                <span className="block text-sm font-semibold">
                  {item.label}
                </span>
                <span className="mt-0.5 block text-[11px]">{item.helper}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-6">
          {tab === "details" && (
            <div className="space-y-5">
              <div className="grid gap-4 lg:grid-cols-2">
                <SetupRequirement requirement="beatTitle" pending={guided && !title.trim()}>
                  <Label htmlFor="editor-beat-title">{t("title")} *</Label>
                  <Input
                    id="editor-beat-title"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder={t("beatTitleExample")}
                  />
                </SetupRequirement>
                <div>
                  <Label htmlFor="editor-beat-genre">{t("genre")}</Label>
                  <Input
                    id="editor-beat-genre"
                    value={genre}
                    onChange={(event) => setGenre(event.target.value)}
                    placeholder={t("genreExample")}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="editor-beat-description">
                  {t("descriptionLabel")}
                </Label>
                <textarea
                  id="editor-beat-description"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  rows={5}
                  placeholder={t("beatDescriptionPlaceholder")}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
              <SetupRequirement requirement="publishNow" pending={guided && scheduleEnabled}>
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                <label className="flex items-start gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={scheduleEnabled}
                    onChange={(event) =>
                      setScheduleEnabled(event.target.checked)
                    }
                    className="mt-0.5 h-4 w-4 accent-brand-600"
                  />
                  <span>
                    <span className="block font-semibold text-slate-800 dark:text-white">
                      {t("schedulePublication")}
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-slate-500">
                      {t("schedulePublicationHint")}
                    </span>
                  </span>
                </label>
                {scheduleEnabled && (
                  <div className="mt-3 max-w-sm">
                    <Label htmlFor="editor-beat-scheduled-at">
                      {t("publicationDateTime")}
                    </Label>
                    <Input
                      id="editor-beat-scheduled-at"
                      type="datetime-local"
                      min={currentDateTimeInput()}
                      value={scheduledAt}
                      onChange={(event) => setScheduledAt(event.target.value)}
                    />
                    <p className="mt-1 text-xs text-slate-500">
                      {t("scheduleDateHint")}
                    </p>
                  </div>
                )}
              </div>
              </SetupRequirement>
              <label className="flex items-start gap-3 rounded-xl border border-brand-100 bg-brand-50/50 p-4 text-sm dark:border-brand-900 dark:bg-brand-950/20">
                <input
                  type="checkbox"
                  checked={freeDownloadEnabled}
                  onChange={(event) =>
                    setFreeDownloadEnabled(event.target.checked)
                  }
                  className="mt-0.5 h-4 w-4 accent-brand-600"
                />
                <span>
                  <span className="block font-semibold text-slate-800 dark:text-white">
                    {t("downloadFree")}
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-slate-500">
                    {t("freeDownloadHint")}
                  </span>
                </span>
              </label>
              {freeDownloadEnabled && (
                <fieldset className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                  <legend className="px-1 text-sm font-semibold text-slate-800 dark:text-white">
                    {t("freeDownloadType")}
                  </legend>
                  <div className="mt-3 grid gap-3 lg:grid-cols-2">
                    <label
                      className={`cursor-pointer rounded-xl border p-4 ${freeDownloadMode === "PERSONAL" ? "border-brand-400 bg-brand-50/60 dark:border-brand-700 dark:bg-brand-950/30" : "border-slate-200 dark:border-slate-700"}`}
                    >
                      <span className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="free-download-mode"
                          checked={freeDownloadMode === "PERSONAL"}
                          onChange={() => chooseFreeDownloadMode("PERSONAL")}
                          className="mt-1 accent-brand-600"
                        />
                        <span>
                          <span className="block font-semibold text-slate-800 dark:text-white">
                            {t("listenAndPractice")}
                          </span>
                          <span className="mt-1 block text-xs leading-5 text-slate-500">
                            {t("personalUseHint")}
                          </span>
                        </span>
                      </span>
                    </label>
                    <label
                      className={`cursor-pointer rounded-xl border p-4 ${freeDownloadMode === "COMMERCIAL" ? "border-brand-400 bg-brand-50/60 dark:border-brand-700 dark:bg-brand-950/30" : "border-slate-200 dark:border-slate-700"}`}
                    >
                      <span className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="free-download-mode"
                          checked={freeDownloadMode === "COMMERCIAL"}
                          onChange={() => chooseFreeDownloadMode("COMMERCIAL")}
                          className="mt-1 accent-brand-600"
                        />
                        <span>
                          <span className="flex items-center gap-2 font-semibold text-slate-800 dark:text-white">
                            <ShieldCheck size={15} className="text-brand-600" />
                            {t("freeCommercial")}
                          </span>
                          <span className="mt-1 block text-xs leading-5 text-slate-500">
                            {t("freeCommercialHint")}
                          </span>
                        </span>
                      </span>
                    </label>
                  </div>
                  {freeDownloadMode === "COMMERCIAL" && (
                    <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
                      {t("freeCommercialNotice")}
                    </p>
                  )}
                </fieldset>
              )}
              <div>
                <Label htmlFor="editor-beat-tags">{t("tags")}</Label>
                <div className="flex min-h-10 w-full flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white">
                  <Tag className="shrink-0 text-slate-400" size={16} />
                  {tags.map((tag, index) => (
                    <span
                      key={`${tag}-${index}`}
                      className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700 dark:bg-brand-500/10 dark:text-brand-300"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() =>
                          setTags((current) =>
                            current.filter((_, tagIndex) => tagIndex !== index),
                          )
                        }
                        className="rounded-full p-0.5 text-brand-500 transition hover:bg-brand-100 hover:text-brand-800 dark:hover:bg-brand-500/20"
                        aria-label={`Eliminar tag ${tag}`}
                      >
                        <X size={13} />
                      </button>
                    </span>
                  ))}
                  <input
                    id="editor-beat-tags"
                    value={tagInput}
                    onChange={(event) => handleTagInput(event.target.value)}
                    onKeyDown={handleTagKeyDown}
                    onBlur={() => {
                      addTag(tagInput);
                      setTagInput("");
                    }}
                    placeholder={
                      tags.length > 0 ? t("addAnotherTag") : t("tagPlaceholder")
                    }
                    className="min-w-[150px] flex-1 border-0 bg-transparent p-0 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:ring-0 dark:text-white"
                  />
                </div>
                <p className="mt-1 text-xs text-slate-400">{t("tagHint")}</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <Label htmlFor="editor-beat-mood">{t("mood")}</Label>
                  <Input
                    id="editor-beat-mood"
                    value={mood}
                    onChange={(event) => setMood(event.target.value)}
                    placeholder={t("moodExample")}
                  />
                </div>
                <div>
                  <Label htmlFor="editor-beat-bpm">BPM</Label>
                  <Input
                    id="editor-beat-bpm"
                    type="number"
                    min="1"
                    max="300"
                    value={bpm}
                    onChange={(event) => setBpm(event.target.value)}
                    placeholder="140"
                  />
                </div>
                <div>
                  <Label htmlFor="editor-beat-key">{t("key")}</Label>
                  <Input
                    id="editor-beat-key"
                    value={musicalKey}
                    onChange={(event) => setMusicalKey(event.target.value)}
                    placeholder="C#m"
                  />
                </div>
              </div>
            </div>
          )}
          {tab === "files" && (
            <div className="grid gap-5 lg:grid-cols-2">
              {guided && setup.pending("audioProcessing") && <SetupRequirement requirement="audioProcessing" className="lg:col-span-2"><p className="text-sm">{t("setupAudioProcessingHint")}</p></SetupRequirement>}
              {!beat && availableAudioAssets.length > 0 && (
                <div className="lg:col-span-2 rounded-xl border border-brand-100 bg-brand-50/50 p-4 dark:border-brand-900 dark:bg-brand-950/20">
                  <Label htmlFor="editor-existing-audio">
                    {t("selectExistingAudio")}
                  </Label>
                  <select
                    id="editor-existing-audio"
                    value={selectedAudioAssetId ?? ""}
                    onChange={(event) =>
                      selectExistingAudio(event.target.value)
                    }
                    className="mt-2 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    <option value="">{t("uploadNewAudio")}</option>
                    {availableAudioAssets
                      .filter((asset) => asset.status === "READY")
                      .map((asset) => (
                        <option key={asset.id} value={asset.id}>
                          {asset.originalName} · {formatBytes(asset.sizeBytes)}
                        </option>
                      ))}
                  </select>
                  {selectedAudioAssetId && (
                    <p className="mt-2 text-xs text-brand-800 dark:text-brand-200">
                      {t("audioLinked")}:{" "}
                      {
                        availableAudioAssets.find(
                          (asset) => asset.id === selectedAudioAssetId,
                        )?.originalName
                      }
                    </p>
                  )}
                </div>
              )}
              <SetupRequirement requirement="beatAudio" pending={guided && !audioFile && !selectedAudioAssetId && !beat}>
              <FilePicker
                label={t("setupBeatAudioLabel")}
                file={audioFile}
                existingName={
                  availableAudioAssets.find(
                    (asset) => asset.id === selectedAudioAssetId,
                  )?.originalName ?? beat?.audio.originalName
                }
                existingSize={
                  availableAudioAssets.find(
                    (asset) => asset.id === selectedAudioAssetId,
                  )?.sizeBytes ?? beat?.audio.sizeBytes
                }
                inputRef={audioInput}
                accept={AUDIO_ACCEPT}
                helper={t("setupBeatAudioHint")}
                icon={<FileAudio className="text-brand-600" size={25} />}
                onPick={(file) => chooseFile(file, "audio")}
              />
              </SetupRequirement>
              <FilePicker
                label="Portada (opcional)"
                file={coverFile}
                existingName={beat?.cover?.originalName}
                inputRef={coverInput}
                accept={IMAGE_ACCEPT}
                helper="JPG, PNG o WEBP · máximo 10 MB"
                icon={<ImagePlus className="text-brand-600" size={25} />}
                onPick={(file) => chooseFile(file, "image")}
              />
              <div className="rounded-xl border border-brand-100 bg-brand-50/60 p-4 text-sm text-brand-800 dark:border-brand-900 dark:bg-brand-950/30 dark:text-brand-200">
                <Info className="mb-2" size={18} />
                <p>
                  {beat
                    ? "Si elegís un archivo nuevo reemplazará el actual. Si no, se conserva el archivo existente."
                    : "El audio y la portada se suben de forma privada a Cloudflare R2."}
                </p>
              </div>
            </div>
          )}
          {tab === "licenses" && (
            <div className="space-y-5">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950/40">
                <Label htmlFor="editor-license-preset">
                  {t("useLicensePreset")}
                </Label>
                <select
                  id="editor-license-preset"
                  value={presetId}
                  onChange={(event) => selectPreset(event.target.value)}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="">{t("manualConfiguration")}</option>
                  {presets.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.name}
                      {preset.isDefault ? " · predeterminado" : ""}
                    </option>
                  ))}
                </select>
                <p className="mt-2 text-xs text-slate-500">
                  {t("presetIndependentHint")}
                </p>
              </div>
              <SetupRequirement requirement="enableLicense" pending={guided && !licenses.some((license) => license.enabled)}>
              <p className="mb-3 text-sm text-slate-500">{t("setupLicenseHint")}</p>
              <div className="grid gap-3 xl:grid-cols-2">
                {licenses.map((license, index) => (
                  <LicenseEditor
                    key={license.type}
                    license={license}
                    onChange={(patch) => updateLicense(index, patch)}
                  />
                ))}
              </div>
              </SetupRequirement>
            </div>
          )}
        </div>
        <div className="flex flex-col-reverse gap-3 border-t border-slate-200 px-6 py-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            {isSaving ? (
              <>
                <Loader2 className="animate-spin text-brand-600" size={16} />
                <span className="text-xs text-slate-500">
                  {t("uploadingAndSaving")} {progress}%
                </span>
              </>
            ) : (
              <span className="text-xs text-slate-400">
                {t("editPricesLater")}
              </span>
            )}
          </div>
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={isSaving}
            >
              {t("cancel")}
            </Button>
            <SetupRequirement requirement={setup.pending("saveBeat") ? "saveBeat" : "saveLicense"} pending={guided}>
            <Button
              type="button"
              variant="outline"
              onClick={() => save("DRAFT")}
              disabled={isSaving}
            >
              <Save size={16} />
              {t("saveDraft")}
            </Button>
            </SetupRequirement>
            <SetupRequirement requirement="publishBeat" pending={guided}>
            <Button
              type="button"
              onClick={() => save("PUBLISHED")}
              disabled={isSaving}
            >
              <Send size={16} />
              {scheduleEnabled
                ? t("schedulePublication")
                : beat?.status === "PUBLISHED"
                  ? t("savePublication")
                  : t("publishBeat")}
            </Button>
            </SetupRequirement>
          </div>
        </div>
      </div>
    </div>
  );
  return createPortal(modal, document.body);
}

function FilePicker({
  label,
  file,
  existingName,
  existingSize,
  inputRef,
  accept,
  helper,
  icon,
  onPick,
}: {
  label: string;
  file: File | null;
  existingName?: string;
  existingSize?: number;
  inputRef: RefObject<HTMLInputElement | null>;
  accept: string;
  helper: string;
  icon: ReactNode;
  onPick: (file?: File) => void;
}) {
  const { t } = useLanguage();
  return (
    <Card>
      <CardContent className="p-5">
        <Label>{label}</Label>
        <input
          ref={inputRef}
          className="hidden"
          type="file"
          accept={accept}
          onChange={(event) => onPick(event.target.files?.[0])}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="mt-2 flex w-full items-center gap-4 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 p-5 text-left hover:border-brand-400 dark:border-slate-700 dark:bg-slate-950/50"
        >
          {icon}
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
              {file?.name ?? existingName ?? t("chooseFile")}
            </span>
            <span className="mt-1 block text-xs text-slate-500">
              {file
                ? formatBytes(file.size)
                : existingSize
                  ? `${formatBytes(existingSize)} · ${t("currentFile")}`
                  : helper}
            </span>
          </span>
        </button>
      </CardContent>
    </Card>
  );
}

function LicenseEditor({
  license,
  onChange,
}: {
  license: LicenseDraft;
  onChange: (patch: Partial<LicenseDraft>) => void;
}) {
  const { t } = useLanguage();
  return (
    <div
      className={`rounded-xl border p-4 ${license.enabled ? "border-brand-200 bg-brand-50/30 dark:border-brand-900 dark:bg-brand-950/20" : "border-slate-200 dark:border-slate-700"}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            {license.name}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {license.exclusive ? t("exclusiveSale") : t("nonExclusive")}
          </p>
        </div>
        <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            checked={license.enabled}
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
            value={license.name}
            onChange={(event) => onChange({ name: event.target.value })}
          />
        </div>
        <div>
          <Label>{t("priceUsd")}</Label>
          <Input
            type="number"
            min="0"
            step="0.01"
            value={(license.priceCents / 100).toFixed(2)}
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
            value={license.deliveryFormat}
            onChange={(event) =>
              onChange({ deliveryFormat: event.target.value })
            }
          />
        </div>
        <div>
          <Label>{t("streams")}</Label>
          <Input
            value={license.maxStreams}
            onChange={(event) => onChange({ maxStreams: event.target.value })}
            placeholder={t("unlimited")}
          />
        </div>
        <div>
          <Label>{t("downloads")}</Label>
          <Input
            value={license.maxDownloads}
            onChange={(event) => onChange({ maxDownloads: event.target.value })}
            placeholder={t("unlimited")}
          />
        </div>
        <div>
          <Label>{t("videos")}</Label>
          <Input
            value={license.maxVideos}
            onChange={(event) => onChange({ maxVideos: event.target.value })}
            placeholder={t("unlimited")}
          />
        </div>
        <div className="sm:col-span-2">
          <Label>{t("licenseTerms")}</Label>
          <textarea
            value={license.terms ?? ""}
            onChange={(event) => onChange({ terms: event.target.value })}
            placeholder={t("licenseTermsPlaceholder")}
            className="mt-1 min-h-24 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
          <label className="mt-3 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={license.requiresCredit ?? true}
              onChange={(event) => onChange({ requiresCredit: event.target.checked })}
              className="h-4 w-4 accent-brand-600"
            />
            {t("requiresCredit")}
          </label>
        </div>
        <div>
          <Label>{t("contractVersion")}</Label>
          <Input
            value={license.contractVersion ?? "1.0"}
            onChange={(event) => onChange({ contractVersion: event.target.value })}
            placeholder={t("contractVersionExample")}
          />
        </div>
        <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <input type="checkbox" checked={license.includesStems ?? false} onChange={(event) => onChange({ includesStems: event.target.checked })} className="h-4 w-4 accent-brand-600" />
          {t("includesStems")}
        </label>
      </div>
    </div>
  );
}
