import { useQuery } from "@tanstack/react-query";
import { ClipboardList, FileText, RefreshCw, X, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { capitalizeFirstLetter, formatCurrency } from "@/lib/utils";
import { getOperationOrders, type OperationOrder } from "./operations-api";
import { getProducerOrderContracts } from "./operations-api";
import { useAuthStore } from "@/stores/auth-store";
import { useState } from "react";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { useLanguage } from "@/providers/language-provider";

function statusClass(status: OperationOrder["status"]) {
  if (status === "PAID") return "bg-emerald-100 text-emerald-700";
  if (status === "PENDING") return "bg-amber-100 text-amber-700";
  if (status === "REFUNDED") return "bg-slate-100 text-slate-700";
  return "bg-red-100 text-red-700";
}

export function OrdersPage() {
  const role = useAuthStore((state) => state.user?.role);
  const { language, t } = useLanguage();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const {
    data: response,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["operation-orders", page, pageSize],
    queryFn: () => getOperationOrders(page, pageSize),
  });
  const data = response?.items ?? [];
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t("ordersTitle")}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {t("ordersDescription")}
        </p>
      </div>
      <Card>
        <CardHeader>
          <div>
            <CardTitle>{t("latestOrders")}</CardTitle>
            <p className="mt-1 text-xs text-slate-500">
              {t("latestOrdersHint")}
            </p>
          </div>
          <ClipboardList className="text-brand-600" size={21} />
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="py-10 text-center text-sm text-slate-500">
              {t("loadingOrders")}
            </p>
          ) : isError ? (
            <div className="flex flex-col items-center gap-4 py-12 text-center">
              <XCircle className="text-red-500" size={30} />
              <p className="text-sm text-red-600">
                {t("ordersLoadError")}
              </p>
              <Button variant="outline" onClick={() => void refetch()}>
                <RefreshCw size={16} />
                {t("retry")}
              </Button>
            </div>
          ) : data.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500">
              {t("noOrders")}
            </p>
          ) : (
            <>
              <div className="space-y-3">
                {data.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {order.items.map((item) => item.title).join(", ")}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {order.buyerEmail} ·{" "}
                          {new Date(order.createdAt).toLocaleString("es-AR")} ·
                          #{order.id.slice(0, 8).toUpperCase()}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge className={statusClass(order.status)}>
                          {order.status}
                        </Badge>
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {formatCurrency(order.totalCents / 100)}
                        </span>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {order.items.map((item) => (
                        <Badge
                          key={item.id}
                          className="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        >
                          {item.licenseName} ·{" "}
                          {capitalizeFirstLetter(item.producer.displayName)}
                        </Badge>
                      ))}
                      {role === "producer" && order.status === "PAID" && (
                        <ProducerContractButton orderId={order.id} />
                      )}
                    </div>
                    {order.discountCents > 0 && (
                      <p className="mt-3 text-xs text-emerald-600">
                        {t("discountApplied")}{" "}
                        {formatCurrency(order.discountCents / 100)}
                      </p>
                    )}
                  </div>
                ))}
              </div>
              {response && (
                <PaginationControls
                  page={response.pagination.page}
                  pageSize={response.pagination.pageSize}
                  total={response.pagination.total}
                  totalPages={response.pagination.totalPages}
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

function ProducerContractButton({ orderId }: { orderId: string }) {
  const { t } = useLanguage();
  const [contracts, setContracts] = useState<Array<{
    title: string;
    licenseName: string;
    contract: { content: string; acceptedAt: string | null } | null;
  }> | null>(null);
  const [loading, setLoading] = useState(false);
  async function open() {
    setLoading(true);
    try {
      setContracts(await getProducerOrderContracts(orderId));
    } finally {
      setLoading(false);
    }
  }
  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => void open()}
        disabled={loading}
      >
        <FileText size={14} />
        {loading ? t("loading") : t("viewContracts")}
      </Button>
      {contracts && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[86vh] w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-slate-950">
            <div className="flex items-center justify-between border-b border-slate-200 p-5 dark:border-slate-800">
              <div>
                <h2 className="font-semibold text-slate-900 dark:text-white">
                  {t("orderContracts")}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {t("catalogBeatsOnly")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setContracts(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X size={18} />
              </button>
            </div>
            <div className="max-h-[65vh] space-y-4 overflow-y-auto p-5">
              {contracts.map(
                (item) =>
                  item.contract && (
                    <div
                      key={item.title}
                      className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {item.title}
                          </p>
                          <p className="text-xs text-slate-500">
                            {item.licenseName}
                          </p>
                        </div>
                        <Badge
                          className={
                            item.contract.acceptedAt
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-amber-100 text-amber-700"
                          }
                        >
                          {item.contract.acceptedAt ? t("contractAccepted") : t("contractPending")}
                        </Badge>
                      </div>
                      <pre className="mt-4 max-h-64 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                        {item.contract.content}
                      </pre>
                    </div>
                  ),
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
