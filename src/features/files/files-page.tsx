import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  Download,
  FileAudio,
  FileArchive,
  FileText,
  Image as ImageIcon,
  RefreshCw,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  getAudioAssets,
  uploadFileAsset,
} from "@/features/catalog/catalog-api";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { useLanguage } from "@/providers/language-provider";

function kindIcon(kind: string) {
  if (kind === "IMAGE") return <ImageIcon size={18} />;
  if (kind === "DOCUMENT") return <FileText size={18} />;
  if (kind === "STEMS") return <FileArchive size={18} />;
  return <FileAudio size={18} />;
}

export function FilesPage() {
  const { t, language } = useLanguage();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [kind, setKind] = useState<
    "AUDIO" | "IMAGE" | "STEMS" | "MIDI" | "DOCUMENT"
  >("STEMS");
  const uploadMutation = useMutation({
    mutationFn: (file: File) => uploadFileAsset(file, kind, () => undefined),
    onSuccess: () =>
      void queryClient.invalidateQueries({ queryKey: ["audio-assets"] }),
  });
  const {
    data: assetsResponse,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["audio-assets", page, pageSize],
    queryFn: () => getAudioAssets(page, pageSize),
  });
  const data = assetsResponse?.items ?? [];
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t("files")}
        </h1>
        <p className="mt-1 text-sm text-slate-500">{t("filesDescription")}</p>
      </div>
      <Card>
        <CardHeader>
          <div>
            <CardTitle>{t("audioLibrary")}</CardTitle>
            <p className="mt-1 text-xs text-slate-500">
              {t("audioLibraryDescription")}
            </p>
          </div>
          <FileAudio className="text-brand-600" size={21} />
        </CardHeader>
        <CardContent>
          <div className="mb-6 flex flex-col gap-3 rounded-xl border border-dashed border-brand-300 bg-brand-50/40 p-4 dark:border-brand-700 dark:bg-brand-500/5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {t("uploadFile")}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {t("audioFormatsHint")}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={kind}
                onChange={(event) => setKind(event.target.value as typeof kind)}
                className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="STEMS">{t("stemsZipOption")}</option>
                <option value="MIDI">MIDI</option>
                <option value="DOCUMENT">PDF</option>
                <option value="AUDIO">{t("audioMasterOption")}</option>
                <option value="IMAGE">{t("coverOption")}</option>
              </select>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-brand-600 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-700">
                <Upload size={16} />
                {uploadMutation.isPending ? t("uploading") : t("chooseFile")}
                <input
                  type="file"
                  className="sr-only"
                  disabled={uploadMutation.isPending}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) uploadMutation.mutate(file);
                    event.currentTarget.value = "";
                  }}
                />
              </label>
            </div>
          </div>
          {isLoading ? (
            <p className="py-10 text-center text-sm text-slate-500">
              {t("loadingFiles")}
            </p>
          ) : isError ? (
            <div className="flex flex-col items-center gap-4 py-12 text-center">
              <p className="text-sm text-red-600">{t("loadDetailError")}</p>
              <Button variant="outline" onClick={() => void refetch()}>
                <RefreshCw size={16} />
                {t("retry")}
              </Button>
            </div>
          ) : data.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500">
              {t("noLooseAudio")}
            </p>
          ) : (
            <>
              <div className="grid gap-3 md:grid-cols-2">
                {data.map((asset) => (
                  <div
                    key={asset.id}
                    className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-4 dark:border-slate-700"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
                        {kindIcon(asset.kind)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {asset.originalName}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {asset.kind} ·{" "}
                          {(asset.sizeBytes / 1024 / 1024).toFixed(1)} MB ·{" "}
                          {asset.status}
                        </p>
                      </div>
                    </div>
                    {asset.downloadUrl && (
                      <a
                        href={asset.downloadUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-brand-700 dark:hover:bg-slate-800"
                        aria-label={`${t("downloadFree")} ${asset.originalName}`}
                      >
                        <Download size={17} />
                      </a>
                    )}
                  </div>
                ))}
              </div>
              {assetsResponse && (
                <PaginationControls
                  page={assetsResponse.pagination.page}
                  pageSize={assetsResponse.pagination.pageSize}
                  total={assetsResponse.pagination.total}
                  totalPages={assetsResponse.pagination.totalPages}
                  language={language}
                  t={t}
                  onPageChange={setPage}
                  onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
                />
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
