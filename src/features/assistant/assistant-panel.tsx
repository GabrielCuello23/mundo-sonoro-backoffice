import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  Bot,
  Bug,
  Clock3,
  Maximize2,
  Minimize2,
  Plus,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { mapApiUser } from "@/lib/auth";
import { apiClient } from "@/lib/api-client";
import { useLanguage } from "@/providers/language-provider";
import {
  getAssistantConversation,
  listAssistantConversations,
  sendAssistantMessage,
  type AssistantConversationSummary,
  type AssistantMessage,
} from "./assistant-api";

export function AssistantPanel() {
  const { language, t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const { signIn, user } = useAuthStore();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [conversations, setConversations] = useState<
    AssistantConversationSummary[]
  >([]);
  const [conversationId, setConversationId] = useState<string>();
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || messages.length > 0 || showHistory) return;
    setMessages([
      { id: "welcome", role: "assistant", content: t("assistantWelcome") },
    ]);
  }, [open, messages.length, showHistory, t]);

  useEffect(() => {
    if (!open) return;
    void listAssistantConversations()
      .then(setConversations)
      .catch(() => setConversations([]));
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, sending, showHistory]);

  const contextualSuggestions = useMemo(() => {
    if (user?.role === "producer")
      return [
        "assistantSuggestionOrders",
        "assistantSuggestionStats",
        "assistantSuggestionProfile",
      ];
    if (user?.role === "staff")
      return [
        "assistantSuggestionRanking",
        "assistantSuggestionHelp",
        "assistantSuggestionProfile",
      ];
    if (location.pathname.startsWith("/catalog"))
      return [
        "assistantSuggestionCatalog",
        "assistantSuggestionReviews",
        "assistantSuggestionHelp",
      ];
    if (location.pathname.startsWith("/orders"))
      return [
        "assistantSuggestionOrders",
        "assistantSuggestionStats",
        "assistantSuggestionHelp",
      ];
    if (location.pathname === "/" || location.pathname.startsWith("/dashboard"))
      return [
        "assistantSuggestionStats",
        "assistantSuggestionActivity",
        "assistantSuggestionReviews",
      ];
    return [
      "assistantSuggestionProfile",
      "assistantSuggestionStats",
      "assistantSuggestionHelp",
    ];
  }, [location.pathname, user?.role]);

  const startNewConversation = () => {
    setConversationId(undefined);
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: "assistant",
        content: t("assistantWelcome"),
      },
    ]);
    setDraft("");
    setShowHistory(false);
  };

  const openConversation = async (
    conversation: AssistantConversationSummary,
  ) => {
    setSending(true);
    try {
      const result = await getAssistantConversation(conversation.id);
      setConversationId(result.id);
      setMessages(
        result.messages.map((item) => {
          const metadata = item.metadata ?? {};
          return {
            id: item.id,
            role: item.role,
            content: item.content,
            action: (metadata.action as AssistantMessage["action"]) ?? null,
            metadata: Object.fromEntries(
              Object.entries(metadata).filter(([key]) => key !== "action"),
            ),
            createdAt: item.createdAt,
          };
        }),
      );
      setShowHistory(false);
    } catch {
      setMessages([
        {
          id: `history-error-${Date.now()}`,
          role: "assistant",
          content: t("assistantError"),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const submit = async (event?: FormEvent, requestedMessage?: string) => {
    event?.preventDefault();
    const message = (requestedMessage ?? draft).trim();
    if (!message || sending) return;
    const optimistic: AssistantMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: message,
      createdAt: new Date().toISOString(),
    };
    setMessages((current) => [...current, optimistic]);
    setDraft("");
    setSending(true);
    try {
      const response = await sendAssistantMessage({
        conversationId,
        message,
        language,
        pagePath: location.pathname,
      });
      setConversationId(response.conversationId);
      setMessages((current) => [...current, response.message]);
      if (
        response.message.action?.type === "navigate" &&
        response.message.metadata?.autoNavigate === true &&
        response.message.action.path
      ) {
        navigate(response.message.action.path);
        setOpen(false);
      }
      if (response.message.action?.type === "navigate") {
        apiClient
          .get("/auth/me")
          .then((authResponse) => signIn(mapApiUser(authResponse.data.user)))
          .catch(() => undefined);
      }
      void listAssistantConversations()
        .then(setConversations)
        .catch(() => undefined);
    } catch {
      setMessages((current) => [
        ...current,
        {
          id: `error-${Date.now()}`,
          role: "assistant",
          content: t("assistantError"),
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const formatTime = (date?: string) =>
    date
      ? new Intl.DateTimeFormat(language, {
          dateStyle: "short",
          timeStyle: "short",
        }).format(new Date(date))
      : null;
  const lastMessage = messages[messages.length - 1];
  const pendingConfirmation =
    lastMessage?.role === "assistant" && lastMessage.action?.type === "confirm"
      ? lastMessage
      : undefined;
  const statLabels: Record<string, string> = {
    grossRevenue: "assistantStatGrossRevenue",
    revenueChange: "assistantStatRevenueChange",
    orders: "assistantStatOrders",
    ordersChange: "assistantStatOrdersChange",
    publishedBeats: "assistantStatPublishedBeats",
    pendingReviews: "assistantStatPendingReviews",
    pendingOrders: "assistantStatPendingOrders",
    sales: "assistantStatSales",
    plays: "assistantStatPlays",
    likedBeats: "assistantStatLikedBeats",
    favoriteProducers: "assistantStatFavoriteProducers",
  };
  const formatStats = (metadata: AssistantMessage["metadata"]) => {
    const stats = metadata?.stats;
    if (!stats || typeof stats !== "object" || Array.isArray(stats)) return [];
    return Object.entries(stats as Record<string, unknown>)
      .filter(
        (entry): entry is [string, number] =>
          typeof entry[1] === "number" && Number.isFinite(entry[1]),
      )
      .map(([key, value]) => ({
        key,
        label: t(statLabels[key] ?? "assistantStatValue"),
        value: key.toLowerCase().includes("change")
          ? new Intl.NumberFormat(language, {
              style: "percent",
              maximumFractionDigits: 2,
            }).format(value / 100)
          : new Intl.NumberFormat(language, {
              maximumFractionDigits: 2,
            }).format(value),
        detail: key.toLowerCase().includes("change")
          ? t("previousMonth")
          : undefined,
      }));
  };

  return (
    <>
      {open && (
        <section
          className={`fixed z-50 flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-slate-900 ${expanded ? "inset-3 md:inset-8" : "bottom-24 right-4 h-[min(720px,calc(100vh-7rem))] w-[min(460px,calc(100vw-2rem))]"}`}
          aria-label={t("assistantTitle")}
          aria-modal="false"
        >
          <header className="flex items-center justify-between bg-[#0b0d0b] px-4 py-3 text-white">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#d8fa6d] text-[#0b0d0b]">
                <Sparkles size={19} />
              </span>
              <div>
                <p className="font-semibold">{t("assistantTitle")}</p>
                <p className="text-xs text-white/55">
                  {t("assistantSubtitle")}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setShowHistory((value) => !value);
                }}
                className={`rounded-lg p-2 hover:bg-white/10 ${showHistory ? "text-[#d8fa6d]" : "text-white/70"}`}
                aria-label={t("assistantHistory")}
                title={t("assistantHistory")}
              >
                <Clock3 size={17} />
              </button>
              <button
                type="button"
                onClick={startNewConversation}
                className="rounded-lg p-2 text-white/70 hover:bg-white/10"
                aria-label={t("assistantNewChat")}
                title={t("assistantNewChat")}
              >
                <Plus size={18} />
              </button>
              <button
                type="button"
                onClick={() => setExpanded((value) => !value)}
                className="rounded-lg p-2 text-white/70 hover:bg-white/10"
                aria-label={
                  expanded ? t("assistantMinimize") : t("assistantExpand")
                }
                title={expanded ? t("assistantMinimize") : t("assistantExpand")}
              >
                {expanded ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white"
                aria-label={t("close")}
              >
                <X size={18} />
              </button>
            </div>
          </header>

          {showHistory ? (
            <div
              className="min-h-0 flex-1 overflow-y-auto bg-slate-50 p-4 dark:bg-slate-950"
              aria-label={t("assistantHistory")}
            >
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-semibold text-slate-900 dark:text-white">
                  {t("assistantHistory")}
                </h2>
                <button
                  type="button"
                  onClick={startNewConversation}
                  className="rounded-lg bg-[#d8fa6d] px-3 py-2 text-xs font-bold text-[#0b0d0b]"
                >
                  {t("assistantNewChat")}
                </button>
              </div>
              {conversations.length ? (
                <div className="space-y-2">
                  {conversations.map((conversation) => (
                    <button
                      key={conversation.id}
                      type="button"
                      onClick={() => void openConversation(conversation)}
                      className="block w-full rounded-xl border border-slate-200 bg-white p-3 text-left hover:border-brand-400 dark:border-white/10 dark:bg-slate-900"
                    >
                      <span className="block truncate text-sm font-medium text-slate-800 dark:text-white">
                        {conversation.title || t("assistantUntitledChat")}
                      </span>
                      <span className="mt-1 block text-xs text-slate-400">
                        {formatTime(conversation.updatedAt)}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-slate-300 p-5 text-center text-sm text-slate-500 dark:border-white/10">
                  {t("assistantNoHistory")}
                </p>
              )}
            </div>
          ) : (
            <div
              ref={scrollRef}
              className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-slate-50 p-4 dark:bg-slate-950"
              aria-live="polite"
              aria-relevant="additions text"
            >
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex gap-2 ${message.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  {message.role === "assistant" && (
                    <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#d8fa6d] text-[#0b0d0b]">
                      <Bot size={15} />
                    </span>
                  )}
                  <div
                    className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-3 text-sm leading-6 ${message.role === "user" ? "rounded-br-md bg-[#0b0d0b] text-white" : "rounded-bl-md border border-slate-200 bg-white text-slate-700 dark:border-white/10 dark:bg-slate-900 dark:text-slate-200"}`}
                  >
                    {message.content}
                    {message.role === "assistant" &&
                      formatStats(message.metadata).length > 0 && (
                        <div className="mt-3 grid grid-cols-2 gap-2">
                          {formatStats(message.metadata).map((stat) => (
                            <div
                              key={stat.key}
                              className="rounded-lg bg-slate-50 px-2.5 py-2 dark:bg-slate-800"
                            >
                              <p className="text-[10px] leading-4 text-slate-500">
                                {stat.label}
                              </p>
                              <p className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                                {stat.value}
                              </p>
                              {stat.detail && (
                                <p className="text-[9px] text-slate-400">
                                  {stat.detail}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    {message.role === "assistant" &&
                      typeof message.metadata?.sourcePath === "string" && (
                        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2 text-[10px] text-slate-400 dark:border-white/10">
                          <span>{t("assistantDataSource")}</span>
                          {message.createdAt && (
                            <time dateTime={message.createdAt}>
                              {formatTime(message.createdAt)}
                            </time>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              navigate(message.metadata?.sourcePath as string);
                              setOpen(false);
                            }}
                            className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-brand-600 dark:text-slate-300"
                          >
                            {t("assistantOpenSource")}{" "}
                            <ArrowUpRight size={12} />
                          </button>
                        </div>
                      )}
                    {message.action?.type === "navigate" &&
                      message.metadata?.autoNavigate !== true &&
                      message.action.path && (
                        <button
                          type="button"
                          onClick={() => {
                            navigate(message.action?.path ?? "/");
                            setOpen(false);
                          }}
                          className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#d8fa6d] px-3 py-2 text-xs font-bold text-[#0b0d0b] hover:bg-white"
                        >
                          <ArrowUpRight size={14} />
                          {t("assistantOpenSection")}
                        </button>
                      )}
                    {message.action?.type === "ticket" && (
                      <p className="mt-2 text-xs font-semibold text-emerald-600">
                        {t("assistantTicketCreated")}
                      </p>
                    )}
                    {message.action?.type === "confirm" &&
                      message.id === pendingConfirmation?.id && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={sending}
                            onClick={() =>
                              void submit(
                                undefined,
                                t("assistantConfirmCommand"),
                              )
                            }
                            className="rounded-lg bg-[#d8fa6d] px-3 py-2 text-xs font-bold text-[#0b0d0b] disabled:opacity-50"
                          >
                            {t("assistantConfirm")}
                          </button>
                          <button
                            type="button"
                            disabled={sending}
                            onClick={() =>
                              void submit(
                                undefined,
                                t("assistantCancelCommand"),
                              )
                            }
                            className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-50 dark:border-white/10 dark:text-slate-300"
                          >
                            {t("cancel")}
                          </button>
                        </div>
                      )}
                  </div>
                </div>
              ))}
              {messages.length === 1 && !conversationId && (
                <div className="space-y-2 pt-2">
                  <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {t("assistantSuggestions")}
                  </p>
                  {contextualSuggestions.map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => void submit(undefined, t(key))}
                      className="flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-xs font-medium text-slate-600 hover:border-brand-400 hover:text-slate-900 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300"
                    >
                      <span className="text-brand-600">
                        {key === "assistantSuggestionHelp" ? (
                          <Bug size={14} />
                        ) : (
                          <Sparkles size={14} />
                        )}
                      </span>
                      {t(key)}
                    </button>
                  ))}
                </div>
              )}
              {pendingConfirmation && (
                <span className="sr-only">
                  {t("assistantConfirmationPending")}
                </span>
              )}
              {sending && (
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-brand-500" />
                  {t("assistantThinking")}
                </div>
              )}
            </div>
          )}

          {!showHistory && (
            <form
              onSubmit={submit}
              className="border-t border-slate-200 bg-white p-3 dark:border-white/10 dark:bg-slate-900"
            >
              <div className="flex items-end gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2 focus-within:border-brand-500 dark:border-white/10 dark:bg-slate-950">
                <textarea
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      void submit();
                    }
                  }}
                  placeholder={t("assistantPlaceholder")}
                  rows={2}
                  className="max-h-32 min-h-[44px] flex-1 resize-none border-0 bg-transparent px-1 py-1 text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
                  aria-label={t("assistantPlaceholder")}
                />
                <button
                  type="submit"
                  disabled={!draft.trim() || sending}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#d8fa6d] text-[#0b0d0b] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
                  aria-label={t("assistantSend")}
                >
                  <Send size={16} />
                </button>
              </div>
              <p className="mt-2 px-1 text-[10px] text-slate-400">
                {t("assistantPrivacy")}
              </p>
            </form>
          )}
        </section>
      )}
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-[#0b0d0b] px-4 py-3 text-sm font-bold text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-[#182019]"
        aria-label={t("assistantOpen")}
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#d8fa6d] text-[#0b0d0b]">
          <Sparkles size={15} />
        </span>
        {t("assistantOpen")}
      </button>
    </>
  );
}
