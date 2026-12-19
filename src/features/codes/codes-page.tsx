import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Clock3,
  Copy,
  Link2,
  BarChart3,
  MailCheck,
  KeyRound,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Ticket,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart as RechartsPieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { useLanguage } from "@/providers/language-provider";
import {
  createSubscriptionTickets,
  deleteSubscriptionTicket,
  getSubscriptionTicketAnalytics,
  notifyBeatLimitApproaching,
  getSubscriptionTickets,
  type SubscriptionTicket,
} from "./codes-api";

type TicketFilter = "all" | "available" | "used";

function formatDate(
  value: string | null,
  language: string,
  emptyLabel: string,
) {
  if (!value) return emptyLabel;
  return new Intl.DateTimeFormat(language, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatNumber(value: number, language: string) {
  return new Intl.NumberFormat(language).format(value);
}

export function CodesPage() {
  const { t, language } = useLanguage();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filter, setFilter] = useState<TicketFilter>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [quantity, setQuantity] = useState("10");
  const [plan, setPlan] = useState<"MONTHLY" | "PRO">("MONTHLY");
  const [accessDurationMonths, setAccessDurationMonths] = useState("1");
  const effectivePlan = Number(accessDurationMonths) === 6 ? "PRO" : plan;
  const [beatLimit, setBeatLimit] = useState("20");
  const [createOpen, setCreateOpen] = useState(false);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["subscription-tickets", page, pageSize, debouncedSearch, filter],
    queryFn: () => getSubscriptionTickets(page, pageSize, debouncedSearch, filter),
  });
  const analytics = useQuery({
    queryKey: ["subscription-ticket-analytics"],
    queryFn: getSubscriptionTicketAnalytics,
  });

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [search]);

  const createMutation = useMutation({
    mutationFn: () => createSubscriptionTickets(Number(quantity), effectivePlan, Number(accessDurationMonths), Number(beatLimit)),
    onSuccess: (result) => {
      toast.success(
        `${t("codesGenerated")}: ${formatNumber(result.created, language)}`,
      );
      setCreateOpen(false);
      queryClient.invalidateQueries({ queryKey: ["subscription-tickets"] });
    },
    onError: () => toast.error(t("codesGenerateError")),
  });
  const deleteMutation = useMutation({
    mutationFn: deleteSubscriptionTicket,
    onSuccess: () => {
      toast.success(t("codeDeleted"));
      queryClient.invalidateQueries({ queryKey: ["subscription-tickets"] });
    },
    onError: () => toast.error(t("codeDeleteError")),
  });
  const notifyMutation = useMutation({
    mutationFn: notifyBeatLimitApproaching,
    onSuccess: () => {
      toast.success(t("codesNotifySent"));
    },
    onError: () => toast.error(t("codesNotifyError")),
  });

  useEffect(() => {
    if (isError) toast.error(t("codesLoadError"));
  }, [isError, t]);

  useEffect(() => {
    if (data?.settings?.beatLimit !== undefined && !createOpen) {
      setBeatLimit(String(data.settings.beatLimit));
    }
  }, [createOpen, data?.settings?.beatLimit]);

  const filteredTickets = data?.tickets ?? [];
  const statusChartData = analytics.data?.status.map((item) => ({
    name: item.key === "available" ? t("codesAvailable") : t("codesUsed"),
    value: item.count,
  })) ?? [];
  const planChartData = analytics.data?.plans.map((item) => ({
    name: item.plan === "PRO" ? t("proPlan") : t("monthlyPlan"),
    total: item.total,
    available: item.available,
    used: item.used,
  })) ?? [];
  const countryChartData = analytics.data?.countries.map((item) => ({
    name: item.country ?? t("codesCountryUnavailable"),
    count: item.count,
  })) ?? [];

  async function copyCode(code: string) {
    await navigator.clipboard.writeText(code);
    toast.success(t("codeCopied"));
  }

  async function copyInviteLink(code: string) {
    const url = new URL("/register", import.meta.env.VITE_PUBLIC_APP_URL || "https://mundosonoro.com");
    url.searchParams.set("type", "producer");
    url.searchParams.set("code", code);
    await navigator.clipboard.writeText(url.toString());
    toast.success(t("inviteLinkCopied"));
  }

  function submitCreation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsedQuantity = Number(quantity);
    const parsedMonths = Number(accessDurationMonths);
    const parsedBeatLimit = Number(beatLimit);
    if (
      !Number.isInteger(parsedQuantity) ||
      parsedQuantity < 1 ||
      parsedQuantity > 500
    ) {
      toast.error(t("codesQuantityError"));
      return;
    }
    if (!Number.isInteger(parsedMonths) || parsedMonths < 1 || parsedMonths > 120) {
      toast.error(t("codesDurationError"));
      return;
    }
    if (!Number.isInteger(parsedBeatLimit) || parsedBeatLimit < 1 || parsedBeatLimit > 10_000) {
      toast.error(t("codesBeatLimitError"));
      return;
    }
    createMutation.mutate();
  }

  function requestDelete(ticket: SubscriptionTicket) {
    if (ticket.status !== "AVAILABLE") return;
    if (!window.confirm(t("deleteCodeConfirm"))) return;
    deleteMutation.mutate(ticket.id);
  }

  function resetFilters() {
    setSearch("");
    setDebouncedSearch("");
    setFilter("all");
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t("codes")}
          </h1>
          <p className="mt-1 text-sm text-slate-500">{t("codesDescription")}</p>
        </div>
        <Button type="button" onClick={() => setCreateOpen(true)}>
          <Plus size={16} />
          {t("generateCodes")}
        </Button>
      </div>

      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true" aria-labelledby="create-codes-title">
          <Card className="w-full max-w-lg shadow-2xl">
            <CardHeader className="flex-row items-start justify-between gap-4">
              <div>
                <CardTitle id="create-codes-title">{t("generateCodes")}</CardTitle>
                <p className="mt-1 text-sm text-slate-500">{t("codesModalDescription")}</p>
              </div>
              <Button type="button" variant="ghost" size="icon" onClick={() => setCreateOpen(false)} aria-label={t("cancel")}>
                <X size={18} />
              </Button>
            </CardHeader>
            <CardContent>
              <form className="space-y-4" onSubmit={submitCreation}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    <span className="mb-1 block">{t("codesQuantity")}</span>
                    <Input type="number" min={1} max={500} value={quantity} onChange={(event) => setQuantity(event.target.value)} aria-label={t("codesQuantity")} />
                  </label>
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    <span className="mb-1 block">{t("codesPlan")}</span>
                    <select value={effectivePlan} disabled={Number(accessDurationMonths) === 6} onChange={(event) => setPlan(event.target.value as "MONTHLY" | "PRO")} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-brand-500 disabled:cursor-not-allowed disabled:opacity-70 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200" aria-label={t("codesPlan")}>
                      <option value="MONTHLY">{t("monthlyPlan")}</option>
                      <option value="PRO">{t("proPlan")}</option>
                    </select>
                  </label>
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    <span className="mb-1 block">{t("codesDurationMonths")}</span>
                    <Input type="number" min={1} max={120} value={accessDurationMonths} onChange={(event) => setAccessDurationMonths(event.target.value)} aria-label={t("codesDurationMonths")} />
                  </label>
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    <span className="mb-1 block">{t("codesBeatLimit")}</span>
                    <Input type="number" min={1} max={10_000} value={beatLimit} onChange={(event) => setBeatLimit(event.target.value)} aria-label={t("codesBeatLimit")} />
                    <span className="mt-1 block text-xs font-normal text-slate-500">{t("codesBeatLimitHint")}</span>
                  </label>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setCreateOpen(false)} disabled={createMutation.isPending}>{t("cancel")}</Button>
                  <Button type="submit" disabled={createMutation.isPending}>
                    {createMutation.isPending ? <Loader2 className="animate-spin" size={16} /> : <Plus size={16} />}
                    {t("generateCodes")}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label={t("codesTotal")}
          value={data?.summary.total ?? 0}
          icon={<Ticket size={18} />}
        />
        <StatCard
          label={t("codesAvailable")}
          value={data?.summary.available ?? 0}
          icon={<CheckCircle2 size={18} />}
        />
        <StatCard
          label={t("codesUsed")}
          value={data?.summary.used ?? 0}
          icon={<Clock3 size={18} />}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><BarChart3 size={18} />{t("codesStatusChart")}</CardTitle></CardHeader>
          <CardContent className="h-64">
            {analytics.isLoading ? <div className="flex h-full items-center justify-center"><Loader2 className="animate-spin text-brand-600" /></div> : <ResponsiveContainer width="100%" height="100%"><RechartsPieChart><Pie data={statusChartData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>{statusChartData.map((entry, index) => <Cell key={entry.name} fill={index === 0 ? "#84cc16" : "#94a3b8"} />)}</Pie><Tooltip formatter={(value) => formatNumber(Number(value), language)} /></RechartsPieChart></ResponsiveContainer>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><BarChart3 size={18} />{t("codesPlanChart")}</CardTitle></CardHeader>
          <CardContent className="h-64">
            {analytics.isLoading ? <div className="flex h-full items-center justify-center"><Loader2 className="animate-spin text-brand-600" /></div> : <ResponsiveContainer width="100%" height="100%"><BarChart data={planChartData}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" tickLine={false} axisLine={false} /><YAxis allowDecimals={false} tickLine={false} axisLine={false} tickFormatter={(value: number) => formatNumber(value, language)} /><Tooltip formatter={(value) => formatNumber(Number(value), language)} /><Bar dataKey="available" name={t("codesAvailable")} stackId="codes" fill="#84cc16" /><Bar dataKey="used" name={t("codesUsed")} stackId="codes" fill="#94a3b8" /></BarChart></ResponsiveContainer>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><BarChart3 size={18} />{t("codesCountryChart")}</CardTitle></CardHeader>
          <CardContent className="h-64">
            {!analytics.data?.countryDataAvailable ? <p className="flex h-full items-center justify-center text-center text-sm text-slate-500">{t("codesCountryUnavailableHint")}</p> : <ResponsiveContainer width="100%" height="100%"><BarChart data={countryChartData} layout="vertical" margin={{ left: 12, right: 12 }}><CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} /><YAxis type="category" dataKey="name" width={110} tickLine={false} axisLine={false} /><Tooltip formatter={(value) => formatNumber(Number(value), language)} /><Bar dataKey="count" name={t("codesUsersByCountry")} fill="#38bdf8" radius={[0, 5, 5, 0]} /></BarChart></ResponsiveContainer>}
          </CardContent>
        </Card>
        <Card className="xl:col-span-3">
          <CardHeader><CardTitle className="flex items-center gap-2"><MailCheck size={18} />{t("codesNearLimit")}</CardTitle><p className="text-xs text-slate-500">{t("codesNearLimitHint")}</p></CardHeader>
          <CardContent>
            {analytics.isLoading ? <div className="flex justify-center py-10"><Loader2 className="animate-spin text-brand-600" /></div> : !analytics.data?.nearLimitUsers.length ? <p className="py-10 text-center text-sm text-slate-500">{t("codesNoNearLimitUsers")}</p> : <div className="space-y-3">{analytics.data.nearLimitUsers.map((user) => <div key={user.userId} className="flex flex-col gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-700 md:flex-row md:items-center md:justify-between"><div className="min-w-0"><p className="font-medium text-slate-900 dark:text-white">{user.displayName}</p><p className="text-xs text-slate-500">{user.email}</p><div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full bg-amber-500" style={{ width: `${user.percentage}%` }} /></div><p className="mt-1 text-xs text-slate-500">{formatNumber(user.beatCount, language)} / {formatNumber(user.beatLimit, language)} · {formatNumber(user.remaining, language)} {t("codesRemaining")}</p></div><Button size="sm" variant="outline" disabled={notifyMutation.isPending} onClick={() => notifyMutation.mutate(user.userId)}><MailCheck size={15} />{t("codesNotifyUser")}</Button></div>)}</div>}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-col items-stretch gap-4 md:flex-row md:items-center">
          <div>
            <CardTitle>{t("codesList")}</CardTitle>
            <p className="mt-1 text-xs text-slate-500">{t("codesListHint")}</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative sm:w-64">
              <Search
                className="absolute left-3 top-2.5 text-slate-400"
                size={17}
              />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t("searchCodes")}
                className="pl-9"
              />
            </div>
            <select
              value={filter}
              onChange={(event) => {
                setFilter(event.target.value as TicketFilter);
                setPage(1);
              }}
              aria-label={t("filterCodes")}
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <option value="all">{t("allCodes")}</option>
              <option value="available">{t("notUsed")}</option>
              <option value="used">{t("codesUsed")}</option>
            </select>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={resetFilters}
              aria-label={t("resetCodes")}
              title={t("resetCodes")}
            >
              <RotateCcw size={16} />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => void refetch()}
              aria-label={t("refreshCodes")}
              title={t("refreshCodes")}
            >
              <RefreshCw size={16} />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="animate-spin text-brand-600" />
            </div>
          ) : isError ? (
            <div className="flex flex-col items-center gap-4 py-12 text-center">
              <XCircle className="text-red-500" size={30} />
              <p className="text-sm text-red-600">{t("codesLoadError")}</p>
              <Button variant="outline" onClick={() => void refetch()}>
                <RefreshCw size={16} />
                {t("retry")}
              </Button>
            </div>
          ) : filteredTickets.length === 0 ? (
            <div className="py-12 text-center">
              <KeyRound className="mx-auto text-slate-300" size={30} />
              <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">
                {t("noCodes")}
              </p>
            </div>
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>{t("code")}</TH>
                  <TH>{t("codesPlan")}</TH>
                  <TH>{t("codesDuration")}</TH>
                  <TH>{t("codesBeatLimit")}</TH>
                  <TH>{t("status")}</TH>
                  <TH>{t("usedBy")}</TH>
                  <TH>{t("usedAt")}</TH>
                  <TH>{t("createdAt")}</TH>
                  <TH>
                    <span className="sr-only">{t("actions")}</span>
                  </TH>
                </TR>
              </THead>
              <TBody>
                {filteredTickets.map((ticket) => (
                  <CodeRow
                    key={ticket.id}
                    ticket={ticket}
                    language={language}
                    onCopy={() => void copyCode(ticket.code)}
                    onCopyInvite={ticket.status === "AVAILABLE" && ticket.accessDurationMonths === 6 ? () => void copyInviteLink(ticket.code) : undefined}
                    onDelete={() => requestDelete(ticket)}
                    deleting={deleteMutation.isPending}
                    t={t}
                  />
                ))}
              </TBody>
            </Table>
          )}
          {!isLoading && !isError && data && (
            <PaginationControls
              page={data.pagination.page}
              pageSize={data.pagination.pageSize}
              total={data.pagination.total}
              totalPages={data.pagination.totalPages}
              language={language}
              t={t}
              onPageChange={setPage}
              onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: ReactNode;
}) {
  return (
    <Card>
      <CardContent className="flex items-center justify-between p-5">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            {label}
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {value}
          </p>
        </div>
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10">
          {icon}
        </span>
      </CardContent>
    </Card>
  );
}

function CodeRow({
  ticket,
  language,
  onCopy,
  onCopyInvite,
  onDelete,
  deleting,
  t,
}: {
  ticket: SubscriptionTicket;
  language: string;
  onCopy: () => void;
  onCopyInvite?: () => void;
  onDelete: () => void;
  deleting: boolean;
  t: (key: string) => string;
}) {
  return (
    <TR>
      <TD>
        <span className="font-mono text-sm font-semibold tracking-wider text-slate-900 dark:text-white">
          {ticket.code}
        </span>
      </TD>
      <TD>{ticket.plan === "PRO" ? t("proPlan") : t("monthlyPlan")}</TD>
      <TD>{formatNumber(ticket.accessDurationMonths, language)} {ticket.accessDurationMonths === 1 ? t("monthUnit") : t("monthsUnit")}</TD>
      <TD>{formatNumber(ticket.beatLimit, language)}</TD>
      <TD>
        <Badge
          className={
            ticket.status === "AVAILABLE"
              ? "bg-emerald-100 text-emerald-700"
              : "bg-slate-100 text-slate-600"
          }
        >
          {ticket.status === "AVAILABLE" ? t("available") : t("used")}
        </Badge>
      </TD>
      <TD>
        {ticket.usedBy ? (
          <div>
            <p className="font-medium text-slate-900 dark:text-white">
              {ticket.usedBy.displayName}
            </p>
            <p className="text-xs text-slate-500">{ticket.usedBy.email}</p>
          </div>
        ) : (
          <span className="text-slate-400">
            {ticket.status === "USED" ? t("userUnavailable") : t("notUsed")}
          </span>
        )}
      </TD>
      <TD>{formatDate(ticket.usedAt, language, t("notAvailable"))}</TD>
      <TD>{formatDate(ticket.createdAt, language, t("notAvailable"))}</TD>
      <TD className="text-right">
        {onCopyInvite && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onCopyInvite}
            aria-label={`${t("copyInviteLink")} ${ticket.code}`}
            title={t("copyInviteLink")}
          >
            <Link2 size={16} />
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onCopy}
          aria-label={`${t("copyCode")} ${ticket.code}`}
          title={t("copyCode")}
        >
          <Copy size={16} />
        </Button>
        {ticket.status === "AVAILABLE" && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onDelete}
            disabled={deleting}
            aria-label={`${t("delete")} ${ticket.code}`}
            title={t("delete")}
          >
            <Trash2 size={16} />
          </Button>
        )}
      </TD>
    </TR>
  );
}
