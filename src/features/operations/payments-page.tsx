import { useQuery } from "@tanstack/react-query";
import { CreditCard, RefreshCw, XCircle } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { formatCurrency } from "@/lib/utils";
import { useLanguage } from "@/providers/language-provider";
import { getOperationPayments } from "./operations-api";

export function PaymentsPage() {
  const { language, t } = useLanguage();
  const [page, setPage] = useState(1);
  const {
    data: response,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["operation-payments", page],
    queryFn: () => getOperationPayments(page, 10),
  });
  const data = response?.items ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Pagos
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Supervisá cobros, comisiones y estados del proveedor de pagos.
        </p>
      </div>
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Actividad de pagos</CardTitle>
            <p className="mt-1 text-xs text-slate-500">
              Últimos pagos sincronizados con Mercado Pago.
            </p>
          </div>
          <CreditCard className="text-brand-600" size={21} />
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="py-10 text-center text-sm text-slate-500">
              Cargando pagos…
            </p>
          ) : isError ? (
            <div className="flex flex-col items-center gap-4 py-12 text-center">
              <XCircle className="text-red-500" size={30} />
              <p className="text-sm text-red-600">
                No se pudieron cargar los pagos.
              </p>
              <Button variant="outline" onClick={() => void refetch()}>
                <RefreshCw size={16} />
                Reintentar
              </Button>
            </div>
          ) : data.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500">
              Todavía no hay pagos.
            </p>
          ) : (
            <>
              <div className="space-y-3">
                {data.map((payment) => (
                  <div
                    key={payment.id}
                    className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {payment.order.buyerEmail}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Orden #{payment.orderId.slice(0, 8).toUpperCase()} ·{" "}
                        {payment.provider} ·{" "}
                        {new Date(payment.updatedAt).toLocaleString("es-AR")}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge
                        className={
                          payment.status === "APPROVED"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-amber-100 text-amber-700"
                        }
                      >
                        {payment.status}
                      </Badge>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {formatCurrency(payment.amountCents / 100)}
                      </span>
                      <span className="text-xs text-slate-500">
                        Fee {formatCurrency(payment.marketplaceFeeCents / 100)}
                      </span>
                    </div>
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
                />
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
