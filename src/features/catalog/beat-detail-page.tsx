import { Link, useNavigate, useParams } from "react-router-dom";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Download,
  FileAudio,
  Heart,
  ImageOff,
  KeyRound,
  Music2,
  ShieldCheck,
  Tag,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getApiErrorMessage } from "@/lib/auth";
import {
  attachBeatFile,
  getAudioAssetItems,
  getBeat,
  getBeatFiles,
  type Beat,
  type BeatLicense,
} from "./catalog-api";
import { useLanguage } from "@/providers/language-provider";

function formatDate(value: string | null, language = "es-AR"): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat(language === "es" ? "es-AR" : language, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatPrice(cents: number): string {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
  }).format(cents / 100);
}

function formatBytes(bytes: number): string {
  return bytes < 1024 * 1024
    ? `${(bytes / 1024).toFixed(1)} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function statusLabel(beat: Beat, t: (key: string) => string): string {
  if (
    beat.status === "PUBLISHED" &&
    beat.scheduledAt &&
    new Date(beat.scheduledAt) > new Date()
  )
    return t("scheduled");
  if (beat.status === "PUBLISHED") return t("published");
  if (beat.status === "ARCHIVED") return t("archived");
  return t("draft");
}

function statusClass(beat: Beat): string {
  if (
    beat.status === "PUBLISHED" &&
    beat.scheduledAt &&
    new Date(beat.scheduledAt) > new Date()
  )
    return "bg-blue-100 text-blue-700";
  if (beat.status === "PUBLISHED") return "bg-emerald-100 text-emerald-700";
  if (beat.status === "ARCHIVED") return "bg-slate-200 text-slate-600";
  return "bg-amber-100 text-amber-700";
}

function limitLabel(value: number | null): string {
  return value === null ? "Ilimitado" : value.toLocaleString("es-AR");
}

export function BeatDetailPage() {
  const { t, language } = useLanguage();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["beat", id],
    queryFn: () => getBeat(id!),
    enabled: Boolean(id),
  });
  const filesQuery = useQuery({
    queryKey: ["beat-files", id],
    queryFn: () => getBeatFiles(id!),
    enabled: Boolean(id),
  });
  const assetsQuery = useQuery({
    queryKey: ["audio-assets", "items"],
    queryFn: () => getAudioAssetItems(1, 50),
  });
  const [fileRole, setFileRole] = useState<
    "STEMS" | "MIDI" | "LICENSE" | "OTHER"
  >("STEMS");
  const [assetId, setAssetId] = useState("");
  const attachMutation = useMutation({
    mutationFn: () => attachBeatFile(id!, { assetId, role: fileRole }),
    onSuccess: () => {
      setAssetId("");
      void queryClient.invalidateQueries({ queryKey: ["beat-files", id] });
    },
  });

  if (query.isLoading)
    return (
      <div className="py-16 text-center text-sm text-slate-500">
        {t("loadingDetail")}
      </div>
    );
  if (query.isError || !query.data)
    return (
      <div className="space-y-5">
        <Button variant="ghost" onClick={() => navigate("/catalog")}>
          <ArrowLeft size={16} /> {t("backToCatalog")}
        </Button>
        <Card>
          <CardContent className="py-16 text-center">
            <p className="font-semibold text-slate-800 dark:text-white">
              {t("loadDetailError")}
            </p>
            <p className="mt-2 text-sm text-slate-500">
              {getApiErrorMessage(query.error)}
            </p>
          </CardContent>
        </Card>
      </div>
    );

  const beat = query.data;
  const scheduled =
    beat.status === "PUBLISHED" &&
    Boolean(beat.scheduledAt && new Date(beat.scheduledAt) > new Date());
  return (
    <div className="space-y-6">
      {beat.exclusiveSoldAt && (
        <Card className="border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/20">
          <CardContent className="flex flex-col gap-1 p-4">
            <p className="font-semibold text-amber-900 dark:text-amber-200">
              {t("exclusiveLockedTitle")}
            </p>
            <p className="text-sm text-amber-800 dark:text-amber-300">
              {t("exclusiveLockedDescription")}
            </p>
          </CardContent>
        </Card>
      )}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Button variant="ghost" onClick={() => navigate("/catalog")}>
          <ArrowLeft size={16} /> {t("backToCatalog")}
        </Button>
      </div>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(300px,.65fr)]">
        <Card className="overflow-hidden">
          <div className="grid md:grid-cols-[260px_minmax(0,1fr)]">
            <div className="relative aspect-square overflow-hidden bg-slate-100 dark:bg-slate-800 md:aspect-auto md:min-h-[280px]">
              {beat.cover ? (
                <img
                  src={beat.cover.imageUrl}
                  alt={`${t("cover")} de ${beat.title}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full min-h-[220px] items-center justify-center bg-brand-50 text-brand-600 dark:bg-brand-950/30">
                  <ImageOff size={42} />
                </div>
              )}
            </div>
            <div className="flex flex-col justify-between p-6 md:p-8">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className={statusClass(beat)}>
                    {statusLabel(beat, t)}
                  </Badge>
                  {beat.freeDownloadEnabled && (
                    <Badge className="bg-brand-50 text-brand-700">
                      <Download size={13} /> {t("downloadFree")}
                    </Badge>
                  )}
                </div>
                <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                  {beat.title}
                </h1>
                <p className="mt-3 max-w-2xl whitespace-pre-wrap text-sm leading-6 text-slate-600 dark:text-slate-300">
                  {beat.description || t("noDescriptionBeat")}
                </p>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-5 text-sm text-slate-500">
                <span className="inline-flex items-center gap-2">
                  <Heart
                    size={16}
                    className="text-pink-600"
                    fill="currentColor"
                  />{" "}
                  {beat.likeCount} likes
                </span>
                <span className="inline-flex items-center gap-2">
                  <FileAudio size={16} /> {beat.audio.originalName} ·{" "}
                  {formatBytes(beat.audio.sizeBytes)}
                </span>
              </div>
            </div>
          </div>
          <div className="border-t border-slate-200 p-5 dark:border-slate-700">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              {t("audioPreview")}
            </p>
            <audio
              className="h-10 w-full"
              controls
              preload="metadata"
              src={beat.audio.audioUrl}
            >
              {t(
                "audioUnsupported",
                "Your browser does not support audio playback.",
              )}
            </audio>
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("publicationSummary")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <InfoRow
              icon={<CalendarClock size={17} />}
              label={t("created")}
              value={formatDate(beat.createdAt, language)}
            />
            <InfoRow
              icon={<Clock3 size={17} />}
              label={t("lastUpdated")}
              value={formatDate(beat.updatedAt, language)}
            />
            <InfoRow
              icon={<ShieldCheck size={17} />}
              label={t("statusLabel")}
              value={statusLabel(beat, t)}
            />
            {scheduled && (
              <InfoRow
                icon={<CalendarClock size={17} />}
                label={t("publicationDate")}
                value={formatDate(beat.scheduledAt, language)}
              />
            )}
            <InfoRow
              icon={<Download size={17} />}
              label={t("downloadMode")}
              value={
                beat.freeDownloadEnabled
                  ? beat.freeDownloadMode === "COMMERCIAL"
                    ? t("freeCommercial")
                    : t("practiceOnly")
                  : t("notEnabled")
              }
            />
            {beat.freeDownloadEnabled && beat.freeDownloadLicense && (
              <InfoRow
                icon={<ShieldCheck size={17} />}
                label={t("freeLicense")}
                value={beat.freeDownloadLicense.name}
              />
            )}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("musicInfo")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <InfoCell label={t("genre", "Genre")} value={beat.genre || "—"} />
              <InfoCell label="Mood" value={beat.mood || "—"} />
              <InfoCell label="BPM" value={beat.bpm ? String(beat.bpm) : "—"} />
              <InfoCell
                label={t("key", "Key")}
                value={beat.musicalKey || "—"}
              />
              <InfoCell
                label={t("format", "Format")}
                value={beat.audio.extension.toUpperCase()}
              />
              <InfoCell
                label={t("size", "Size")}
                value={formatBytes(beat.audio.sizeBytes)}
              />
            </div>
            {beat.tags.length > 0 && (
              <div className="mt-6">
                <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <Tag size={14} /> {t("tags", "Tags")}
                </p>
                <div className="flex flex-wrap gap-2">
                  {beat.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t("associatedFiles")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <FileRow
              icon={<FileAudio size={18} />}
              label={t("mainAudio")}
              value={`${beat.audio.originalName} · ${beat.audio.extension.toUpperCase()} · ${formatBytes(beat.audio.sizeBytes)}`}
            />
            <FileRow
              icon={<ImageOff size={18} />}
              label={t("cover")}
              value={beat.cover?.originalName || t("noCover")}
            />
            {filesQuery.data?.map((file) => (
              <FileRow
                key={file.id}
                icon={<Download size={18} />}
                label={file.label || file.role}
                value={`${file.asset.originalName} · ${formatBytes(file.asset.sizeBytes)}`}
              />
            ))}
            <div className="mt-4 rounded-xl border border-dashed border-brand-300 bg-brand-50/30 p-4 dark:border-brand-700 dark:bg-brand-500/5">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Agregar archivo de entrega
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-[140px_minmax(0,1fr)_auto]">
                <select
                  value={fileRole}
                  onChange={(event) => {
                    const next = event.target.value as typeof fileRole;
                    setFileRole(next);
                    setAssetId("");
                  }}
                  className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="STEMS">Stems</option>
                  <option value="MIDI">MIDI</option>
                  <option value="LICENSE">Licencia PDF</option>
                  <option value="OTHER">Otro</option>
                </select>
                <select
                  value={assetId}
                  onChange={(event) => setAssetId(event.target.value)}
                  className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="">Elegí un archivo</option>
                  {(assetsQuery.data ?? [])
                    .filter(
                      (asset) =>
                        asset.status === "READY" &&
                        (fileRole === "STEMS"
                          ? asset.kind === "STEMS"
                          : fileRole === "MIDI"
                            ? asset.kind === "MIDI"
                            : fileRole === "LICENSE"
                              ? asset.kind === "DOCUMENT"
                              : ["STEMS", "MIDI", "DOCUMENT"].includes(
                                  asset.kind,
                                )),
                    )
                    .map((asset) => (
                      <option key={asset.id} value={asset.id}>
                        {asset.originalName}
                      </option>
                    ))}
                </select>
                <Button
                  type="button"
                  disabled={!assetId || attachMutation.isPending}
                  onClick={() => attachMutation.mutate()}
                >
                  {attachMutation.isPending ? "Guardando…" : "Asociar"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <div>
              <CardTitle>{t("licensesAndPrices")}</CardTitle>
              <p className="mt-1 text-xs text-slate-500">
                {t("licenseConfigHint")}
              </p>
            </div>
            <KeyRound className="text-brand-600" size={21} />
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 xl:grid-cols-2">
            {beat.licenses.map((license) => (
              <LicenseDetail
                key={license.id ?? license.type}
                license={license}
              />
            ))}
          </div>
          {beat.licenses.length === 0 && (
            <p className="py-8 text-center text-sm text-slate-500">
              {t("noLicenses")}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 text-brand-600">{icon}</span>
      <div>
        <p className="text-xs text-slate-400">{label}</p>
        <p className="mt-0.5 font-medium text-slate-800 dark:text-slate-100">
          {value}
        </p>
      </div>
    </div>
  );
}
function InfoCell({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-slate-400">{label}</p>
      <p className="mt-1 font-semibold text-slate-800 dark:text-slate-100">
        {value}
      </p>
    </div>
  );
}
function FileRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-500/10">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-xs text-slate-400">{label}</p>
        <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">
          {value}
        </p>
      </div>
    </div>
  );
}
function LicenseDetail({ license }: { license: BeatLicense }) {
  const { t } = useLanguage();
  return (
    <div
      className={`rounded-2xl border p-5 ${license.enabled ? "border-slate-200 dark:border-slate-700" : "border-dashed border-slate-300 opacity-60 dark:border-slate-700"}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-slate-900 dark:text-white">
              {license.name}
            </h3>
            {license.enabled ? (
              <Badge className="bg-emerald-100 text-emerald-700">
                <CheckCircle2 size={13} /> {t("activeLabel")}
              </Badge>
            ) : (
              <Badge className="bg-slate-100 text-slate-500">
                {t("inactiveLabel")}
              </Badge>
            )}
            {license.exclusive && (
              <Badge className="bg-coral-100 text-coral-700">
                {t("exclusiveLabel")}
              </Badge>
            )}
          </div>
          <p className="mt-2 text-2xl font-bold text-brand-700 dark:text-brand-400">
            {formatPrice(license.priceCents)}
          </p>
        </div>
        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {license.type}
        </span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-200 pt-4 text-xs dark:border-slate-700 sm:grid-cols-4">
        <InfoCell label={t("delivery")} value={license.deliveryFormat} />
        <InfoCell
          label={t("maxStreams")}
          value={limitLabel(license.maxStreams)}
        />
        <InfoCell
          label={t("maxDownloads")}
          value={limitLabel(license.maxDownloads)}
        />
        <InfoCell
          label={t("maxVideos")}
          value={limitLabel(license.maxVideos)}
        />
      </div>
      <p className="mt-4 text-xs text-slate-500">
        {license.commercialUse ? t("commercialAllowed") : t("nonCommercial")}
      </p>
      <p className="mt-2 text-xs text-slate-400">
        {t("licenseVersionLabel")} {license.version ?? 1} ·{" "}
        {t("contractVersionLabel")}{" "}
        {license.contractVersion ?? t("contractVersionExample")}
      </p>
    </div>
  );
}
