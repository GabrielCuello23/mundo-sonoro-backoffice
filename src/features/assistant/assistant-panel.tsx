import { FormEvent, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowUpRight, Bot, Bug, Send, Sparkles, X } from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { mapApiUser } from "@/lib/auth";
import { apiClient } from "@/lib/api-client";
import { useLanguage } from "@/providers/language-provider";
import { sendAssistantMessage, type AssistantMessage } from "./assistant-api";

export function AssistantPanel() {
  const { language, t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const { signIn } = useAuthStore();
  const [open, setOpen] = useState(false);
  const [conversationId, setConversationId] = useState<string>();
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || messages.length > 0) return;
    setMessages([
      { id: "welcome", role: "assistant", content: t("assistantWelcome") },
    ]);
  }, [open, messages.length, t]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, sending]);

  const submit = async (event?: FormEvent, requestedMessage?: string) => {
    event?.preventDefault();
    const message = (requestedMessage ?? draft).trim();
    if (!message || sending) return;
    const optimistic: AssistantMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: message,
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
    } catch {
      setMessages((current) => [
        ...current,
        {
          id: `error-${Date.now()}`,
          role: "assistant",
          content: t("assistantError"),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const runSuggestion = (value: string) => {
    void submit(undefined, value);
  };

  return (
    <>
      {open && (
        <section
          className="fixed bottom-24 right-4 z-50 flex h-[min(680px,calc(100vh-7rem))] w-[min(430px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-slate-900"
          aria-label={t("assistantTitle")}
        >
          <header className="flex items-center justify-between bg-[#0b0d0b] px-5 py-4 text-white">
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
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white"
              aria-label={t("close")}
            >
              <X size={18} />
            </button>
          </header>

          <div
            ref={scrollRef}
            className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-slate-50 p-4 dark:bg-slate-950"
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
                  className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-3 text-sm leading-6 ${message.role === "user" ? "rounded-br-md bg-[#0b0d0b] text-white" : "rounded-bl-md border border-slate-200 bg-white text-slate-700 dark:border-white/10 dark:bg-slate-900 dark:text-slate-200"}`}
                >
                  {message.content}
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
                </div>
              </div>
            ))}
            {messages.length === 1 && (
              <div className="space-y-2 pt-2">
                <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {t("assistantSuggestions")}
                </p>
                {[
                  "assistantSuggestionProfile",
                  "assistantSuggestionStats",
                  "assistantSuggestionBug",
                ].map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => runSuggestion(t(key))}
                    className="flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-xs font-medium text-slate-600 hover:border-brand-400 hover:text-slate-900 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300"
                  >
                    <span className="text-brand-600">
                      {key === "assistantSuggestionBug" ? (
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
            {sending && (
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="h-2 w-2 animate-pulse rounded-full bg-brand-500" />
                {t("assistantThinking")}
              </div>
            )}
          </div>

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
                className="max-h-28 min-h-[44px] flex-1 resize-none border-0 bg-transparent px-1 py-1 text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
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
