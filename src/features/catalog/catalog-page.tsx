import { useSearchParams } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AudioLines,
  Disc3,
  Edit3,
  FileAudio,
  Heart,
  ImagePlus,
  Loader2,
  Music2,
  PauseCircle,
  Plus,
  Send,
  Tag,
  Trash2,
  UploadCloud,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { apiClient } from "@/lib/api-client";
import { getApiErrorMessage } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BeatEditorModal } from "./beat-editor-modal";
import {
  createBeat,
  getAudioAssets,
  getBeats,
  getBeat,
  uploadAudioAsset,
  uploadFileAsset,
  isAudioNotPlayableError,
  updateBeatStatus,
  type AudioAsset,
  type Beat,
  type BeatLicense,
} from "./catalog-api";
import { getProducerSubscription } from "../settings/subscription-api";
import { useAuthStore } from "@/stores/auth-store";
import { useLanguage } from "@/providers/language-provider";
import { SetupRequirement } from "@/features/dashboard/setup-requirement";
import { useProducerSetup } from "@/features/dashboard/use-producer-setup";
import { PaginationControls } from "@/components/shared/pagination-controls";

const ACCEPTED_AUDIO_EXTENSIONS = ["mp3", "wav", "flac", "m4a"];
const ACCEPTED_IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "webp"];
const MAX_AUDIO_SIZE = 500 * 1024 * 1024;
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const DEFAULT_PAGE_SIZE = 5;

type LicenseDraft = Omit<
  BeatLicense,
  "id" | "maxStreams" | "maxDownloads" | "maxVideos"
