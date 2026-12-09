import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarClock,
  ExternalLink,
  Loader2,
  Mail,
  Music2,
  Search,
  Share2,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { useLanguage } from "@/providers/language-provider";
import {
  getProducerProspects,
  updateProducerProspectStatus,
  type ProducerProspectStatus,
} from "./admin-tools-api";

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
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ProducerProspectStatus | "">("");
  const [sortBy, setSortBy] = useState<"RECENT" | "MOST_PUBLISHED">("RECENT");
  const [periodDays, setPeriodDays] = useState("");
  const [contact, setContact] = useState<"ANY" | "EMAIL" | "SOCIALS" | "BOTH">("ANY");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const query = useQuery({
    queryKey: ["youtube-producer-prospects", page, pageSize, search, status, sortBy, periodDays, contact],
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
    PENDING_REVIEW: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200",
    REVIEWING: "border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-900 dark:bg-sky-950/50 dark:text-sky-200",
    NO_CONTACT_DATA: "border-orange-200 bg-orange-50 text-orange-800 dark:border-orange-900 dark:bg-orange-950/50 dark:text-orange-200",
    IN_NEGOTIATION: "border-violet-200 bg-violet-50 text-violet-800 dark:border-violet-900 dark:bg-violet-950/50 dark:text-violet-200",
    REJECTED: "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200",
    NO_RESPONSE: "border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200",
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t("youtubeProspects")}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {t("youtubeProspectsHint")}
        </p>
      </div>
      <Card>
        <CardHeader className="space-y-4">
          <CardTitle>{t("producerProspectList")}</CardTitle>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <div className="relative sm:col-span-2 xl:col-span-1">
              <Search className="absolute left-3 top-2.5 text-slate-400" size={17} />
              <Input
                value={search}
                onChange={(event) => { setSearch(event.target.value); setPage(1); }}
                placeholder={t("searchProducerProspect")}
                aria-label={t("searchProducerProspect")}
                className="pl-9"
              />
            </div>
            <select
              value={status}
              onChange={(event) => { setStatus(event.target.value as ProducerProspectStatus | ""); setPage(1); }}
              aria-label={t("filterByStatus")}
              className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="">{t("allProspectStatuses")}</option>
              {editableStatuses.map((value) => <option key={value} value={value}>{t(statusKeys[value])}</option>)}
              <option value="NO_RESPONSE">{t(statusKeys.NO_RESPONSE)}</option>
            </select>
            <select
              value={sortBy}
              onChange={(event) => { setSortBy(event.target.value as "RECENT" | "MOST_PUBLISHED"); setPage(1); }}
              aria-label={t("prospectSortBy")}
              className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="RECENT">{t("prospectSortRecent")}</option>
              <option value="MOST_PUBLISHED">{t("prospectSortMostPublished")}</option>
            </select>
            <select
              value={periodDays}
              onChange={(event) => { setPeriodDays(event.target.value); setPage(1); }}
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
              onChange={(event) => { setContact(event.target.value as "ANY" | "EMAIL" | "SOCIALS" | "BOTH"); setPage(1); }}
              aria-label={t("prospectContactFilter")}
              className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="ANY">{t("prospectContactAny")}</option>
              <option value="EMAIL">{t("prospectContactEmail")}</option>
              <option value="SOCIALS">{t("prospectContactSocials")}</option>
              <option value="BOTH">{t("prospectContactBoth")}</option>
            </select>
          </div>
          <p className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <CalendarClock size={14} />
            {t("prospectNewHint")}
          </p>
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
                const isNew = new Date(prospect.createdAt).getTime() >= newProspectCutoff;
                const hasEmail = prospect.emails.length > 0;
                const socialsAvailable = hasSocialLinks(
                  prospect.socialLinks,
                  prospect.youtubeChannelUrl,
                  prospect.youtubeHandle,
                );
                return (
                  <article key={prospect.id} className={`relative overflow-hidden rounded-xl border p-4 shadow-sm transition-colors ${isNew ? "border-emerald-300 bg-emerald-50/40 dark:border-emerald-900 dark:bg-emerald-950/10" : "border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900/50"}`}>
                  {isNew && <div className="absolute inset-y-0 left-0 w-1 bg-emerald-500" />}
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold text-slate-950 dark:text-white">
                          {prospect.name || t("unknownProducer")}
                        </h2>
                        {isNew && <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"><Sparkles size={12} />{t("prospectNew")}</span>}
                        <span className={`rounded-full border px-2 py-1 text-xs font-medium ${statusTone[prospect.status]}`}>
                          {t(statusKeys[prospect.status])}
                        </span>
                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs ${hasEmail ? "bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-200" : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"}`}>
                          <Mail size={12} />{hasEmail ? t("prospectHasEmail") : t("prospectNoEmail")}
                        </span>
                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs ${socialsAvailable ? "bg-violet-50 text-violet-800 dark:bg-violet-950/60 dark:text-violet-200" : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"}`}>
                          <Share2 size={12} />{socialsAvailable ? t("prospectHasSocials") : t("prospectNoSocials")}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                          <Music2 size={12} />{new Intl.NumberFormat(language).format(prospect.videos.length)} {t("prospectPublishedCount")}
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
                                  ([key, value]) => `${key}: ${String(value)}`,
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
                          <span className="font-medium">{t("latestBeatDate")}:</span>{" "}
                          {prospect.latestBeatPublishedAt
                            ? new Intl.DateTimeFormat(language, { dateStyle: "medium" }).format(
                                new Date(prospect.latestBeatPublishedAt),
                              )
                            : t("notAvailable")}
                        </p>
                        <p>
                          <span className="font-medium">{t("producerActivity")}:</span>{" "}
                          {prospect.latestBeatPublishedAt
                            ? new Date(prospect.latestBeatPublishedAt).getTime() >= activityCutoff
                              ? t("prospectActive")
                              : t("prospectInactive")
                            : t("prospectActivityUnknown")}
                        </p>
                        {prospect.lastBeatCheckedAt && (
                          <p>
                            <span className="font-medium">{t("lastBeatCheck")}:</span>{" "}
                            {new Intl.DateTimeFormat(language, { dateStyle: "medium", timeStyle: "short" }).format(
                              new Date(prospect.lastBeatCheckedAt),
                            )}
                          </p>
                        )}
                      </div>
                      {prospect.videos.length > 0 && (
                        <details className="pt-1 text-sm">
                          <summary className="cursor-pointer text-slate-600 dark:text-slate-300">
                            {t("discoveredBeats")} ({new Intl.NumberFormat(language).format(prospect.videos.length)})
                          </summary>
                          <ul className="mt-2 list-inside list-disc space-y-1">
                            {prospect.videos.map((video) => (
                              <li key={video.id}>
                                <a
                                  href={video.sourceUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-blue-700 hover:underline dark:text-blue-300"
                                >
                                  {video.title}
                                </a>
                                {video.beatType && <span> · {video.beatType}</span>}
                                {video.publishedAt
                                  ? <span> · {new Intl.DateTimeFormat(language, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(video.publishedAt))}</span>
                                  : video.publishedAgeLabel ? ` · ${video.publishedAgeLabel}` : ""}
                              </li>
                            ))}
                          </ul>
                        </details>
                      )}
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
