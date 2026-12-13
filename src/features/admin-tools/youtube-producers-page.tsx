import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bookmark,
  ExternalLink,
  Loader2,
  Mail,
  Music2,
  X,
  Search,
  Share2,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { useLanguage } from "@/providers/language-provider";

import { useAuthStore } from "@/stores/auth-store";

import { YoutubeBeatDiscoveryPanel } from "./youtube-beat-discovery-panel";

import {
  getProducerProspects,
  updateProducerProspectStatus,
  type ProducerProspectStatus,
} from "./admin-tools-api";

interface SavedYoutubeProspect {
  id: string;
  name: string;
  youtubeChannelUrl: string | null;
  youtubeHandle: string | null;
}

function readSavedProspects(storageKey: string | null): SavedYoutubeProspect[] {
  if (!storageKey) return [];
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    if (!Array.isArray(value)) return [];
    return value.filter(
      (item): item is SavedYoutubeProspect =>
        Boolean(item) &&
        typeof item.id === "string" &&
        typeof item.name === "string" &&
        (typeof item.youtubeChannelUrl === "string" ||
          item.youtubeChannelUrl === null) &&
        (typeof item.youtubeHandle === "string" || item.youtubeHandle === null),
    );
  } catch {
    return [];
  }
}

function getYoutubeChannelUrl(
  youtubeChannelUrl: string | null,
  youtubeHandle: string | null,
): string | null {
  if (youtubeChannelUrl) return youtubeChannelUrl;
  if (!youtubeHandle) return null;
  const handle = youtubeHandle.startsWith("@")
    ? youtubeHandle
    : `@${youtubeHandle}`;
  return `https://www.youtube.com/${handle}`;
}

const editableStatuses: Array<Exclude<ProducerProspectStatus, "NO_RESPONSE">> =
  [
    "PENDING_REVIEW",
    "REVIEWING",
    "NO_CONTACT_DATA",
    "IN_NEGOTIATION",
    "REJECTED",
  ];
const statusKeys: Record<ProducerProspectStatus, string> = {
  PENDING_REVIEW: "prospectPendingReview",
  REVIEWING: "prospectReviewing",
  NO_CONTACT_DATA: "prospectNoContactData",
  IN_NEGOTIATION: "prospectNegotiation",
  REJECTED: "prospectRejected",
  NO_RESPONSE: "prospectNoResponse",
};

function hasSocialLinks(
  socialLinks: Record<string, unknown> | null,
  youtubeChannelUrl: string | null,
  youtubeHandle: string | null,
): boolean {
  return Boolean(
    youtubeChannelUrl ||
    youtubeHandle ||
    (socialLinks &&
      Object.values(socialLinks).some((value) =>
        typeof value === "string" ? Boolean(value.trim()) : Boolean(value),
      )),
  );
}

