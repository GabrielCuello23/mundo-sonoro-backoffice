import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, CheckCircle2, Circle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { apiClient } from "@/lib/api-client";
import { useLanguage } from "@/providers/language-provider";

import { nextSetupStep, setupSteps, type ProducerSetupProgress, type Step } from "./producer-setup-progress";

export function ProducerSetupGuide() {
  const { t, language } = useLanguage();
  const location = useLocation();
  const client = useQueryClient();
  const [sharing, setSharing] = useState(false);
  const { data, isError, refetch } = useQuery({
    queryKey: ["producer-setup", location.pathname, location.search],
    queryFn: async () => (await apiClient.get<ProducerSetupProgress>("/producer/dashboard/onboarding")).data,
    refetchOnWindowFocus: true,
    refetchInterval: 30_000,
  });
  if (isError) return <div role="status" className="mb-6 rounded-xl border border-amber-300 p-4 text-sm"><p>{t("setupLoadError")}</p><button type="button" onClick={() => void refetch()} className="mt-2 font-semibold underline">{t("retry")}</button></div>;
  if (!data) return null;
  const next = nextSetupStep(data);
  if (!next) return null;
  const completed = setupSteps.filter((step) => data[step]).length;
  const targets: Record<Step, string> = {
    profile: "/settings/profile", payments: "/settings/profile#payments",
    upload: "/catalog?create=1",
    license: data.beatId ? `/catalog/${data.beatId}` : "/catalog?create=1",
    publish: data.beatId ? `/catalog/${data.beatId}` : "/catalog?create=1", share: "/",
  };
  const share = async () => {
    if (!data.storePath || sharing) return;
    setSharing(true);
    try {
      const base = import.meta.env.VITE_FRONTEND_URL || import.meta.env.VITE_PUBLIC_APP_URL || window.location.origin;
      const url = new URL(data.storePath, base).toString();
      // Only mark completion after the user has successfully copied the public link.
      await navigator.clipboard.writeText(url);
      await apiClient.post("/producer/dashboard/onboarding/shared");
      await client.invalidateQueries({ queryKey: ["producer-setup"] });
      toast.success(t("setupCopied"));
    } catch { toast.error(t("setupShareError")); }
    finally { setSharing(false); }
  };
  return <section aria-labelledby="producer-setup-title" className="mb-6 rounded-2xl border border-lime-300 bg-lime-50 p-5 dark:border-lime-800 dark:bg-lime-950/30">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><h2 id="producer-setup-title" className="text-lg font-bold text-slate-900 dark:text-white">{t("setupTitle")}</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t("setupIntro")}</p></div>
      <span className="text-sm font-semibold">{t("setupProgress").replace("{done}", completed.toLocaleString(language)).replace("{total}", setupSteps.length.toLocaleString(language))}</span>
    </div>
    <div role="progressbar" aria-label={t("setupTitle")} aria-valuenow={completed} aria-valuemin={0} aria-valuemax={setupSteps.length} className="mt-4 h-1.5 overflow-hidden rounded-full bg-lime-200 dark:bg-lime-900"><div className="h-full rounded-full bg-lime-600" style={{ width: `${completed / setupSteps.length * 100}%` }} /></div>
    <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div><p className="font-semibold text-slate-900 dark:text-white">{t(`setup_${next}`)}</p><p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-300">{t(`setup_${next}_hint`)}</p></div>
      {next === "share" ? <button type="button" disabled={sharing} onClick={() => void share()} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{sharing ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={16} />}{t("setupCopyStore")}</button> : <Link to={targets[next]} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white">{t("setupContinue")}<ArrowRight size={16} /></Link>}
    </div>
    <details className="mt-4 text-sm"><summary className="cursor-pointer font-medium">{t("setupAllSteps")}</summary><ol className="mt-3 grid gap-2 sm:grid-cols-2">{setupSteps.map((step) => <li key={step} className="flex items-center gap-2">{data[step] ? <CheckCircle2 size={16} className="text-lime-700" aria-hidden="true" /> : <Circle size={16} aria-hidden="true" />}<span>{t(`setup_${step}`)}</span><span className="sr-only">{data[step] ? t("setupDone") : t("setupPending")}</span></li>)}</ol></details>
  </section>;
}
