import { Construction } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { useLanguage } from "@/providers/language-provider";

export function PlaceholderPage({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  const { t } = useLanguage();
  const translatedTitle =
    title === "Órdenes"
      ? t("orders")
      : title === "Pagos"
        ? t("payments")
        : title === "Archivos"
          ? t("files")
          : title === "Página no encontrada"
            ? t("notFoundTitle")
            : title;
  const translatedDescription =
    title === "Órdenes"
      ? t("ordersDescription")
      : title === "Pagos"
        ? t("paymentsDescription")
        : title === "Archivos"
          ? t("filesDescription")
          : title === "Página no encontrada"
            ? t("notFoundDescription")
            : description;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {translatedTitle}
        </h1>
        <p className="mt-1 text-sm text-slate-500">{translatedDescription}</p>
      </div>
      <Card>
        <CardContent className="flex min-h-64 flex-col items-center justify-center text-center">
          <div className="mb-4 rounded-2xl bg-brand-50 p-4 text-brand-600 dark:bg-brand-500/10">
            <Construction size={28} />
          </div>
          <h2 className="font-semibold text-slate-900 dark:text-white">
            {t("preparedModule")}
          </h2>
          <p className="mt-2 max-w-md text-sm text-slate-500">
            {t("preparedModuleDescription")}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
