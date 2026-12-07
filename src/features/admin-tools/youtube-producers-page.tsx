import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Loader2, Search } from "lucide-react";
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

export function YoutubeProducersPage() {
  const { t, language } = useLanguage();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ProducerProspectStatus | "">("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const query = useQuery({
    queryKey: ["youtube-producer-prospects", page, pageSize, search, status],
    queryFn: () =>
      getProducerProspects({
        page,
        pageSize,
        q: search,
        ...(status ? { type: status } : {}),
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
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>{t("producerProspectList")}</CardTitle>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative sm:w-72">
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
            </div>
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
              {query.data.items.map((prospect) => (
                <article
                  key={prospect.id}
                  className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-semibold text-slate-900 dark:text-white">
                          {prospect.name || t("unknownProducer")}
                        </h2>
                        <span className="rounded-full bg-slate-100 px-2 py-1 text-xs dark:bg-slate-800">
                          {t(statusKeys[prospect.status])}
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
                      <div className="grid gap-1 text-sm text-slate-600 dark:text-slate-300 sm:grid-cols-2">
                        <p>
                          <span className="font-medium">
                            {t("prospectEmails")}:
                          </span>{" "}
                          {prospect.emails.length
                            ? prospect.emails.join(", ")
                            : t("notAvailable")}
                        </p>
                        <p>
                          <span className="font-medium">
                            {t("prospectPhoneNumbers")}:
                          </span>{" "}
                          {prospect.phoneNumbers.length
                            ? prospect.phoneNumbers.join(", ")
                            : t("notAvailable")}
                        </p>
                        <p>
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
                        <p>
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
                            {t("discoveredBeats")} ({prospect.videos.length})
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
                                {video.publishedAgeLabel
                                  ? ` · ${video.publishedAgeLabel}`
                                  : ""}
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
              ))}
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
