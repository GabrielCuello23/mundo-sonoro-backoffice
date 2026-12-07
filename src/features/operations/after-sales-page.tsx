import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BadgeAlert,
  CheckCircle2,
  Clock3,
  Plus,
  RefreshCw,
  Search,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { apiClient } from "@/lib/api-client";
import { useLanguage } from "@/providers/language-provider";

type CaseType = "REFUND" | "CHARGEBACK" | "DISPUTE" | "RIGHTS_CLAIM";
type CaseStatus =
  "OPEN" | "IN_REVIEW" | "WAITING_ON_CUSTOMER" | "RESOLVED" | "REJECTED";
type AfterSalesCase = {
  id: string;
  type: CaseType;
  status: CaseStatus;
  subject: string;
  description: string;
  contactEmail: string;
  amountCents: number | null;
  currency: string | null;
  internalNote: string | null;
  orderId: string | null;
  paymentId: string | null;
  createdAt: string;
  updatedAt: string;
  order: {
    id: string;
    status: string;
    totalCents: number;
    currency: string;
  } | null;
  payment: {
    id: string;
    provider: string;
    providerPaymentId: string | null;
    status: string;
  } | null;
};
type CaseList = {
  items: AfterSalesCase[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
  stats: { open: number; inReview: number; resolved: number };
};
type CaseDraft = {
  type: CaseType;
  subject: string;
  contactEmail: string;
  description: string;
  amount: string;
  currency: string;
  orderId: string;
  paymentId: string;
};

const initialDraft: CaseDraft = {
  type: "REFUND",
  subject: "",
  contactEmail: "",
  description: "",
  amount: "",
  currency: "ARS",
  orderId: "",
  paymentId: "",
};
const typeOptions: CaseType[] = [
  "REFUND",
  "CHARGEBACK",
  "DISPUTE",
  "RIGHTS_CLAIM",
];
const statusOptions: CaseStatus[] = [
  "OPEN",
  "IN_REVIEW",
  "WAITING_ON_CUSTOMER",
  "RESOLVED",
  "REJECTED",
];
const typeLabel: Record<CaseType, string> = {
  REFUND: "caseTypeRefund",
  CHARGEBACK: "caseTypeChargeback",
  DISPUTE: "caseTypeDispute",
  RIGHTS_CLAIM: "caseTypeRightsClaim",
};
const statusLabel: Record<CaseStatus, string> = {
  OPEN: "caseStatusOpen",
  IN_REVIEW: "caseStatusInReview",
  WAITING_ON_CUSTOMER: "caseStatusWaiting",
  RESOLVED: "caseStatusResolved",
  REJECTED: "caseStatusRejected",
};

async function getCases(page: number, pageSize: number, type: string, status: string, q: string) {
  const response = await apiClient.get<CaseList>("/admin/after-sales/cases", {
    params: {
      page,
      pageSize,
      ...(type ? { type } : {}),
      ...(status ? { status } : {}),
      ...(q ? { q } : {}),
    },
  });
  return response.data;
}

export function AfterSalesPage() {
  const { t, language } = useLanguage();
  const client = useQueryClient();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [draft, setDraft] = useState<CaseDraft>(initialDraft);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [noteCaseId, setNoteCaseId] = useState<string | null>(null);
  const queryKey = ["after-sales-cases", page, pageSize, type, status, search];
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey,
    queryFn: () => getCases(page, pageSize, type, status, search),
  });
  const invalidate = () =>
    client.invalidateQueries({ queryKey: ["after-sales-cases"] });
  const createMutation = useMutation({
    mutationFn: async (payload: CaseDraft) =>
      apiClient.post("/admin/after-sales/cases", {
        type: payload.type,
        subject: payload.subject.trim(),
        contactEmail: payload.contactEmail.trim(),
        description: payload.description.trim(),
        ...(payload.amount !== ""
          ? { amountCents: Math.round(Number(payload.amount) * 100) }
          : {}),
        ...(payload.currency
          ? { currency: payload.currency.toUpperCase() }
          : {}),
        ...(payload.orderId.trim() ? { orderId: payload.orderId.trim() } : {}),
        ...(payload.paymentId.trim()
          ? { paymentId: payload.paymentId.trim() }
          : {}),
      }),
    onSuccess: () => {
      toast.success(t("caseCreated"));
      setShowCreate(false);
      setDraft(initialDraft);
      void invalidate();
    },
    onError: () => toast.error(t("caseSaveError")),
  });
  const updateMutation = useMutation({
    mutationFn: async (input: {
      id: string;
      status?: CaseStatus;
      internalNote?: string;
    }) =>
      apiClient.patch(`/admin/after-sales/cases/${input.id}`, {
        ...(input.status ? { status: input.status } : {}),
        ...(input.internalNote !== undefined
          ? { internalNote: input.internalNote }
          : {}),
      }),
    onSuccess: () => {
      toast.success(t("caseUpdated"));
      setNoteCaseId(null);
      void invalidate();
    },
    onError: () => toast.error(t("caseSaveError")),
  });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (
      !draft.subject.trim() ||
      !draft.contactEmail.trim() ||
      !draft.description.trim()
    )
      return;
    createMutation.mutate(draft);
  };
  const formatDate = (value: string) =>
    new Intl.DateTimeFormat(language, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  const formatMoney = (amount: number, currency: string) =>
    new Intl.NumberFormat(language, { style: "currency", currency }).format(
      amount / 100,
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t("afterSalesTitle")}
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-500">
            {t("afterSalesDescription")}
          </p>
        </div>
        <Button onClick={() => setShowCreate((current) => !current)}>
          <Plus size={16} />
          {t("newCase")}
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard
          title={t("openCases")}
          value={data?.stats.open ?? 0}
          icon={<BadgeAlert size={19} />}
        />
        <SummaryCard
          title={t("casesInReview")}
          value={data?.stats.inReview ?? 0}
          icon={<Clock3 size={19} />}
        />
        <SummaryCard
          title={t("resolvedCases")}
          value={data?.stats.resolved ?? 0}
          icon={<CheckCircle2 size={19} />}
        />
      </div>

      {showCreate && (
        <Card>
          <CardHeader>
            <CardTitle>{t("newCase")}</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="grid gap-4 md:grid-cols-2" onSubmit={submit}>
              <Field label={t("caseType")}>
                <select
                  className={selectClass}
                  value={draft.type}
                  onChange={(event) =>
                    setDraft({ ...draft, type: event.target.value as CaseType })
                  }
                >
                  {typeOptions.map((option) => (
                    <option key={option} value={option}>
                      {t(typeLabel[option])}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={t("caseSubject")}>
                <Input
                  required
                  maxLength={180}
                  value={draft.subject}
                  onChange={(event) =>
                    setDraft({ ...draft, subject: event.target.value })
                  }
                />
              </Field>
              <Field label={t("contactEmail")}>
                <Input
                  required
                  type="email"
                  maxLength={320}
                  value={draft.contactEmail}
                  onChange={(event) =>
                    setDraft({ ...draft, contactEmail: event.target.value })
                  }
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label={t("amountOptional")}>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={draft.amount}
                    onChange={(event) =>
                      setDraft({ ...draft, amount: event.target.value })
                    }
                  />
                </Field>
                <Field label={t("currency")}>
                  <Input
                    maxLength={3}
                    value={draft.currency}
                    onChange={(event) =>
                      setDraft({ ...draft, currency: event.target.value })
                    }
                  />
                </Field>
              </div>
              <Field label={t("orderIdOptional")}>
                <Input
                  value={draft.orderId}
                  onChange={(event) =>
                    setDraft({ ...draft, orderId: event.target.value })
                  }
                />
              </Field>
              <Field label={t("paymentIdOptional")}>
                <Input
                  value={draft.paymentId}
                  onChange={(event) =>
                    setDraft({ ...draft, paymentId: event.target.value })
                  }
                />
              </Field>
              <div className="md:col-span-2">
                <Field label={t("caseDescription")}>
                  <textarea
                    required
                    maxLength={10000}
                    rows={4}
                    className={textareaClass}
                    value={draft.description}
                    onChange={(event) =>
                      setDraft({ ...draft, description: event.target.value })
                    }
                  />
                </Field>
              </div>
              <div className="flex gap-2 md:col-span-2">
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? t("saving") : t("createCase")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowCreate(false)}
                >
                  {t("cancel")}
                </Button>
              </div>
              <p className="text-xs text-slate-500 md:col-span-2">
                {t("caseLinkHint")}
              </p>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div>
            <CardTitle>{t("caseQueue")}</CardTitle>
            <p className="mt-1 text-xs text-slate-500">{t("caseQueueHint")}</p>
          </div>
          <BadgeAlert className="text-brand-600" size={21} />
        </CardHeader>
        <CardContent>
          <div className="mb-5 grid gap-3 md:grid-cols-[1fr_220px_220px]">
            <div className="relative">
              <Search
                className="absolute left-3 top-3 text-slate-400"
                size={16}
              />
              <Input
                className="pl-9"
                aria-label={t("searchCases")}
                placeholder={t("searchCases")}
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
              />
            </div>
            <select
              className={selectClass}
              aria-label={t("caseTypeFilter")}
              value={type}
              onChange={(event) => {
                setType(event.target.value);
                setPage(1);
              }}
            >
              <option value="">{t("allCaseTypes")}</option>
              {typeOptions.map((item) => (
                <option key={item} value={item}>
                  {t(typeLabel[item])}
                </option>
              ))}
            </select>
            <select
              className={selectClass}
              aria-label={t("caseStatusFilter")}
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
            >
              <option value="">{t("allCaseStatuses")}</option>
              {statusOptions.map((item) => (
                <option key={item} value={item}>
                  {t(statusLabel[item])}
                </option>
              ))}
            </select>
          </div>
          {isLoading ? (
            <p className="py-10 text-center text-sm text-slate-500">
              {t("loadingCases")}
            </p>
          ) : isError ? (
            <div className="flex flex-col items-center gap-4 py-12 text-center">
              <XCircle className="text-red-500" size={30} />
              <p className="text-sm text-red-600">{t("casesLoadError")}</p>
              <Button variant="outline" onClick={() => void refetch()}>
                <RefreshCw size={16} />
                {t("retry")}
              </Button>
            </div>
          ) : !data?.items.length ? (
            <p className="py-12 text-center text-sm text-slate-500">
              {t("noCases")}
            </p>
          ) : (
            <div className="space-y-3">
              {data.items.map((item) => (
                <article
                  key={item.id}
                  className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"
                >
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge className="bg-slate-100 text-slate-700">
                          {t(typeLabel[item.type])}
                        </Badge>
                        <h3 className="font-semibold text-slate-900 dark:text-white">
                          {item.subject}
                        </h3>
                      </div>
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                        {item.contactEmail} · {formatDate(item.updatedAt)}
                      </p>
                      <p className="mt-3 whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-300">
                        {item.description}
                      </p>
                      {(item.order ||
                        item.payment ||
                        item.amountCents !== null) && (
                        <p className="mt-3 text-xs text-slate-500">
                          {item.order
                            ? `${t("orderLabel")} #${item.order.id.slice(0, 8).toUpperCase()}`
                            : item.payment
                              ? `${t("paymentLabel")} #${item.payment.id.slice(0, 8).toUpperCase()}`
                              : ""}
                          {item.amountCents !== null
                            ? ` · ${formatMoney(item.amountCents, item.currency || "ARS")}`
                            : ""}
                          {item.payment ? ` · ${item.payment.status}` : ""}
                        </p>
                      )}
                    </div>
                    <label className="w-full shrink-0 text-xs font-medium text-slate-500 lg:w-56">
                      {t("caseStatus")}
                      <select
                        className={`${selectClass} mt-1`}
                        value={item.status}
                        disabled={updateMutation.isPending}
                        onChange={(event) =>
                          updateMutation.mutate({
                            id: item.id,
                            status: event.target.value as CaseStatus,
                          })
                        }
                      >
                        {statusOptions.map((option) => (
                          <option key={option} value={option}>
                            {t(statusLabel[option])}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  {noteCaseId === item.id ? (
                    <div className="mt-4 space-y-2">
                      <label className="block text-xs font-medium text-slate-500">
                        {t("internalNote")}
                        <textarea
                          rows={2}
                          maxLength={10000}
                          className={`${textareaClass} mt-1`}
                          value={notes[item.id] ?? item.internalNote ?? ""}
                          onChange={(event) =>
                            setNotes({
                              ...notes,
                              [item.id]: event.target.value,
                            })
                          }
                        />
                      </label>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          disabled={updateMutation.isPending}
                          onClick={() =>
                            updateMutation.mutate({
                              id: item.id,
                              internalNote:
                                notes[item.id] ?? item.internalNote ?? "",
                            })
                          }
                        >
                          {t("saveNote")}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setNoteCaseId(null)}
                        >
                          {t("cancel")}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-slate-500">
                        {item.internalNote
                          ? `${t("internalNote")}: ${item.internalNote}`
                          : t("noInternalNote")}
                      </p>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setNoteCaseId(item.id);
                          setNotes({
                            ...notes,
                            [item.id]: item.internalNote ?? "",
                          });
                        }}
                      >
                        {t(item.internalNote ? "editNote" : "addNote")}
                      </Button>
                    </div>
                  )}
                </article>
              ))}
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
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

const selectClass =
  "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200";
const textareaClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white";

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1 text-xs font-medium text-slate-500">
      {label}
      {children}
    </label>
  );
}

function SummaryCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
}) {
  const { language } = useLanguage();
  return (
    <Card>
      <CardContent className="flex items-center justify-between p-5">
        <div>
          <p className="text-sm text-slate-500">{title}</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {new Intl.NumberFormat(language).format(value)}
          </p>
        </div>
        <span className="rounded-xl bg-brand-50 p-3 text-brand-700 dark:bg-brand-950 dark:text-brand-300">
          {icon}
        </span>
      </CardContent>
    </Card>
  );
}
