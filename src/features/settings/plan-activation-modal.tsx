import { Zap, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/providers/language-provider";
import { isReadyProd } from "@/lib/platform-readiness";

type ActivationPlan = "MONTHLY" | "PRO";

export function PlanActivationModal({
  open,
  onClose,
  plan,
  paymentLabel,
}: {
  open: boolean;
  onClose: () => void;
  plan: ActivationPlan;
  paymentLabel: string;
}) {
  const { t } = useLanguage();
  if (!open) return null;

  const planQuery = plan === "PRO" ? "?plan=PRO" : "";
  const codeQuery = plan === "PRO" ? "?plan=PRO&mode=code" : "?mode=code";
  const subscribeUrl = `${import.meta.env.VITE_PUBLIC_APP_URL || "http://localhost:3000"}/subscribe`;

  return (
    <div
      className="fixed inset-0 z-[100] flex min-h-screen items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="activate-plan-modal-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="activate-plan-modal-title" className="text-xl font-bold text-slate-900 dark:text-white">
              {t("activatePlan")}
            </h2>
            <p className="mt-2 text-sm text-slate-500">{t("choosePlanActivationMethod")}</p>
          </div>
          <Button type="button" variant="ghost" size="icon" onClick={onClose} aria-label={t("close")}>
            <X size={18} />
          </Button>
        </div>
        <div className="mt-6 grid gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              onClose();
              window.open(`${subscribeUrl}${codeQuery}`, "_blank", "noopener,noreferrer");
            }}
          >
            {t("useSubscriptionCode")}
          </Button>
          <Button
            type="button"
            disabled={!isReadyProd}
            title={!isReadyProd ? t("paymentsUnavailableUntilLaunch") : undefined}
            aria-describedby={!isReadyProd ? "plan-payment-launch-notice" : undefined}
            onClick={() => {
              onClose();
              window.open(`${subscribeUrl}${planQuery}`, "_blank", "noopener,noreferrer");
            }}
          >
            <Zap size={16} />
            {t(paymentLabel)}
          </Button>
          {!isReadyProd && <p id="plan-payment-launch-notice" className="text-xs leading-5 text-slate-500">{t("paymentsUnavailableUntilLaunch")}</p>}
        </div>
      </div>
    </div>
  );
}
