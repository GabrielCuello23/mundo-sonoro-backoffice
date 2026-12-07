import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  Clock3,
  Disc3,
  DollarSign,
  PackageCheck,
  Trophy,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { capitalizeFirstLetter, formatCurrency, formatNumber } from "@/lib/utils";
import type { DashboardStats, RecentBeat } from "@/types";
import { getDashboard } from "./dashboard-api";
import { ProducerDashboardPage } from "./producer-dashboard-page";
import { BuyerDashboardPage } from "./buyer-dashboard-page";
import { useAuthStore } from "@/stores/auth-store";
import { useLanguage } from "@/providers/language-provider";
import { getBusinessOverview } from "@/features/admin-tools/admin-tools-api";

const statusStyles: Record<RecentBeat["status"], string> = {
  DRAFT: "bg-amber-50 text-amber-700",
  PUBLISHED: "bg-emerald-50 text-emerald-700",
  ARCHIVED: "bg-slate-100 text-slate-600",
};

function dateInputValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function DashboardPage() {
  const role = useAuthStore((state) => state.user?.role);
  if (role === "producer") return <ProducerDashboardPage />;
  if (role === "buyer") return <BuyerDashboardPage />;
  return <AdminDashboardPage />;
}

function AdminDashboardPage() {
  const { t, language } = useLanguage();
  const [periodTo, setPeriodTo] = useState(() => dateInputValue(new Date()));
  const [periodFrom, setPeriodFrom] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() - 29);
    return dateInputValue(date);
  });
  const [rewardPage, setRewardPage] = useState(1);
  const [rewardPageSize, setRewardPageSize] = useState(5);
  const [showAllRewards, setShowAllRewards] = useState(false);
  const { data, isLoading, isError } = useQuery({
    queryKey: ["dashboard"],
    queryFn: getDashboard,
  });
  const businessQuery = useQuery({
    queryKey: ["admin-business-overview", periodFrom, periodTo],
    queryFn: () => getBusinessOverview(periodFrom, periodTo),
    enabled: Boolean(periodFrom && periodTo && periodFrom <= periodTo),
  });
  if (isLoading || !data)
    return (
      <div className="space-y-6">
        <div className="h-10 w-64 animate-pulse rounded bg-slate-200" />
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
  if (isError)
    return (
      <Card>
        <CardContent className="py-16 text-center text-sm text-red-600">
          {t("dashboardLoadError")}
        </CardContent>
      </Card>
    );
  const statusLabels: Record<RecentBeat["status"], string> = {
    DRAFT: t("draft"),
    PUBLISHED: t("published"),
    ARCHIVED: t("archived"),
  };
  const rewardPages = Math.max(1, Math.ceil(data.rewardsTop.length / rewardPageSize));
  const visibleRewards = showAllRewards
    ? data.rewardsTop
    : data.rewardsTop.slice((rewardPage - 1) * rewardPageSize, rewardPage * rewardPageSize);
  const cards = [
    {
      label: t("grossRevenue"),
      icon: DollarSign,
      value: (stats: DashboardStats) => formatCurrency(stats.grossRevenue),
      change: (stats: DashboardStats) => stats.revenueChange,
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      label: t("ordersLabel"),
      icon: PackageCheck,
      value: (stats: DashboardStats) => formatNumber(stats.orders),
      change: (stats: DashboardStats) => stats.ordersChange,
      color: "bg-coral-50 text-coral-600",
    },
    {
      label: t("publishedBeats"),
      icon: Disc3,
      value: (stats: DashboardStats) => formatNumber(stats.publishedBeats),
      change: () => null,
      color: "bg-mint-50 text-mint-700",
    },
    {
      label: t("pendingReviews"),
      icon: Clock3,
      value: (stats: DashboardStats) => formatNumber(stats.pendingReviews),
      change: () => null,
      color: "bg-amber-50 text-amber-600",
    },
  ] as const;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t("dashboard")}
        </h1>
        <p className="mt-1 text-sm text-slate-500">{t("dashboardSummary")}</p>
      </div>
      <Card>
        <CardHeader className="flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <CardTitle>{t("businessDashboard")}</CardTitle>
            <p className="mt-1 text-xs text-slate-500">{t("businessDashboardHint")}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:w-72">
            <label className="text-xs font-medium text-slate-500">
              <span className="mb-1 block">{t("fromDate")}</span>
              <Input type="date" value={periodFrom} max={periodTo} onChange={(event) => setPeriodFrom(event.target.value)} />
            </label>
            <label className="text-xs font-medium text-slate-500">
              <span className="mb-1 block">{t("toDate")}</span>
              <Input type="date" value={periodTo} min={periodFrom} max={dateInputValue(new Date())} onChange={(event) => setPeriodTo(event.target.value)} />
            </label>
          </div>
        </CardHeader>
        <CardContent>
          {businessQuery.isLoading ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 8 }, (_, index) => (
                <div key={index} className="h-24 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
              ))}
            </div>
          ) : businessQuery.isError ? (
            <p className="py-6 text-center text-sm text-red-600">{t("businessDashboardError")}</p>
          ) : businessQuery.data ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {[
                [t("newUsers"), businessQuery.data.newUsers],
                [t("newProducers"), businessQuery.data.newProducers],
                [t("activeSubscriptions"), businessQuery.data.activeSubscriptions],
                [t("activeTrials"), businessQuery.data.activeTrials],
                [t("trialConversions"), businessQuery.data.trialConversions],
                [t("subscriptionRenewals"), businessQuery.data.renewals],
                [t("subscriptionChurn"), businessQuery.data.churnedSubscriptions],
                [t("subscriptionRevenue"), Object.entries(businessQuery.data.subscriptionRevenue).map(([currency, amount]) => new Intl.NumberFormat(language, { style: "currency", currency, maximumFractionDigits: 0 }).format(amount)).join(" · ") || "—"],
              ].map(([label, value]) => (
                <div key={String(label)} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                  <p className="text-xs text-slate-500">{label}</p>
                  <p className="mt-2 text-xl font-bold text-slate-900 dark:text-white">
                    {typeof value === "number" ? new Intl.NumberFormat(language).format(value) : value}
                  </p>
                </div>
              ))}
            </div>
          ) : null}
        </CardContent>
      </Card>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, icon: Icon, value, change, color }) => {
          const percentage = change(data.stats);
          return (
            <Card key={label}>
              <CardContent className="pt-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-slate-500">{label}</p>
                    <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                      {value(data.stats)}
                    </p>
                  </div>
                  <div className={`rounded-lg p-2.5 ${color}`}>
                    <Icon size={20} />
                  </div>
                </div>
                {percentage !== null && (
                  <p className="mt-4 flex items-center gap-1 text-xs font-medium text-emerald-600">
                    <ArrowUpRight size={14} />
                    {percentage}%{" "}
                    <span className="font-normal text-slate-400">
                      {t("previousMonth")}
                    </span>
                  </p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
      <div className="grid gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader>
            <div>
              <CardTitle>{t("beatPublications")}</CardTitle>
              <p className="mt-1 text-xs text-slate-500">
                {t("lastTenMonths")}
              </p>
            </div>
            <Disc3 className="text-brand-600" size={20} />
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={290}>
              <BarChart data={data.publicationTrend} barSize={24}>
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
                  tickFormatter={(value) => formatNumber(Number(value))}
                />
                <Tooltip formatter={(value) => formatNumber(Number(value))} />
                <Bar
                  dataKey="publishedBeats"
                  name={t("publishedBeats")}
                  fill="#9dbf31"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="xl:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>{t("recentActivity")}</CardTitle>
              <p className="mt-1 text-xs text-slate-500">{t("latestBeats")}</p>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            {data.recentBeats.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                {t("noBeats")}
              </p>
            ) : (
              data.recentBeats.slice(0, 4).map((beat) => (
                <div
                  key={beat.id}
                  className="flex items-start justify-between gap-3"
                >
                  <div className="flex min-w-0 gap-3">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800">
                      <Disc3 size={15} />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                        {beat.title}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {beat.producer}
                      </p>
                    </div>
                  </div>
                  <Badge className={statusStyles[beat.status]}>
                    {statusLabels[beat.status]}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2"><Trophy className="text-amber-500" size={20} /> {t("rewardTopTitle")}</CardTitle>
            <p className="mt-1 text-xs text-slate-500">{t("rewardTopDescription")}</p>
          </div>
        </CardHeader>
        <Table>
          <THead>
            <TR>
              <TH>#</TH>
              <TH>{t("producer")}</TH>
              <TH>{t("code")}</TH>
              <TH>{t("points")}</TH>
            </TR>
          </THead>
          <TBody>
            {data.rewardsTop.length === 0 ? <TR><TD colSpan={4} className="py-10 text-center">{t("noRewardProducers")}</TD></TR> : visibleRewards.map((producer) => <TR key={producer.id}><TD className="font-bold text-slate-500">{producer.rank}</TD><TD><div className="font-medium text-slate-900 dark:text-white">{capitalizeFirstLetter(producer.displayName)}</div><div className="text-xs text-slate-500">{producer.username ? `@${producer.username}` : t("noPublicUsername")}</div></TD><TD><Badge className="bg-brand-50 font-mono text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">{producer.referralCode ?? '—'}</Badge></TD><TD className="font-bold text-slate-900 dark:text-white">{formatNumber(producer.points)}</TD></TR>)}
          </TBody>
        </Table>
        {data.rewardsTop.length > rewardPageSize && (
          <CardContent className="pt-0">
            <div className="flex justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowAllRewards((current) => !current);
                  setRewardPage(1);
                }}
              >
                {showAllRewards ? t("enableRewardsPagination") : t("expandRewardsList")}
              </Button>
            </div>
            {!showAllRewards && (
              <PaginationControls
                page={rewardPage}
                pageSize={rewardPageSize}
                total={data.rewardsTop.length}
                totalPages={rewardPages}
                language={language}
                t={t}
                onPageChange={setRewardPage}
                onPageSizeChange={(size) => { setRewardPageSize(size); setRewardPage(1); }}
              />
            )}
          </CardContent>
        )}
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t("latestBeatsTitle")}</CardTitle>
        </CardHeader>
        <Table>
          <THead>
            <TR>
              <TH>{t("beat")}</TH>
              <TH>{t("producer")}</TH>
              <TH>{t("date")}</TH>
              <TH>{t("status")}</TH>
            </TR>
          </THead>
          <TBody>
            {data.recentBeats.length === 0 ? (
              <TR>
                <TD colSpan={4} className="py-10 text-center">
                  {t("noBeats")}
                </TD>
              </TR>
            ) : (
              data.recentBeats.map((beat) => (
                <TR key={beat.id}>
                  <TD className="font-medium text-slate-900 dark:text-white">
                    {beat.title}
                  </TD>
                  <TD>{beat.producer}</TD>
                  <TD>
                    {new Intl.DateTimeFormat(language, {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    }).format(new Date(beat.createdAt))}
                  </TD>
                  <TD>
                    <Badge className={statusStyles[beat.status]}>
                      {statusLabels[beat.status]}
                    </Badge>
                  </TD>
                </TR>
              ))
            )}
          </TBody>
        </Table>
      </Card>
    </div>
  );
}
