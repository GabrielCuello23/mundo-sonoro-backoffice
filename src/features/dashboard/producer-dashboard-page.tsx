import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  Activity,
  BarChart3,
  Disc3,
  DollarSign,
  Download,
  Heart,
  PackageCheck,
  ShoppingBag,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { getProducerDashboard } from "./dashboard-api";
import { useLanguage } from "@/providers/language-provider";

export function ProducerDashboardPage() {
  const { t, language } = useLanguage();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["producer-dashboard"],
    queryFn: getProducerDashboard,
  });
  if (isLoading)
    return (
      <div className="space-y-6">
        <div className="h-10 w-72 animate-pulse rounded bg-slate-200" />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-32 animate-pulse rounded-xl bg-white"
            />
          ))}
        </div>
      </div>
    );
  if (isError || !data)
    return (
      <Card>
        <CardContent className="py-16 text-center text-sm text-red-600">
          {t("producerDashboardError")}
        </CardContent>
      </Card>
    );
  const cards = [
    {
      label: t("grossRevenue"),
      value: formatCurrency(data.stats.grossRevenue, language),
      icon: DollarSign,
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      label: t("licenseSales"),
      value: formatNumber(data.stats.sales, language),
      icon: ShoppingBag,
      color: "bg-coral-50 text-coral-600",
    },
    {
      label: t("publishedBeats"),
      value: formatNumber(data.stats.publishedBeats, language),
      icon: Disc3,
      color: "bg-mint-50 text-mint-700",
    },
    {
      label: t("paidOrders"),
      value: formatNumber(data.stats.orders, language),
      icon: PackageCheck,
      color: "bg-amber-50 text-amber-600",
    },
    {
      label: t("likesReceived"),
      value: formatNumber(data.stats.totalLikes, language),
      icon: Heart,
      color: "bg-pink-50 text-pink-600",
    },
    {
      label: t("producerPlayCount"),
      value: formatNumber(data.stats.plays, language),
      icon: Activity,
      color: "bg-violet-50 text-violet-600",
    },
    {
      label: t("producerFreeDownloadCount"),
      value: formatNumber(data.stats.freeDownloads, language),
      icon: Download,
      color: "bg-sky-50 text-sky-600",
    },
  ];
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t("producerAnalytics")}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {t("producerAnalyticsDescription")}
        </p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, color }) => (
          <Card key={label} className="h-full transition-shadow hover:shadow-md">
            <CardContent className="flex min-h-[148px] flex-col justify-between pt-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="max-w-[13rem] text-sm leading-5 text-slate-500">{label}</p>
                  <p className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">
                    {value}
                  </p>
                </div>
                <div className={`shrink-0 rounded-xl p-3 ${color}`}>
                  <Icon size={20} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardContent className="pt-5">
            <p className="text-sm text-slate-500">{t("averageSale")}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
              {formatCurrency(data.stats.averageSale, language)}
            </p>
            {data.stats.revenueChange !== null && (
              <p className="mt-3 flex items-center gap-1 text-xs font-medium text-emerald-600">
                <ArrowUpRight size={14} />
                {data.stats.revenueChange.toLocaleString(language)}%{" "}
                <span className="font-normal text-slate-400">
                  {t("previousMonth")}
                </span>
              </p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-sm text-slate-500">{t("catalogStatus")}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge className="bg-emerald-50 text-emerald-700">
                {formatNumber(data.stats.publishedBeats, language)}{" "}
                {t("published").toLowerCase()}
              </Badge>
              <Badge className="bg-amber-50 text-amber-700">
                {formatNumber(data.stats.draftBeats, language)} {t("drafts")}
              </Badge>
              <Badge className="bg-slate-100 text-slate-600">
                {formatNumber(data.stats.totalBeats, language)} {t("total")}
              </Badge>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-sm text-slate-500">{t("dashboardSalesConversion")}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
              {data.stats.conversionRate.toLocaleString(language === "es" ? "es-AR" : language)}%
            </p>
            <p className="mt-3 text-xs text-slate-400">{t("salesOverPlays")}</p>
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <div>
            <CardTitle>{t("salesAndRevenue")}</CardTitle>
            <p className="mt-1 text-xs text-slate-500">{t("lastTenMonths")}</p>
          </div>
          <BarChart3 className="text-brand-600" size={20} />
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={290}>
            <AreaChart data={data.salesTrend.map((item) => ({ ...item, month: item.monthStart ? new Intl.DateTimeFormat(language, { month: "short" }).format(new Date(item.monthStart)) : item.month }))}>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#dfe4d6"
              />
              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: "#687269" }}
              />
              <YAxis
                allowDecimals={false}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: "#687269" }}
              />
              <Tooltip
                formatter={(value, name) => [
                  name === "revenue"
                    ? formatCurrency(Number(value), language)
                    : formatNumber(Number(value), language),
                  name === "revenue" ? t("revenue") : t("sales"),
                ]}
              />
              <Area
                type="monotone"
                dataKey="sales"
                name={t("sales")}
                stroke="#ff846c"
                fill="#ff846c"
                fillOpacity={0.12}
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                name={t("revenue")}
                stroke="#9dbf31"
                fill="#9dbf31"
                fillOpacity={0.12}
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      <div className="grid gap-6 xl:grid-cols-3">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>{t("mostLikedBeats")}</CardTitle>
              <p className="mt-1 text-xs text-slate-500">
                {t("audienceConnection")}
              </p>
            </div>
            <Heart className="text-pink-600" size={20} />
          </CardHeader>
          <Table>
            <THead>
              <TR>
                <TH>{t("beat")}</TH>
                <TH>{t("likes")}</TH>
              </TR>
            </THead>
            <TBody>
              {data.topLikedBeats.length === 0 ? (
                <TR>
                  <TD colSpan={2} className="py-10 text-center">
                    {t("noLikesYet")}
                  </TD>
                </TR>
              ) : (
                data.topLikedBeats.map((beat) => (
                  <TR key={beat.beatId}>
                    <TD className="font-medium text-slate-900 dark:text-white">
                      {beat.title}
                    </TD>
                    <TD>
                      <span className="inline-flex items-center gap-1">
                        <Heart
                          size={13}
                          fill="currentColor"
                          className="text-pink-600"
                        />
                        {formatNumber(beat.likes, language)}
                      </span>
                    </TD>
                  </TR>
                ))
              )}
            </TBody>
          </Table>
        </Card>
        <Card className="xl:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>{t("recentSales")}</CardTitle>
              <p className="mt-1 text-xs text-slate-500">
                {t("approvedLicenses")}
              </p>
            </div>
            <ShoppingBag className="text-coral-600" size={20} />
          </CardHeader>
          <Table>
            <THead>
              <TR>
                <TH>{t("beat")}</TH>
                <TH>{t("license")}</TH>
                <TH>{t("date")}</TH>
              </TR>
            </THead>
            <TBody>
              {data.recentSales.length === 0 ? (
                <TR>
                  <TD colSpan={3} className="py-10 text-center">
                    {t("noSales")}
                  </TD>
                </TR>
              ) : (
                data.recentSales.slice(0, 5).map((sale) => (
                  <TR key={`${sale.orderId}-${sale.beatTitle}`}>
                    <TD className="font-medium text-slate-900 dark:text-white">
                      {sale.beatTitle}
                    </TD>
                    <TD>{sale.licenseName}</TD>
                    <TD>
                      {new Intl.DateTimeFormat(language, { dateStyle: "medium", timeStyle: "short" }).format(new Date(sale.createdAt))}
                    </TD>
                  </TR>
                ))
              )}
            </TBody>
          </Table>
        </Card>
      </div>
    </div>
  );
}