> & { maxStreams: string; maxDownloads: string; maxVideos: string };
const LICENSE_PRESETS: LicenseDraft[] = [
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

function formatBytes(bytes: number, language: string): string {
  const kilo = bytes < 1024 * 1024;
  return new Intl.NumberFormat(language, { style: "unit", unit: kilo ? "kilobyte" : "megabyte", maximumFractionDigits: 1 }).format(bytes / (kilo ? 1024 : 1024 * 1024));
}
function formatDate(value: string, language: string): string {
  return new Intl.DateTimeFormat(language, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
function parseLimit(value: string): number | null {
  const parsed = Number(value);
  return value.trim() && Number.isFinite(parsed) ? parsed : null;
}

export function CatalogPage() {
  const { t, language } = useLanguage();
  const inputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const [beatsPage, setBeatsPage] = useState(1);
  const [assetsPage, setAssetsPage] = useState(1);
  const [beatsPageSize, setBeatsPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [assetsPageSize, setAssetsPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [searchParams, setSearchParams] = useSearchParams();
  const [showBeatForm, setShowBeatForm] = useState(searchParams.get("create") === "1");
  const [createFromAsset, setCreateFromAsset] = useState<AudioAsset | null>(
    null,
  );
  const [editingBeat, setEditingBeat] = useState<Beat | null>(null);
  const requestedBeatId = searchParams.get("edit");
  const requestedTab = searchParams.get("tab");
  const requestedBeat = useQuery({
    queryKey: ["beat", requestedBeatId], queryFn: () => getBeat(requestedBeatId!),
    enabled: Boolean(requestedBeatId) && user?.role === "producer",
  });
  useEffect(() => {
    if (requestedBeatId && requestedBeat.data && !requestedBeat.isFetching) setEditingBeat(requestedBeat.data);
  }, [requestedBeatId, requestedBeat.data, requestedBeat.isFetching]);
  useEffect(() => {
    if (searchParams.get("create") === "1") setShowBeatForm(true);
  }, [searchParams]);
  function clearSetupNavigation() {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      for (const key of ["edit", "create", "tab", "setup"]) next.delete(key);
      return next;
    }, { replace: true });
  }
  const { data: assetsResponse, isLoading: loadingAssets } = useQuery({
    queryKey: ["audio-assets", assetsPage, assetsPageSize],
    queryFn: () => getAudioAssets(assetsPage, assetsPageSize),
  });
  const { data: beatsResponse, isLoading: loadingBeats } = useQuery({
    queryKey: ["beats", beatsPage, beatsPageSize],
    queryFn: () => getBeats(beatsPage, beatsPageSize),
  });
  const assets = assetsResponse?.items ?? [];
  const beats = beatsResponse?.items ?? [];
  const subscriptionQuery = useQuery({
    queryKey: ["producer-subscription"],
    queryFn: getProducerSubscription,
    enabled: user?.role === "producer",
  });
  const uploadMutation = useMutation({
    mutationFn: (file: File) => uploadAudioAsset(file, setProgress),
    onSuccess: () => {
      setSelectedFile(null);
      setProgress(0);
      toast.success(t("uploadedSuccessfully"));
      queryClient.invalidateQueries({ queryKey: ["audio-assets"] });
      if (inputRef.current) inputRef.current.value = "";
    },
    onError: (uploadError) => {
      setProgress(0);
      toast.error(isAudioNotPlayableError(uploadError) ? t("audioNotPlayable") : getApiErrorMessage(uploadError));
    },
  });
  const deleteMutation = useMutation({
    mutationFn: (assetId: string) => apiClient.delete(`/files/${assetId}`),
    onSuccess: () => {
      toast.success(t("deleteFileSuccess"));
      queryClient.invalidateQueries({ queryKey: ["audio-assets"] });
    },
    onError: (deleteError) => toast.error(getApiErrorMessage(deleteError)),
  });
  const publishMutation = useMutation({
    mutationFn: (beatId: string) => updateBeatStatus(beatId, "PUBLISHED"),
    onSuccess: () => {
      toast.success(t("publishBeatSuccess"));
      queryClient.invalidateQueries({ queryKey: ["beats"] });
      void queryClient.invalidateQueries({ queryKey: ["producer-setup"] });
    },
    onError: (publishError) => toast.error(getApiErrorMessage(publishError)),
  });

  function handleFileChange(file?: File) {
    if (!file) return;
    const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!ACCEPTED_AUDIO_EXTENSIONS.includes(extension)) {
      toast.error(t("invalidAudioFormat"));
      return;
    }
    if (file.size > MAX_AUDIO_SIZE) {
      toast.error(t("fileTooLarge"));
      return;
    }
    setSelectedFile(file);
  }
  function uploadSelectedFile() {
    if (!selectedFile || uploadMutation.isPending) return;
    setProgress(5);
    uploadMutation.mutate(selectedFile);
  }
  function handleBeatSaved(
    status: "DRAFT" | "PUBLISHED",
    editing: boolean,
    scheduledAt: string | null,
  ) {
    setShowBeatForm(false);
    setEditingBeat(null);
    clearSetupNavigation();
    toast.success(
      scheduledAt
        ? t("scheduledBeat").replace("{date}", formatDate(scheduledAt, language))
        : editing
          ? t("beatUpdated")
          : status === "PUBLISHED"
            ? t("beatPublished")
            : t("beatDraftSaved"),
    );
    queryClient.invalidateQueries({ queryKey: ["beats"] });
    queryClient.invalidateQueries({ queryKey: ["audio-assets"] });
    queryClient.invalidateQueries({ queryKey: ["producer-subscription"] });
    void queryClient.invalidateQueries({ queryKey: ["producer-setup"] });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t("catalog")}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {t("catalogDescription")}
          </p>
        </div>
        <SetupRequirement requirement="saveBeat">
        <Button
          type="button"
          disabled={
            user?.role === "producer" &&
            subscriptionQuery.data !== undefined &&
            !subscriptionQuery.data.canUpload
          }
          onClick={() => {
            setShowBeatForm(true);
            setCreateFromAsset(null);
          }}
        >
          <Plus size={17} /> {t("uploadBeat")}
        </Button>
        </SetupRequirement>
      </div>
      {user?.role === "producer" && subscriptionQuery.data && (
        <div
          className={`flex flex-col gap-3 rounded-xl border p-4 text-sm sm:flex-row sm:items-center sm:justify-between ${subscriptionQuery.data.canUpload ? "border-brand-200 bg-brand-50/50 dark:border-brand-900 dark:bg-brand-950/20" : "border-coral-200 bg-coral-50/50 dark:border-coral-900 dark:bg-coral-950/20"}`}
        >
          <div>
            <p className="font-semibold text-slate-800 dark:text-white">
              {subscriptionQuery.data.isFree
                ? t("freePassActive",)
                : subscriptionQuery.data.isPaid
                  ? t("monthlyPlanActive")
                  : subscriptionQuery.data.isTrial
                    ? `${t("freeTrial")} : ${subscriptionQuery.data.beatCount} / ${subscriptionQuery.data.beatLimit} ${t("usedBeats")}`
                    : t("freeTrialEnded",)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {subscriptionQuery.data.isFree
                ? `${t("freeAccessBeatUsage").replace("{used}", new Intl.NumberFormat(language).format(subscriptionQuery.data.beatCount)).replace("{limit}", new Intl.NumberFormat(language).format(subscriptionQuery.data.beatLimit ?? 20))} ${t("freeUntil")} ${new Intl.DateTimeFormat(language).format(new Date(subscriptionQuery.data.freeAccessEndsAt ?? ""))}.`
                : subscriptionQuery.data.isPaid
                  ? t("unlimitedUpload")
                  : subscriptionQuery.data.canUpload
                    ? t("trialRemainingBeats").replace("{count}", new Intl.NumberFormat(language).format(Math.max(0, (subscriptionQuery.data.beatLimit ?? 10) - subscriptionQuery.data.beatCount)))
                    : t(
                        "activatePlanHint",
                       )}
            </p>
          </div>
          {!subscriptionQuery.data.isPaid && !subscriptionQuery.data.canUpload && (
            <Button
              type="button"
              size="sm"
              onClick={() => {
                window.open(
                  `${import.meta.env.VITE_PUBLIC_APP_URL || "http://localhost:3000"}/subscribe`,
                  "_blank",
                  "noopener,noreferrer",
                );
              }}
            >
              <Zap size={15} />
              {t("activatePlan")}
            </Button>
          )}
        </div>
      )}
      {user?.role === "producer" && subscriptionQuery.data?.inactivityWarning && (
        <div role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
          <p className="font-semibold">{t("inactivityWarningTitle")}</p>
          <p className="mt-1">{t("inactivityWarningMessage").replace("{days}", new Intl.NumberFormat(language).format(subscriptionQuery.data.inactivityDaysLeft))}</p>
        </div>
      )}

      {(showBeatForm || editingBeat || createFromAsset) && (
        <BeatEditorModal
          key={`${editingBeat?.id ?? "new"}-${requestedTab ?? "details"}`}
          initialTab={requestedTab === "files" || requestedTab === "licenses" ? requestedTab : "details"}
          beat={editingBeat ?? undefined}
          audioAssets={assets}
          initialAudioAsset={createFromAsset ?? undefined}
          onCancel={() => {
            setShowBeatForm(false);
            setEditingBeat(null);
            setCreateFromAsset(null);
            clearSetupNavigation();
          }}
          onSaved={handleBeatSaved}
        />
      )}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>{t("myBeats")}</CardTitle>
            <p className="mt-1 text-xs text-slate-500">{t("draftsOnlyYou")}</p>
          </div>
          <Disc3 className="text-brand-600" size={21} />
        </CardHeader>
        <CardContent>
          {loadingBeats ? (
            <p className="py-8 text-center text-sm text-slate-500">
              {t("loading")}
            </p>
          ) : beats.length === 0 ? (
            <div className="py-10 text-center">
              <Disc3 className="mx-auto text-slate-300" size={30} />
              <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">
                {t("noBeatsYet")}
              </p>
              <p className="mt-1 text-xs text-slate-500">{t("uploadBeat")}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {beats.map((beat) => (
                <BeatRow
                  key={beat.id}
                  beat={beat}
                  onPublish={() => publishMutation.mutate(beat.id)}
                  onEdit={() => setEditingBeat(beat)}
                  publishing={
                    publishMutation.isPending &&
                    publishMutation.variables === beat.id
                  }
                />
              ))}
            </div>
          )}
          {!loadingBeats && beatsResponse && (
            <PaginationControls
              page={beatsResponse.pagination.page}
              pageSize={beatsResponse.pagination.pageSize}
              total={beatsResponse.pagination.total}
              totalPages={beatsResponse.pagination.totalPages}
              language={language}
              t={t}
              onPageChange={setBeatsPage}
              onPageSizeChange={(size) => { setBeatsPageSize(size); setBeatsPage(1); }}
            />
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <div>
            <CardTitle>{t("audioLibrary")}</CardTitle>
            <p className="mt-1 text-xs text-slate-500">
              {t("audioLibraryDescription")}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {t("audioFormatsHint")}
            </p>
          </div>
          <AudioLines className="text-brand-600" size={21} />
        </CardHeader>
        <CardContent>
          <input
            ref={inputRef}
            className="hidden"
            type="file"
            accept=".mp3,.wav,.flac,.m4a,audio/mpeg,audio/wav,audio/flac,audio/mp4"
            onChange={(event) => handleFileChange(event.target.files?.[0])}
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 px-6 py-10 text-center transition hover:border-brand-400 hover:bg-brand-50/50 dark:border-slate-700 dark:bg-slate-950/50 dark:hover:border-brand-500"
          >
            <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10">
              <UploadCloud size={24} />
            </span>
            <span className="font-semibold text-slate-800 dark:text-slate-100">
              {t("uploadNewAudio")}
            </span>
            <span className="mt-1 text-sm text-slate-500">
              {t("dragAudio")}
            </span>
          </button>
          {selectedFile && (
            <div className="mt-4 flex flex-col gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-700">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  <FileAudio size={19} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {selectedFile.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatBytes(selectedFile.size, language)}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                onClick={uploadSelectedFile}
                disabled={uploadMutation.isPending}
              >
                {uploadMutation.isPending ? (
                  <>
                    <Loader2 className="animate-spin" size={16} />{" "}
                    {t("uploading")} {progress}%
                  </>
                ) : (
                  <>
                    <UploadCloud size={16} /> {t("uploadFile")}
                  </>
                )}
              </Button>
            </div>
          )}
          {uploadMutation.isPending && (
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-brand-600 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <div>
            <CardTitle>{t("audioFiles")}</CardTitle>
            <p className="mt-1 text-xs text-slate-500">
              {t("privateAudioHint")}
            </p>
          </div>
          <Music2 className="text-brand-600" size={21} />
        </CardHeader>
        <CardContent>
          {loadingAssets ? (
            <p className="py-8 text-center text-sm text-slate-500">
              {t("loadingFiles")}
            </p>
          ) : assets.length === 0 ? (
            <div className="py-10 text-center">
              <Music2 className="mx-auto text-slate-300" size={30} />
              <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">
                {t("noLooseAudio")}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {assets.map((asset) => (
                <AudioAssetRow
                  key={asset.id}
                  asset={asset}
                  linkedBeat={beats.find((beat) => beat.audio.id === asset.id)}
                  onCreateBeat={() => {
                    setShowBeatForm(false);
                    setEditingBeat(null);
                    setCreateFromAsset(asset);
                  }}
                  onDelete={() => deleteMutation.mutate(asset.id)}
                  deleting={
                    deleteMutation.isPending &&
                    deleteMutation.variables === asset.id
                  }
                />
              ))}
            </div>
          )}
          {!loadingAssets && assetsResponse && (
            <PaginationControls
              page={assetsResponse.pagination.page}
              pageSize={assetsResponse.pagination.pageSize}
              total={assetsResponse.pagination.total}
              totalPages={assetsResponse.pagination.totalPages}
              language={language}
              t={t}
              onPageChange={setAssetsPage}
              onPageSizeChange={(size) => { setAssetsPageSize(size); setAssetsPage(1); }}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// Legacy inline form kept for compatibility with older hot-reload sessions; the active flow uses BeatEditorModal.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function BeatUploadForm({
  onCancel,
  onCreated,
}: {
  onCancel: () => void;
  onCreated: (status: "DRAFT" | "PUBLISHED") => void;
}) {
  const { t, language } = useLanguage();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState("");
  const [genre, setGenre] = useState("");
  const [mood, setMood] = useState("");
  const [bpm, setBpm] = useState("");
  const [musicalKey, setMusicalKey] = useState("");
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [licenses, setLicenses] = useState(LICENSE_PRESETS);
  const [progress, setProgress] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const error = null;
  const audioInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  function chooseAudio(file?: File) {
    if (!file) return;
    const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!ACCEPTED_AUDIO_EXTENSIONS.includes(extension)) {
      toast.error(t("beatAudioFormatError"));
      return;
    }
    if (file.size > MAX_AUDIO_SIZE) {
      toast.error(t("beatAudioSizeError"));
      return;
    }
    setAudioFile(file);
  }
  function chooseCover(file?: File) {
    if (!file) return;
    const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!ACCEPTED_IMAGE_EXTENSIONS.includes(extension)) {
      toast.error(t("beatCoverFormatError"));
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      toast.error(t("beatCoverSizeError"));
      return;
    }
    setCoverFile(file);
  }
  function updateLicense(index: number, patch: Partial<LicenseDraft>) {
    setLicenses((current) =>
      current.map((license, itemIndex) =>
        itemIndex === index ? { ...license, ...patch } : license,
      ),
    );
  }
  async function save(status: "DRAFT" | "PUBLISHED") {
    if (!title.trim()) {
      toast.error(t("beatTitleRequired"));
      return;
    }
    if (!audioFile) {
      toast.error(t("beatAudioRequired"));
      return;
    }
    if (
      status === "PUBLISHED" &&
      !licenses.some((license) => license.enabled)
    ) {
      toast.error(t("beatLicenseRequired"));
      return;
    }
    setIsSaving(true);
    setProgress(5);
    try {
      const audio = await uploadFileAsset(audioFile, "AUDIO", (value) =>
        setProgress(Math.round(value * (coverFile ? 0.7 : 0.9))),
      );
      const cover = coverFile
        ? await uploadFileAsset(coverFile, "IMAGE", (value) =>
            setProgress(70 + Math.round(value * 0.3)),
          )
        : undefined;
      await createBeat({
        audioAssetId: audio.id,
        coverAssetId: cover?.id,
        title: title.trim(),
        description: description.trim() || undefined,
        tags: tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        genre: genre.trim() || undefined,
        mood: mood.trim() || undefined,
        bpm: bpm ? Number(bpm) : undefined,
        musicalKey: musicalKey.trim() || undefined,
        status,
        licenses: licenses.map((license) => ({
          ...license,
          maxStreams: parseLimit(license.maxStreams),
          maxDownloads: parseLimit(license.maxDownloads),
          maxVideos: parseLimit(license.maxVideos),
        })),
      });
      onCreated(status);
    } catch (saveError) {
      toast.error(isAudioNotPlayableError(saveError) ? t("audioNotPlayable") : getApiErrorMessage(saveError));
    } finally {
      setIsSaving(false);
      setProgress(0);
    }
  }
  return (
    <Card className="border-brand-200 dark:border-brand-900">
      <CardHeader>
        <div>
          <CardTitle>{t("newBeatTitle")}</CardTitle>
          <p className="mt-1 text-xs text-slate-500">
            {t("newBeatDescription")}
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
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-4">
            <div>
              <Label htmlFor="beat-title">{t("titleField")} *</Label>
              <Input
                id="beat-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder={t("beatTitleExample")}
              />
            </div>
            <div>
              <Label htmlFor="beat-description">{t("descriptionField")}</Label>
              <textarea
                id="beat-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                rows={4}
                placeholder={t("beatDescriptionPlaceholder")}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <div>
              <Label htmlFor="beat-tags">{t("tags")}</Label>
              <div className="relative">
                <Tag
                  className="absolute left-3 top-2.5 text-slate-400"
                  size={16}
                />
                <Input
                  id="beat-tags"
                  className="pl-9"
                  value={tags}
                  onChange={(event) => setTags(event.target.value)}
                  placeholder={t("tagsPlaceholder")}
                />
              </div>
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <Label>{t("beatAudio")} *</Label>
              <input
                ref={audioInputRef}
                className="hidden"
                type="file"
                accept=".mp3,.wav,.flac,.m4a,audio/mpeg,audio/wav,audio/flac,audio/mp4"
                onChange={(event) => chooseAudio(event.target.files?.[0])}
              />
              <button
                type="button"
                onClick={() => audioInputRef.current?.click()}
                className="flex w-full items-center gap-3 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 p-4 text-left hover:border-brand-400 dark:border-slate-700 dark:bg-slate-950/50"
              >
                <FileAudio className="shrink-0 text-brand-600" size={22} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {audioFile?.name ?? t("chooseAudio")}
                  </span>
                  <span className="text-xs text-slate-500">
                    {audioFile ? formatBytes(audioFile.size, language) : t("max500Mb")}
                  </span>
                </span>
              </button>
            </div>
            <div>
              <Label>{t("optionalCover")}</Label>
              <input
                ref={coverInputRef}
                className="hidden"
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                onChange={(event) => chooseCover(event.target.files?.[0])}
              />
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                className="flex w-full items-center gap-3 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 p-4 text-left hover:border-brand-400 dark:border-slate-700 dark:bg-slate-950/50"
              >
                {coverFile ? (
                  <img
                    src={URL.createObjectURL(coverFile)}
                    alt={t("coverPreview")}
                    className="h-12 w-12 rounded-lg object-cover"
                  />
                ) : (
                  <ImagePlus className="text-brand-600" size={22} />
                )}
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {coverFile?.name ?? t("addCover")}
                  </span>
                  <span className="text-xs text-slate-500">
                    {t("imageTypesMaxSize")}
                  </span>
                </span>
              </button>
            </div>
          </div>
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
            {t("searchData")}{" "}
            <span className="font-normal text-slate-500">{t("optionalParenthetical")}</span>
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <Label htmlFor="beat-genre">{t("genreField")}</Label>
              <Input
                id="beat-genre"
                value={genre}
                onChange={(event) => setGenre(event.target.value)}
                placeholder={t("genreExample")}
              />
            </div>
            <div>
              <Label htmlFor="beat-mood">{t("moodField")}</Label>
              <Input
                id="beat-mood"
                value={mood}
                onChange={(event) => setMood(event.target.value)}
                placeholder={t("moodExample")}
              />
            </div>
            <div>
              <Label htmlFor="beat-bpm">BPM</Label>
              <Input
                id="beat-bpm"
                type="number"
                min="1"
                max="300"
                value={bpm}
                onChange={(event) => setBpm(event.target.value)}
                placeholder={t("bpmExample")}
              />
            </div>
            <div>
              <Label htmlFor="beat-key">{t("keyField")}</Label>
              <Input
                id="beat-key"
                value={musicalKey}
                onChange={(event) => setMusicalKey(event.target.value)}
                placeholder={t("keyExample")}
              />
            </div>
          </div>
        </div>
        <div>
          <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                {t("licensesAndPrices")}
              </p>
              <p className="text-xs text-slate-500">
                {t("suggestedUsdPrices")}
              </p>
            </div>
            <p className="text-xs text-slate-400">
              {t("contractTermsHint")}
            </p>
          </div>
          <div className="grid gap-3 xl:grid-cols-2">
            {licenses.map((license, index) => (
              <LicenseEditor
                key={license.type}
                license={license}
                onChange={(patch) => updateLicense(index, patch)}
              />
            ))}
          </div>
        </div>
        {isSaving && (
          <div>
            <div className="mb-1 flex justify-between text-xs text-slate-500">
              <span>{t("savingBeatFiles")}</span>
              <span>{progress}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-brand-600 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end dark:border-slate-800">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isSaving}
          >
            {t("cancel")}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => save("DRAFT")}
            disabled={isSaving}
          >
            {isSaving ? (
              <Loader2 className="animate-spin" size={16} />
            ) : (
              <PauseCircle size={16} />
            )}
            {t("saveDraft")}
          </Button>
          <Button
            type="button"
            onClick={() => save("PUBLISHED")}
            disabled={isSaving}
          >
            <Send size={16} />
            {t("publishBeat")}
          </Button>
        </div>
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
            {license.exclusive
              ? t("exclusiveSale")
              : t("nonExclusiveSale")}
          </p>
        </div>
        <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            checked={license.enabled}
            onChange={(event) => onChange({ enabled: event.target.checked })}
            className="h-4 w-4 accent-brand-600"
          />
          {t("offerLicense")}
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
          <Label>{t("deliveryFormat")}</Label>
          <Input
            value={license.deliveryFormat}
            onChange={(event) =>
              onChange({ deliveryFormat: event.target.value })
            }
          />
        </div>
        <div>
          <Label>{t("maxStreams")}</Label>
          <Input
            value={license.maxStreams}
            onChange={(event) => onChange({ maxStreams: event.target.value })}
            placeholder={t("noLimit")}
          />
        </div>
        <div>
          <Label>{t("maxDownloads")}</Label>
          <Input
            value={license.maxDownloads}
            onChange={(event) => onChange({ maxDownloads: event.target.value })}
            placeholder={t("noLimit")}
          />
        </div>
        <div>
          <Label>{t("monetizedVideos")}</Label>
          <Input
            value={license.maxVideos}
            onChange={(event) => onChange({ maxVideos: event.target.value })}
            placeholder={t("noLimit")}
          />
        </div>
      </div>
    </div>
  );
}

function BeatRow({
  beat,
  onPublish,
  onEdit,
  publishing,
}: {
  beat: Beat;
  onPublish: () => void;
  onEdit: () => void;
  publishing: boolean;
}) {
  const { t, language } = useLanguage();
  const setup = useProducerSetup();
  const guided = setup.data?.beatId === beat.id;
  const isScheduled =
    beat.status === "PUBLISHED" &&
    beat.scheduledAt !== null &&
    new Date(beat.scheduledAt).getTime() > Date.now();
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
      <div className="flex min-w-0 gap-3">
        {beat.cover ? (
          <img
            src={beat.cover.imageUrl}
            alt=""
            className="h-14 w-14 shrink-0 rounded-lg object-cover"
          />
        ) : (
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-500/10">
            <Disc3 size={22} />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
              {beat.title}
            </p>
            <Badge
              className={
                isScheduled
                  ? "bg-blue-100 text-blue-700"
                  : beat.status === "PUBLISHED"
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-amber-100 text-amber-700"
              }
            >
              {isScheduled
                ? t("scheduled")
                : beat.status === "PUBLISHED"
                  ? t("published")
                  : t("draft")}
            </Badge>
          </div>
          <div className="mt-1 flex flex-wrap gap-2 text-xs text-slate-500">
            <span>{formatBytes(beat.audio.sizeBytes, language)}</span>
            <span>·</span>
            <span>{formatDate(beat.createdAt, language)}</span>
            {isScheduled && beat.scheduledAt && (
              <>
                <span>·</span>
                <span>
                  {t("publicationDate")}: {formatDate(beat.scheduledAt, language)}
                </span>
              </>
            )}
            {beat.genre && (
              <>
                <span>·</span>
                <span>{beat.genre}</span>
              </>
            )}
          </div>
          <div className="mt-2 flex items-center gap-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <Heart size={14} className="text-pink-600" fill="currentColor" />
              {beat.likeCount.toLocaleString(language)} {t("likes")}
            </span>
            {beat.freeDownloadEnabled && (
              <Badge className="bg-brand-50 text-brand-700">
                {beat.freeDownloadMode === "COMMERCIAL"
                  ? t("freeCommercial")
                  : t("practiceOnly")}
              </Badge>
            )}
          </div>
          {beat.tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {beat.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500 dark:bg-slate-800"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <audio
          className="h-9 w-full sm:max-w-sm"
          controls
          preload="none"
          src={beat.audio.audioUrl}
        >
          {t(
            "audioUnsupported",
           )}
        </audio>
        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <span className="text-xs text-slate-500">
            {beat.licenses.filter((license) => license.enabled).length}{" "}
            {t("licenses",)}
          </span>
          <Link
            to={`/catalog/${beat.id}`}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-white/10 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-white/10"
          >
            {t("viewDetails")}
          </Link>
          <SetupRequirement requirement="enableLicense" pending={guided}>
          <Button type="button" variant="outline" size="sm" onClick={onEdit}>
            <Edit3 size={15} />
            {t("edit",)}
          </Button>
          </SetupRequirement>
          {beat.status === "DRAFT" && (
            <SetupRequirement requirement="publishBeat" pending={guided}>
            <Button
              type="button"
              size="sm"
              onClick={onPublish}
              disabled={publishing}
            >
              {publishing ? (
                <Loader2 className="animate-spin" size={15} />
              ) : (
                <Send size={15} />
              )}
              {t("publish",)}
            </Button>
            </SetupRequirement>
          )}
        </div>
      </div>
    </div>
  );
}

function AudioAssetRow({
  asset,
  linkedBeat,
  onCreateBeat,
  onDelete,
  deleting,
}: {
  asset: AudioAsset;
  linkedBeat?: Beat;
  onCreateBeat: () => void;
  onDelete: () => void;
  deleting: boolean;
}) {
  const { t, language } = useLanguage();
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 lg:flex-row lg:items-center lg:justify-between dark:border-slate-700">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-500/10">
          <Music2 size={18} />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
            {asset.originalName}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <Badge className="bg-slate-100 uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {asset.extension}
            </Badge>
            <span>{formatBytes(asset.sizeBytes, language)}</span>
            <span>·</span>
            <span>{formatDate(asset.createdAt, language)}</span>
            {linkedBeat && (
              <Badge className="bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
                {t("audioLinked")}: {linkedBeat.title}
              </Badge>
            )}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-3 lg:min-w-[360px] lg:justify-end">
        {asset.audioUrl && (
          <audio
            className="h-9 w-full max-w-xs"
            controls
            preload="none"
            src={asset.audioUrl}
          >
            {t(
              "audioUnsupported",
             )}
          </audio>
        )}
        {!linkedBeat && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0 whitespace-nowrap"
            onClick={onCreateBeat}
          >
            <Plus size={15} /> {t("createBeatFromAudio")}
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`${t("deleteAction",)} ${asset.originalName}`}
          onClick={onDelete}
          disabled={deleting || Boolean(linkedBeat)}
        >
          <Trash2 size={17} />
        </Button>
      </div>
    </div>
  );
}