export function YoutubeProducersPage() {
  const { t, language } = useLanguage();
  const userId = useAuthStore((state) => state.user?.id);
  const favoritesStorageKey = userId
    ? `youtube-producer-favorites:${userId}`
    : null;
  const queryClient = useQueryClient();
  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const [favorites, setFavorites] = useState<SavedYoutubeProspect[]>(() =>
    readSavedProspects(favoritesStorageKey),
  );
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ProducerProspectStatus | "">("");
  const [sortBy, setSortBy] = useState<"RECENT" | "MOST_PUBLISHED">("RECENT");
  const [periodDays, setPeriodDays] = useState("");
  const [contact, setContact] = useState<"ANY" | "EMAIL" | "SOCIALS" | "BOTH">(
    "ANY",
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const saveFavorites = (nextFavorites: SavedYoutubeProspect[]) => {
    setFavorites(nextFavorites);
    if (favoritesStorageKey) {
      try {
        localStorage.setItem(
          favoritesStorageKey,
          JSON.stringify(nextFavorites),
        );
      } catch {
        // Keep the current list available for this session if storage is unavailable.
      }
    }
  };
  const toggleFavorite = (prospect: SavedYoutubeProspect) => {
    const isFavorite = favorites.some(
      (favorite) => favorite.id === prospect.id,
    );
    saveFavorites(
      isFavorite
        ? favorites.filter((favorite) => favorite.id !== prospect.id)
        : [prospect, ...favorites],
    );
  };
  const query = useQuery({
    queryKey: [
      "youtube-producer-prospects",
      page,
      pageSize,
      search,
      status,
      sortBy,
      periodDays,
      contact,
    ],
    queryFn: () =>
      getProducerProspects({
        page,
        pageSize,
        q: search,
        ...(status ? { type: status } : {}),
        sortBy,
        ...(periodDays ? { periodDays: Number(periodDays) } : {}),
        contact,
      }),
  });
  const statusMutation = useMutation({
    mutationFn: ({
      id,
      nextStatus,
    }: {
      id: string;
      nextStatus: Exclude<ProducerProspectStatus, "NO_RESPONSE">;
    }) => updateProducerProspectStatus(id, nextStatus),
    onSuccess: () => {
      toast.success(t("prospectStatusSaved"));
      void queryClient.invalidateQueries({
        queryKey: ["youtube-producer-prospects"],
      });
    },
    onError: () => toast.error(t("prospectStatusError")),
  });
  const activityCutoff = Date.now() - 90 * 24 * 60 * 60 * 1000;
  const newProspectCutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const statusTone: Record<ProducerProspectStatus, string> = {
    PENDING_REVIEW:
      "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200",
    REVIEWING:
      "border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-900 dark:bg-sky-950/50 dark:text-sky-200",
    NO_CONTACT_DATA:
      "border-orange-200 bg-orange-50 text-orange-800 dark:border-orange-900 dark:bg-orange-950/50 dark:text-orange-200",
    IN_NEGOTIATION:
      "border-violet-200 bg-violet-50 text-violet-800 dark:border-violet-900 dark:bg-violet-950/50 dark:text-violet-200",
    REJECTED:
      "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200",
    NO_RESPONSE:
      "border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t("youtubeProspects")}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {t("youtubeProspectsHint")}
          </p>
        </div>
        <div className="relative shrink-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setFavoritesOpen((current) => !current)}
            aria-label={`${t("prospectFavorites")} (${favorites.length})`}
            aria-expanded={favoritesOpen}
            title={t("prospectFavorites")}
          >
            <Bookmark
              size={18}
              fill={favorites.length ? "currentColor" : "none"}
            />
            {favorites.length > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-white">
                {favorites.length > 99 ? "99+" : favorites.length}
              </span>
            )}
          </Button>
          {favoritesOpen && (
            <div className="absolute right-0 top-12 z-50 w-[min(24rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
              <div className="border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {t("prospectFavorites")}
                </p>
                <p className="text-xs text-slate-500">
                  {new Intl.NumberFormat(language).format(favorites.length)}{" "}
                  {t("prospectFavoriteCount")}
                </p>
              </div>
              <div className="max-h-96 overflow-y-auto">
                {favorites.length ? (
                  favorites.map((favorite) => (
                    <div
                      key={favorite.id}
                      className="flex items-center gap-3 border-b border-slate-100 px-4 py-3 last:border-0 dark:border-slate-800"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-800 dark:text-white">
                          {favorite.name}
                        </p>
                        {favorite.youtubeHandle && (
                          <p className="truncate text-xs text-slate-500">
                            {favorite.youtubeHandle}
                          </p>
                        )}
                      </div>
                      {favorite.youtubeChannelUrl && (
                        <a
                          href={favorite.youtubeChannelUrl}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`${t("prospectOpenChannel")}: ${favorite.name}`}
                          title={t("prospectOpenChannel")}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-brand-700 transition hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-slate-800"
                        >
                          <ExternalLink size={16} />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          saveFavorites(
                            favorites.filter((item) => item.id !== favorite.id),
                          )
                        }
                        aria-label={`${t("prospectRemoveFavorite")}: ${favorite.name}`}
                        title={t("prospectRemoveFavorite")}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-800"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))
                ) : (
                  <p className="p-6 text-center text-sm text-slate-500">
                    {t("prospectFavoritesEmpty")}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
      <YoutubeBeatDiscoveryPanel />
      <Card>
        <CardHeader className="space-y-4">
          <CardTitle>{t("producerProspectList")}</CardTitle>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <div className="relative sm:col-span-2 xl:col-span-1">
              <Search
                className="absolute left-3 top-2.5 text-slate-400"
                size={17}
              />
              <Input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder={t("searchProducerProspect")}
                aria-label={t("searchProducerProspect")}
                className="pl-9"
              />
            </div>
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as ProducerProspectStatus | "");
                setPage(1);
              }}
              aria-label={t("filterByStatus")}
              className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="">{t("allProspectStatuses")}</option>
              {editableStatuses.map((value) => (
                <option key={value} value={value}>
                  {t(statusKeys[value])}
                </option>
              ))}
              <option value="NO_RESPONSE">{t(statusKeys.NO_RESPONSE)}</option>
            </select>
            <select
              value={sortBy}
              onChange={(event) => {
                setSortBy(event.target.value as "RECENT" | "MOST_PUBLISHED");
                setPage(1);
              }}
              aria-label={t("prospectSortBy")}
              className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="RECENT">{t("prospectSortRecent")}</option>
              <option value="MOST_PUBLISHED">
                {t("prospectSortMostPublished")}
              </option>
            </select>
            <select
              value={periodDays}
              onChange={(event) => {
                setPeriodDays(event.target.value);
                setPage(1);
              }}
              aria-label={t("prospectPeriod")}
              className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="">{t("prospectPeriodAll")}</option>
              <option value="7">{t("prospectPeriod7")}</option>
              <option value="30">{t("prospectPeriod30")}</option>
              <option value="90">{t("prospectPeriod90")}</option>
              <option value="365">{t("prospectPeriod365")}</option>
            </select>
            <select
              value={contact}
              onChange={(event) => {
                setContact(
                  event.target.value as "ANY" | "EMAIL" | "SOCIALS" | "BOTH",
                );
                setPage(1);
              }}
              aria-label={t("prospectContactFilter")}
              className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="ANY">{t("prospectContactAny")}</option>
              <option value="EMAIL">{t("prospectContactEmail")}</option>
              <option value="SOCIALS">{t("prospectContactSocials")}</option>
              <option value="BOTH">{t("prospectContactBoth")}</option>
            </select>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {query.isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="animate-spin text-brand-600" />
            </div>
          ) : query.isError ? (
            <p className="py-10 text-center text-sm text-red-600">
              {t("prospectLoadError")}
            </p>
          ) : !query.data?.items.length ? (
            <p className="py-10 text-center text-sm text-slate-500">
              {t("noProducerProspects")}
            </p>
          ) : (
            <>
              {query.data.items.map((prospect) => {
                const isNew =
                  new Date(prospect.createdAt).getTime() >= newProspectCutoff;
                const hasEmail = prospect.emails.length > 0;
                const socialsAvailable = hasSocialLinks(
                  prospect.socialLinks,
                  prospect.youtubeChannelUrl,
                  prospect.youtubeHandle,
                );
                return (
                  <article
                    key={prospect.id}
                    className={`relative overflow-hidden rounded-xl border p-4 shadow-sm transition-colors ${isNew ? "border-emerald-300 bg-emerald-50/40 dark:border-emerald-900 dark:bg-emerald-950/10" : "border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900/50"}`}
                  >
                    {isNew && (
                      <div className="absolute inset-y-0 left-0 w-1 bg-emerald-500" />
                    )}
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base font-semibold text-slate-950 dark:text-white">
                            {prospect.name || t("unknownProducer")}
                          </h2>

                          <button
                            type="button"
                            onClick={() =>
                              toggleFavorite({
                                id: prospect.id,
                                name: prospect.name || t("unknownProducer"),
                                youtubeChannelUrl: getYoutubeChannelUrl(
                                  prospect.youtubeChannelUrl,
                                  prospect.youtubeHandle,
                                ),
                                youtubeHandle: prospect.youtubeHandle,
                              })
                            }
                            aria-label={`${favorites.some((favorite) => favorite.id === prospect.id) ? t("prospectRemoveFavorite") : t("prospectAddFavorite")}: ${prospect.name || t("unknownProducer")}`}
                            aria-pressed={favorites.some(
                              (favorite) => favorite.id === prospect.id,
                            )}
                            title={
                              favorites.some(
                                (favorite) => favorite.id === prospect.id,
                              )
                                ? t("prospectRemoveFavorite")
                                : t("prospectAddFavorite")
                            }
                            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition ${favorites.some((favorite) => favorite.id === prospect.id) ? "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300" : "text-slate-400 hover:bg-slate-100 hover:text-amber-600 dark:hover:bg-slate-800"}`}
                          >
                            <Bookmark
                              size={16}
                              fill={
                                favorites.some(
                                  (favorite) => favorite.id === prospect.id,
                                )
                                  ? "currentColor"
                                  : "none"
                              }
                            />
                          </button>

                          {isNew && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
                              <Sparkles size={12} />
                              {t("prospectNew")}
                            </span>
                          )}
                          <span
                            className={`rounded-full border px-2 py-1 text-xs font-medium ${statusTone[prospect.status]}`}
                          >
                            {t(statusKeys[prospect.status])}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs ${hasEmail ? "bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-200" : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"}`}
                          >
                            <Mail size={12} />
                            {hasEmail
                              ? t("prospectHasEmail")
                              : t("prospectNoEmail")}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs ${socialsAvailable ? "bg-violet-50 text-violet-800 dark:bg-violet-950/60 dark:text-violet-200" : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"}`}
                          >
                            <Share2 size={12} />
                            {socialsAvailable
                              ? t("prospectHasSocials")
                              : t("prospectNoSocials")}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                            <Music2 size={12} />
                            {new Intl.NumberFormat(language).format(
                              prospect.videos.length,
                            )}{" "}
                            {t("prospectPublishedCount")}
                          </span>
                        </div>
                        {prospect.youtubeChannelUrl && (
                          <a
                            className="inline-flex items-center gap-1 text-sm text-blue-700 hover:underline dark:text-blue-300"
                            href={prospect.youtubeChannelUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {prospect.youtubeHandle || t("youtubeChannel")}
                            <ExternalLink size={14} />
                          </a>
                        )}
                        <div className="grid gap-3 rounded-lg border border-slate-100 bg-slate-50/80 p-3 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-300 sm:grid-cols-2">
                          <p className="min-w-0 break-words">
                            <span className="font-medium">
                              {t("prospectEmails")}:
                            </span>{" "}
                            {prospect.emails.length
                              ? prospect.emails.join(", ")
                              : t("notAvailable")}
                          </p>
                          <p className="min-w-0 break-words">
                            <span className="font-medium">
                              {t("prospectPhoneNumbers")}:
                            </span>{" "}
                            {prospect.phoneNumbers.length
                              ? prospect.phoneNumbers.join(", ")
                              : t("notAvailable")}
                          </p>
                          <p className="min-w-0 break-words">
                            <span className="font-medium">
                              {t("prospectSocialNetworks")}:
                            </span>{" "}
                            {prospect.socialLinks &&
                            Object.keys(prospect.socialLinks).length
                              ? Object.entries(prospect.socialLinks)
                                  .map(
                                    ([key, value]) =>
                                      `${key}: ${String(value)}`,
                                  )
                                  .join(" · ")
                              : t("notAvailable")}
                          </p>
                          <p className="min-w-0 break-words">
                            <span className="font-medium">
                              {t("prospectWebsite")}:
                            </span>{" "}
                            {prospect.websiteUrl || t("notAvailable")}
                          </p>
                        </div>
                        {prospect.latestVideoTitle && (
                          <p className="text-sm">
                            <span className="font-medium">
                              {t("prospectLatestBeat")}:
                            </span>{" "}
                            {prospect.latestVideoSourceUrl ? (
                              <a
                                href={prospect.latestVideoSourceUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-blue-700 hover:underline dark:text-blue-300"
                              >
                                {prospect.latestVideoTitle}
                              </a>
                            ) : (
                              prospect.latestVideoTitle
                            )}
                          </p>
                        )}
                        <div className="grid gap-1 text-sm text-slate-600 dark:text-slate-300 sm:grid-cols-2">
                          <p>
                            <span className="font-medium">
                              {t("latestBeatDate")}:
                            </span>{" "}
                            {prospect.latestBeatPublishedAt
                              ? new Intl.DateTimeFormat(language, {
                                  dateStyle: "medium",
                                }).format(
                                  new Date(prospect.latestBeatPublishedAt),
                                )
                              : t("notAvailable")}
                          </p>
                          <p>
                            <span className="font-medium">
                              {t("producerActivity")}:
                            </span>{" "}
                            {prospect.latestBeatPublishedAt
                              ? new Date(
                                  prospect.latestBeatPublishedAt,
                                ).getTime() >= activityCutoff
                                ? t("prospectActive")
                                : t("prospectInactive")
                              : t("prospectActivityUnknown")}
                          </p>
                          {prospect.lastBeatCheckedAt && (
                            <p>
                              <span className="font-medium">
                                {t("lastBeatCheck")}:
                              </span>{" "}
                              {new Intl.DateTimeFormat(language, {
                                dateStyle: "medium",
                                timeStyle: "short",
                              }).format(new Date(prospect.lastBeatCheckedAt))}
                            </p>
                          )}
                        </div>
                        {prospect.notes && (
                          <p className="whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-300">
                            <span className="font-medium">
                              {t("prospectInternalNotes")}:
                            </span>{" "}
                            {prospect.notes}
                          </p>
                        )}
                        {prospect.videos.length > 0 &&
                          (() => {
                            const discoveredVideos = [...prospect.videos]
                              .sort((left, right) => {
                                if (!left.publishedAt) return 1;
                                if (!right.publishedAt) return -1;
                                return (
                                  new Date(right.publishedAt).getTime() -
                                  new Date(left.publishedAt).getTime()
                                );
                              })
                              .slice(0, 10);
                            return (
                              <details className="pt-1 text-sm">
                                <summary className="cursor-pointer text-slate-600 dark:text-slate-300">
                                  {t("discoveredBeats")} (
                                  {new Intl.NumberFormat(language).format(
                                    discoveredVideos.length,
                                  )}
                                  )
                                </summary>
                                <ul className="mt-2 list-inside list-disc space-y-1">
                                  {discoveredVideos.map((video) => (
                                    <li key={video.id}>
                                      <a
                                        href={video.sourceUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-blue-700 hover:underline dark:text-blue-300"
                                      >
                                        {video.title}
                                      </a>
                                      {video.beatType && (
                                        <span> · {video.beatType}</span>
                                      )}
                                      {video.publishedAt ? (
                                        <span>
                                          {" "}
                                          ·{" "}
                                          {new Intl.DateTimeFormat(language, {
                                            dateStyle: "medium",
                                            timeZone: "UTC",
                                          }).format(
                                            new Date(video.publishedAt),
                                          )}
                                        </span>
                                      ) : video.publishedAgeLabel ? (
                                        ` · ${video.publishedAgeLabel}`
                                      ) : (
                                        ""
                                      )}
                                    </li>
                                  ))}
                                </ul>
                              </details>
                            );
                          })()}
                      </div>
                      <label className="grid shrink-0 gap-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                        {t("changeProspectStatus")}
                        <select
                          value={prospect.status}
                          disabled={
                            statusMutation.isPending ||
                            prospect.status === "NO_RESPONSE"
                          }
                          onChange={(event) =>
                            statusMutation.mutate({
                              id: prospect.id,
                              nextStatus: event.target.value as Exclude<
                                ProducerProspectStatus,
                                "NO_RESPONSE"
                              >,
                            })
                          }
                          className="h-10 min-w-52 rounded-md border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                        >
                          {editableStatuses.map((value) => (
                            <option key={value} value={value}>
                              {t(statusKeys[value])}
                            </option>
                          ))}
                          {prospect.status === "NO_RESPONSE" && (
                            <option value="NO_RESPONSE">
                              {t(statusKeys.NO_RESPONSE)}
                            </option>
                          )}
                        </select>
                      </label>
                    </div>
                  </article>
                );
              })}
              <PaginationControls
                page={query.data.pagination.page}
                pageSize={query.data.pagination.pageSize}
                total={query.data.pagination.total}
                totalPages={query.data.pagination.totalPages}
                language={language}
                t={t}
                onPageChange={setPage}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setPage(1);
                }}
              />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
