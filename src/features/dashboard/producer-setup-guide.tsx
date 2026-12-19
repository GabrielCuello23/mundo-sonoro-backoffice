import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Circle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { apiClient } from "@/lib/api-client";
import { isReadyProd } from "@/lib/platform-readiness";
import { useLanguage } from "@/providers/language-provider";
import { nextSetupStep, setupSteps, setupRequirementTarget, type Step } from "./producer-setup-progress";
import { useProducerSetup } from "./use-producer-setup";
import { SetupRequirement } from "./setup-requirement";

export function ProducerSetupGuide() {
  const { t, language } = useLanguage();
  const client = useQueryClient();
  const [sharing, setSharing] = useState(false);
  const { data, isError, refetch } = useProducerSetup();
  if (isError) return <div role="status" className="mb-6 rounded-xl border border-amber-300 p-4 text-sm"><p>{t("setupLoadError")}</p><button type="button" onClick={() => void refetch()} className="mt-2 font-semibold underline">{t("retry")}</button></div>;
  if (!data) return null;
  const next = nextSetupStep(data);
  if (!next) return null;
  const visibleSteps = isReadyProd ? setupSteps : setupSteps.filter((step) => step !== "payments");
  const completed = visibleSteps.filter((step) => data[step]).length;
  const targets: Record<Step, string> = {
    profile: "/settings/profile", payments: "/settings/profile#payments", upload: "/catalog?create=1&setup=1",
    license: data.beatId ? `/catalog?edit=${data.beatId}&tab=licenses&setup=1` : "/catalog?create=1&tab=licenses&setup=1",
    publish: data.beatId ? `/catalog?edit=${data.beatId}&setup=1` : "/catalog?create=1&setup=1", share: "/#setup-share",
  };
  const requirements = data.requirements?.[next] ?? [];
  const target = requirements[0] ? setupRequirementTarget(requirements[0], data) : targets[next];
  const share = async () => {
    if (!data.storePath || !data.publish || sharing) return;
    setSharing(true);
    try {
      const base = import.meta.env.VITE_FRONTEND_URL || import.meta.env.VITE_PUBLIC_APP_URL || window.location.origin;
      await navigator.clipboard.writeText(new URL(data.storePath, base).toString());
      await apiClient.post("/producer/dashboard/onboarding/shared");
      await client.invalidateQueries({ queryKey: ["producer-setup"] });
      toast.success(t("setupCopied"));
    } catch { toast.error(t("setupShareError")); }
    finally { setSharing(false); }
  };
  return <section id="setup-share" aria-labelledby="producer-setup-title" className="mb-6 scroll-mt-24 rounded-2xl border border-lime-300 bg-lime-50 p-5 dark:border-lime-800 dark:bg-lime-950/30">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><h2 id="producer-setup-title" className="text-lg font-bold text-slate-900 dark:text-white">{t("setupTitle")}</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t("setupIntro")}</p></div>
      <span className="text-sm font-semibold" aria-live="polite">{t("setupProgress").replace("{done}", completed.toLocaleString(language)).replace("{total}", visibleSteps.length.toLocaleString(language))}</span>
    </div>
    <div role="progressbar" aria-label={t("setupTitle")} aria-valuenow={completed} aria-valuemin={0} aria-valuemax={visibleSteps.length} className="mt-4 h-1.5 overflow-hidden rounded-full bg-lime-200 dark:bg-lime-900"><div className="h-full rounded-full bg-lime-600" style={{ width: `${completed / visibleSteps.length * 100}%` }} /></div>
    <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div><p className="font-semibold text-slate-900 dark:text-white">{t(`setup_${next}`)}</p>
        <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-300">{t(`setup_${next}_hint`)}</p>
        {requirements.length > 0 && <div className="mt-3 space-y-1"><p className="text-xs font-semibold text-amber-900 dark:text-amber-200">{t("setupMissingOnly")}</p><ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm">{requirements.map((requirement) => <li key={requirement}>{requirement === "copyStore" ? <span>{t(`setupRequirement_${requirement}`)}</span> : <Link to={setupRequirementTarget(requirement, data)} className="font-medium underline decoration-dotted underline-offset-4">{t(`setupRequirement_${requirement}`)}</Link>}</li>)}</ul></div>}
        {next === "profile" && <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{t("setupProfileSaveHint")}</p>}
      </div>
      {next === "share" ? <SetupRequirement requirement="copyStore"><button type="button" disabled={sharing} onClick={() => void share()} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{sharing ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={16} />}{t("setupCopyStore")}</button></SetupRequirement> : <Link to={target} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white">{t("setupContinue")}<ArrowRight size={16} /></Link>}
    </div>
    <details className="mt-4 text-sm"><summary className="cursor-pointer font-medium">{t("setupAllSteps")}</summary>
      <ol className="mt-3 grid gap-3 sm:grid-cols-2">{visibleSteps.map((step) => <li key={step} className="min-w-0 rounded-lg border border-lime-200 p-3 dark:border-lime-900">
        <div className="flex items-center gap-2">{data[step] ? <CheckCircle2 size={16} className="shrink-0 text-lime-700" aria-hidden="true" /> : <Circle size={16} className="shrink-0" aria-hidden="true" />}
          {data[step] ? <span className="text-slate-500 dark:text-slate-400">{t(`setup_${step}`)}</span> : <Link className="font-semibold underline-offset-4 hover:underline" to={targets[step]}>{t(`setup_${step}`)}</Link>}
          <span className="sr-only">{data[step] ? t("setupDone") : t("setupPending")}</span></div>
        {!data[step] && <ul className="mt-2 space-y-2 pl-6 text-xs">{(data.requirements?.[step] ?? []).map((requirement) => <li key={requirement}>{requirement === "copyStore" ? <button type="button" className="text-left font-semibold underline disabled:no-underline disabled:opacity-50" disabled={!data.publish || sharing} onClick={() => void share()}>{t("setupCopyStore")}</button> : <Link to={setupRequirementTarget(requirement, data)} className="underline decoration-dotted underline-offset-4">{t(`setupRequirement_${requirement}`)}</Link>}</li>)}</ul>}
      </li>)}</ol>
    </details>
  </section>;
}
