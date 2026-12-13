import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLanguage } from "@/providers/language-provider";
import {
  discoverYoutubeBeats,
  getYoutubeBeatSearches,
} from "./admin-tools-api";

const errorKeys: Record<string, string> = {
  YOUTUBE_QUOTA: "beatSearchQuotaError",
  YOUTUBE_UNAVAILABLE: "beatSearchProviderError",
  INTERRUPTED: "beatSearchInterrupted",
  IMPORT_FAILED: "beatSearchImportError",
};

export function YoutubeBeatDiscoveryPanel() {
  const { t, language } = useLanguage();
  const client = useQueryClient();
  const [beatType, setBeatType] = useState("");
  const [dateFrom, setDateFrom] = useState(() =>
    new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10),
  );
  const [dateTo, setDateTo] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [maxResults, setMaxResults] = useState(10);
  const history = useQuery({
    queryKey: ["youtube-beat-searches"],
    queryFn: getYoutubeBeatSearches,
    refetchInterval: (query) =>
      query.state.data?.items.some((run) => run.status === "RUNNING")
        ? 2000
        : 30_000,
  });
  const latest = history.data?.items[0];
  useEffect(() => {
    if (latest?.status === "COMPLETED") {
      void client.invalidateQueries({
        queryKey: ["youtube-producer-prospects"],
      });
    }
  }, [client, latest?.id, latest?.status]);
  const mutation = useMutation({
    mutationFn: discoverYoutubeBeats,
    onSuccess: (run) => {
      client.setQueryData<Awaited<ReturnType<typeof getYoutubeBeatSearches>>>(
        ["youtube-beat-searches"],
        (old) => ({
          available: true,
          items: [run, ...(old?.items ?? [])].slice(0, 10),
        }),
      );
      void client.invalidateQueries({ queryKey: ["youtube-beat-searches"] });
    },
    onError: (error: { response?: { status?: number } }) => {
      toast.error(
        t(
          error.response?.status === 409
            ? "beatSearchAlreadyRunning"
            : "beatSearchStartError",
        ),
      );
      void client.invalidateQueries({ queryKey: ["youtube-beat-searches"] });
    },
  });
  const busy =
    mutation.isPending ||
    history.data?.items.some((run) => run.status === "RUNNING");
  const number = new Intl.NumberFormat(language);
  const date = (value: string) =>
    new Intl.DateTimeFormat(language, {
      dateStyle: "medium",
      timeZone: "UTC",
    }).format(new Date(value));

  return (
    <Card>
      <CardHeader className="flex-col items-start gap-2">
        <CardTitle>{t("beatSearchTitle")}</CardTitle>
        <p className="text-sm text-slate-500">{t("beatSearchHint")}</p>
      </CardHeader>
      <CardContent className="space-y-5">
        {history.isError && (
          <div
            role="alert"
            className="flex items-center gap-3 text-sm text-red-600"
          >
            <p>{t("beatSearchHistoryError")}</p>
            <Button variant="outline" onClick={() => void history.refetch()}>
              {t("beatSearchRetry")}
            </Button>
          </div>
        )}
        {history.data && !history.data.available && (
          <p
            role="status"
            className="text-sm text-amber-700 dark:text-amber-300"
          >
            {t("beatSearchUnavailable")}
          </p>
        )}
        <form
          className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-5"
          onSubmit={(event) => {
            event.preventDefault();
            if (
              dateFrom > dateTo ||
              dateFrom > new Date().toISOString().slice(0, 10)
            ) {
              toast.error(t("beatSearchInvalidDates"));
              return;
            }
            mutation.mutate({
              beatType: beatType.trim(),
              dateFrom,
              dateTo,
              maxResults,
            });
          }}
        >
          <div className="sm:col-span-2 xl:col-span-1">
            <Label htmlFor="discovery-beat-type">{t("beatSearchType")}</Label>
            <Input
              id="discovery-beat-type"
              required
              maxLength={120}
              value={beatType}
              onChange={(event) => setBeatType(event.target.value)}
              placeholder={t("beatSearchTypePlaceholder")}
            />
          </div>
          <div>
            <Label htmlFor="discovery-date-from">
              {t("beatSearchDateFrom")}
            </Label>
            <Input
              id="discovery-date-from"
              required
              type="date"
              value={dateFrom}
              max={dateTo}
              onChange={(event) => setDateFrom(event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="discovery-date-to">{t("beatSearchDateTo")}</Label>
            <Input
              id="discovery-date-to"
              required
              type="date"
              value={dateTo}
              min={dateFrom}
              onChange={(event) => setDateTo(event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="discovery-limit">{t("beatSearchLimit")}</Label>
            <select
              id="discovery-limit"
              className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              value={maxResults}
              onChange={(event) => setMaxResults(Number(event.target.value))}
            >
              {[10].map((value) => (
                <option key={value} value={value}>
                  {number.format(value)}
                </option>
              ))}
            </select>
          </div>
          <Button
            type="submit"
            disabled={!history.data?.available || busy || !beatType.trim()}
          >
            {busy ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Search size={16} />
            )}
            {t(busy ? "beatSearchRunning" : "beatSearchStart")}
          </Button>
        </form>
        <p className="text-xs text-slate-500">{t("beatSearchDateHint")}</p>
        {history.data?.items.length ? (
          <div className="space-y-3" aria-live="polite">
            <h3 className="text-sm font-semibold">{t("beatSearchHistory")}</h3>
            {history.data.items.map((run) => (
              <article
                key={run.id}
                className="space-y-2 rounded-lg border border-slate-200 p-3 text-sm dark:border-slate-700"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium">
                    {run.beatType} · {date(run.dateFrom)} – {date(run.dateTo)}
                  </p>
                  <span>
                    {t(
                      run.status === "RUNNING"
                        ? "beatSearchRunning"
                        : run.status === "COMPLETED"
                          ? "beatSearchCompleted"
                          : "beatSearchFailed",
                    )}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {new Intl.DateTimeFormat(language, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  }).format(new Date(run.startedAt))}
                </p>
                {run.status === "COMPLETED" && (
                  <p className="text-slate-600 dark:text-slate-300">
                    {t("beatSearchFound")}: {number.format(run.videosFound)} ·{" "}
                    {t("beatSearchVideosAdded")}:{" "}
                    {number.format(run.videosAdded)} ·{" "}
                    {t("beatSearchProducersAdded")}:{" "}
                    {number.format(run.producersAdded)}
                  </p>
                )}
                {run.status === "FAILED" && (
                  <p className="text-red-600 dark:text-red-400">
                    {t(
                      errorKeys[run.errorCode ?? ""] ?? "beatSearchImportError",
                    )}
                  </p>
                )}
              </article>
            ))}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
