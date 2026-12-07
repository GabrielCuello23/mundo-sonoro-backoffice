import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Loader2,
  Power,
  Search,
  ShieldCheck,
  UserRound,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getApiErrorMessage } from "@/lib/auth";
import {
  getUsers,
  updateUserRole,
  updateUserStatus,
  type ManagedUser,
  type ManagedUserRole,
} from "./users-api";
import { useAuthStore } from "@/stores/auth-store";
import { useLanguage } from "@/providers/language-provider";
import { capitalizeFirstLetter } from "@/lib/utils";
import { PaginationControls } from "@/components/shared/pagination-controls";

const DEFAULT_PAGE_SIZE = 5;

function formatDate(value: string, language: string): string {
  return new Intl.DateTimeFormat(language, { dateStyle: "medium" }).format(
    new Date(value),
  );
}

export function UsersPage() {
  const { t, language } = useLanguage();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const currentUser = useAuthStore((state) => state.user);
  const {
    data,
    isLoading,
    isError,
    error: usersError,
  } = useQuery({
    queryKey: ["users", page, pageSize, debouncedSearch],
    queryFn: () => getUsers(page, pageSize, debouncedSearch),
  });
  const users = data?.items ?? [];
  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [search]);
  useEffect(() => {
    if (usersError) toast.error(getApiErrorMessage(usersError));
  }, [usersError]);
  useEffect(() => {
    const totalPages = data?.pagination.totalPages ?? 0;
    if (totalPages > 0 && page > totalPages) setPage(totalPages);
  }, [data?.pagination.totalPages, page]);
  const roleMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: ManagedUserRole }) =>
      updateUserRole(id, role),
    onSuccess: () => {
      toast.success(t("roleUpdated"));
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: ["producers"] });
    },
    onError: (mutationError) => toast.error(getApiErrorMessage(mutationError)),
  });
  const statusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      updateUserStatus(id, isActive),
    onSuccess: () => {
      toast.success(t("userStatusUpdated"));
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: ["producers"] });
    },
    onError: (mutationError) => toast.error(getApiErrorMessage(mutationError)),
  });
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t("users")}
          </h1>
          <p className="mt-1 text-sm text-slate-500">{t("usersDescription")}</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search
            className="absolute left-3 top-2.5 text-slate-400"
            size={17}
          />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="pl-9"
            placeholder={t("searchUser")}
          />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label={t("users")}
          value={data?.summary.total ?? 0}
          icon={<Users size={18} />}
        />
        <StatCard
          label={t("producers")}
          value={data?.summary.producers ?? 0}
          icon={<ShieldCheck size={18} />}
        />
        <StatCard
          label={t("active")}
          value={data?.summary.active ?? 0}
          icon={<UserRound size={18} />}
        />
      </div>
      <Card>
        <CardHeader>
          <div>
            <CardTitle>{t("usersList")}</CardTitle>
            <p className="mt-1 text-xs text-slate-500">{t("usersListHint")}</p>
          </div>
          <Users className="text-brand-600" size={21} />
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="animate-spin text-brand-600" />
            </div>
          ) : isError ? null : users.length === 0 ? (
            <div className="py-10 text-center">
              <UserRound className="mx-auto text-slate-300" size={30} />
              <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">
                {t("noUsers")}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {users.map((user) => (
                <UserRow
                  key={user.id}
                  user={user}
                  isSelf={user.id === currentUser?.id}
                  saving={roleMutation.isPending || statusMutation.isPending}
                  onRoleChange={(role) =>
                    roleMutation.mutate({ id: user.id, role })
                  }
                  onStatusChange={(isActive) =>
                    statusMutation.mutate({ id: user.id, isActive })
                  }
                  t={t}
                  language={language}
                />
              ))}
            </div>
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

function UserRow({
  user,
  isSelf,
  saving,
  onRoleChange,
  onStatusChange,
  t,
  language,
}: {
  user: ManagedUser;
  isSelf: boolean;
  saving: boolean;
  onRoleChange: (role: ManagedUserRole) => void;
  onStatusChange: (isActive: boolean) => void;
  t: (key: string) => string;
  language: string;
}) {
  const roleLabels: Record<ManagedUserRole, string> = {
    BUYER: t("buyer"),
    PRODUCER: t("producerRole"),
    STAFF: t("staff"),
    SUPERADMIN: t("superadmin"),
    ADMIN: t("legacyAdmin"),
  };
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 dark:border-slate-700 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
          {capitalizeFirstLetter(user.displayName).slice(0, 1)}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-800 dark:text-white">
            {capitalizeFirstLetter(user.displayName)}
          </p>
          <p className="mt-1 truncate text-xs text-slate-500">
            {user.email}
            {user.username ? ` · @${user.username}` : ""}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {t("registered")} {formatDate(user.createdAt, language)}
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
        <Badge
          className={
            user.isActive
              ? "bg-emerald-100 text-emerald-700"
              : "bg-slate-100 text-slate-500"
          }
        >
          {user.isActive ? t("active") : t("blocked")}
        </Badge>
        <label className="flex items-center gap-2 text-xs font-medium text-slate-500">
          <span>{t("type")}</span>
          <select
            aria-label={`${t("type")} ${capitalizeFirstLetter(user.displayName)}`}
            value={user.role}
            disabled={saving || isSelf}
            onChange={(event) =>
              onRoleChange(event.target.value as ManagedUserRole)
            }
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            {Object.entries(roleLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          {saving && (
            <Loader2 className="animate-spin text-brand-600" size={15} />
          )}
        </label>
        <Button
          variant="outline"
          size="sm"
          disabled={saving || isSelf}
          onClick={() => onStatusChange(!user.isActive)}
        >
          <Power size={15} />
          {user.isActive ? t("block") : t("activate")}
        </Button>
      </div>
    </div>
  );
}
