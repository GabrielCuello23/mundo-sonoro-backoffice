import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck, Heart, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  openNotificationsStream,
} from "./notifications-api";
import { useLanguage } from "@/providers/language-provider";

function formatNotificationDate(value: string, language: string) {
  return new Intl.DateTimeFormat(language === "es" ? "es-AR" : language, {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}

export function NotificationsBell() {
  const { t, language } = useLanguage();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const notificationsQuery = useQuery({
    queryKey: ["notifications"],
    queryFn: getNotifications,
  });
  useEffect(() => {
    const stream = openNotificationsStream();
    const refreshNotifications = () => {
      void queryClient.invalidateQueries({ queryKey: ["notifications"] });
    };
    stream.onopen = refreshNotifications;
    stream.addEventListener("notification", refreshNotifications);
    return () => {
      stream.removeEventListener("notification", refreshNotifications);
      stream.close();
    };
  }, [queryClient]);
  const readMutation = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["notifications"] }),
  });
  const readAllMutation = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["notifications"] }),
  });
  const unreadCount = notificationsQuery.data?.unreadCount ?? 0;

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen((current) => !current)}
        aria-label={t("notifications")}
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-coral-500 px-1 text-[10px] font-bold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </Button>
      {open && (
        <div className="absolute right-0 top-12 z-50 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {t("notifications")}
              </p>
              <p className="text-xs text-slate-500">{t("likesActivity")}</p>
            </div>
            <button
              type="button"
              onClick={() => readAllMutation.mutate()}
              disabled={readAllMutation.isPending || unreadCount === 0}
              className="flex items-center gap-1 text-xs font-semibold text-brand-700 disabled:opacity-40 dark:text-brand-300"
            >
              <CheckCheck size={14} /> {t("readAll")}
            </button>
          </div>
          <div className="max-h-96 overflow-y-auto">
            {notificationsQuery.isLoading ? (
              <div className="flex justify-center p-8">
                <Loader2 className="animate-spin text-brand-600" size={18} />
              </div>
            ) : notificationsQuery.data?.items.length ? (
              notificationsQuery.data.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (!item.read) readMutation.mutate(item.id);
                    if (item.type.startsWith("OFFER_") && item.entityId) {
                      setOpen(false);
                      navigate(
                        `/offers?offerId=${encodeURIComponent(item.entityId)}`,
                      );
                    }
                  }}
                  className={`flex w-full gap-3 border-b border-slate-100 px-4 py-3 text-left transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60 ${item.read ? "opacity-60" : "bg-brand-50/40 dark:bg-brand-950/20"}`}
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-coral-50 text-coral-600 dark:bg-coral-500/10">
                    <Heart size={15} fill="currentColor" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-bold text-slate-800 dark:text-white">
                      {item.title}
                    </span>
                    <span className="mt-0.5 block text-xs text-slate-500">
                      {item.message}
                    </span>
                    <span className="mt-1 block text-[10px] text-slate-400">
                      {formatNotificationDate(item.createdAt, language)}
                    </span>
                  </span>
                  {!item.read && (
                    <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-brand-600" />
                  )}
                </button>
              ))
            ) : (
              <div className="p-8 text-center text-sm text-slate-500">
                {t("noNewNotifications")}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
