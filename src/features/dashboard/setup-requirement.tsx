import type { ReactNode } from "react";
import { Info } from "lucide-react";
import { useLanguage } from "@/providers/language-provider";
import { cn } from "@/lib/utils";
import { useProducerSetup } from "./use-producer-setup";
import type { SetupRequirement as Requirement } from "./producer-setup-progress";

export function SetupRequirement({ requirement, children, pending = true, className, id }: {
  requirement: Requirement;
  children: ReactNode;
  pending?: boolean;
  className?: string;
  id?: string;
}) {
  const setup = useProducerSetup();
  const { t } = useLanguage();
  const active = pending && setup.pending(requirement);
  return <div id={id} data-setup-pending={active ? requirement : undefined}
    className={cn("scroll-mt-24", active && "rounded-xl border border-amber-400 bg-amber-50/70 p-3 ring-2 ring-amber-300/50 dark:border-amber-500 dark:bg-amber-950/25 dark:ring-amber-500/30", className)}>
    {active && <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-amber-900 dark:text-amber-200"><Info size={14} aria-hidden="true" />{t("setupRequiredHere")}</p>}
    {children}
  </div>;
}
