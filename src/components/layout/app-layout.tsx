import { useEffect } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  BarChart3,
  CalendarClock,
  BadgeAlert,
  ChevronLeft,
  ClipboardList,
  Crown,
  Disc3,
  Globe2,
  FileAudio,
  LayoutDashboard,
  ListMusic,
  MessageSquareQuote,
  LogOut,
  Medal,
  Menu,
  ShieldAlert,
  Moon,
  Package,
  ShoppingCart,
  Settings,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sun,
  Tag,
  Ticket,
  Trophy,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { useUiStore } from "@/stores/ui-store";
import { useTheme } from "@/providers/theme-context";
import { Button } from "@/components/ui/button";
import { capitalizeFirstLetter, cn } from "@/lib/utils";
import { apiClient } from "@/lib/api-client";
import { canAccess } from "@/lib/permissions";
import { LanguageSwitcher, useLanguage } from "@/providers/language-provider";
import { NotificationsBell } from "@/features/notifications/notifications-bell";
import { ProducerSetupGuide } from "@/features/dashboard/producer-setup-guide";
import { SixMonthPromoBanner } from "@/features/dashboard/six-month-promo-banner";
import { ProducerSetupProvider } from "@/features/dashboard/producer-setup-provider";
import { AssistantPanel } from "@/features/assistant/assistant-panel";

const navigation = [
  { key: "dashboard", to: "/", resource: "dashboard", icon: LayoutDashboard },
  { key: "users", to: "/users", resource: "users", icon: Users },
  { key: "launchWaitlist", to: "/launch-waitlist", resource: "launchWaitlist", icon: CalendarClock },
  {
    key: "producers",
    to: "/producers",
    resource: "producers",
    icon: ShieldCheck,
  },
  { key: "catalog", to: "/catalog", resource: "catalog", icon: Package },
  { key: "products", to: "/products", resource: "products", icon: Package },
  {
    key: "memberships",
    to: "/memberships",
    resource: "memberships",
    icon: Crown,
  },
  { key: "offers", to: "/offers", resource: "offers", icon: Tag },
  { key: "orders", to: "/orders", resource: "orders", icon: ShoppingBag },
  { key: "payments", to: "/payments", resource: "payments", icon: BarChart3 },
  { key: "afterSales", to: "/after-sales", resource: "afterSales", icon: BadgeAlert },
  { key: "files", to: "/files", resource: "files", icon: FileAudio },
  {
    key: "purchases",
    to: "/purchases",
    resource: "purchases",
    icon: ShoppingCart,
  },
  {
    key: "playlists",
    to: "/playlists",
    resource: "playlists",
    icon: ListMusic,
  },
  { key: "rewards", to: "/rewards", resource: "rewards", icon: Trophy },
  { key: "moderation", to: "/moderation", resource: "moderation", icon: ShieldAlert },
  { key: "recommendations", to: "/recommendations", resource: "recommendations", icon: MessageSquareQuote },
  { key: "rankings", to: "/rankings", resource: "rankings", icon: Medal },
  { key: "codes", to: "/codes", resource: "subscriptionTickets", icon: Ticket },
  { key: "auditLog", to: "/audit", resource: "audit", icon: ClipboardList },
  { key: "youtubeProspects", to: "/youtube-producers", resource: "youtubeProducers", icon: Globe2 },
];

export function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuthStore();
  const { sidebarOpen, toggleSidebar, closeSidebar } = useUiStore();
  const { theme, toggleTheme } = useTheme();
  const { t } = useLanguage();

  useEffect(() => {
    const handleExpired = () => {
      signOut();
      navigate("/login");
    };
    window.addEventListener("auth:expired", handleExpired);
    return () => window.removeEventListener("auth:expired", handleExpired);
  }, [navigate, signOut]);

  const logout = async () => {
    await apiClient.post("/auth/logout").catch(() => undefined);
    signOut();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex h-screen max-h-screen w-64 flex-col overflow-hidden border-r border-white/10 bg-[#0b0d0b] text-[#f4f3ec] transition-transform",
          !sidebarOpen && "-translate-x-full",
        )}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-5">
          <Link
            to="/"
            className="flex items-center gap-2"
            onClick={closeSidebar}
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#d8fa6d] text-[#0b0d0b]">
              <Disc3 size={19} strokeWidth={2.6} />
            </span>
            <span className="font-bold tracking-tight text-white">
              Mundo Sonoro
            </span>
          </Link>
          <button
            className="text-white/45 md:hidden"
            onClick={closeSidebar}
            aria-label={t("closeMenu")}
          >
            <X size={20} />
          </button>
        </div>
        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain p-3 [scrollbar-color:rgba(255,255,255,.24)_transparent] [scrollbar-width:thin]">
          <p className="px-3 pb-2 pt-3 text-[11px] font-semibold uppercase tracking-wider text-white/35">
            {t("administration")}
          </p>
          {navigation
            .filter(
              ({ resource }) => user?.role && canAccess(user.role, resource),
            )
            .map(({ key, to, resource, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  location.pathname === to
                    ? "bg-[#d8fa6d] text-[#0b0d0b]"
                    : "text-white/60 hover:bg-white/10 hover:text-white",
                )}
              >
                <Icon size={18} />
                {t(
                  key,
                  key === "purchases"
                    ? "Compras"
                    : key === "playlists"
                      ? "Playlists"
                      : key === "rewards"
                        ? "Recompensas"
                        : key === "rankings"
                          ? "Rankings"
                          : resource,
                )}
              </Link>
            ))}
          <p className="px-3 pb-2 pt-7 text-[11px] font-semibold uppercase tracking-wider text-white/35">
            {t("system")}
          </p>
          {user?.role &&
            (canAccess(user.role, "settings") ||
              canAccess(user.role, "profile")) && (
              <div className="mt-1">
                <div
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium",
                    location.pathname.startsWith("/settings")
                      ? "text-[#d8fa6d]"
                      : "text-white/60",
                  )}
                >
                  <Settings size={18} />
                  {t("settings")}
                </div>
                <div className="ml-6 mt-1 space-y-1 border-l border-white/15 pl-3">
                  <Link
                    to="/settings/profile"
                    className={cn(
                      "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium",
                      location.pathname === "/settings/profile"
                        ? "bg-[#d8fa6d] text-[#0b0d0b]"
                        : "text-white/45 hover:bg-white/10 hover:text-white",
                    )}
                  >
                    <UserRound size={16} />
                    {t(user.role === "superadmin" ? "profileOnly" : "profile")}
                  </Link>
                  {user.role === "producer" &&
                    canAccess(user.role, "landing") && (
                      <Link
                        to="/settings/landing"
                        className={cn(
                          "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium",
                          location.pathname === "/settings/landing"
                            ? "bg-[#d8fa6d] text-[#0b0d0b]"
                            : "text-white/45 hover:bg-white/10 hover:text-white",
                        )}
                      >
                        <Globe2 size={16} />
                        {t("myLanding")}
                      </Link>
                    )}
                  {canAccess(user.role, "licenses") && (
                    <Link
                      to="/settings/licenses"
                      className={cn(
                        "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium",
                        location.pathname === "/settings/licenses"
                          ? "bg-[#d8fa6d] text-[#0b0d0b]"
                          : "text-white/45 hover:bg-white/10 hover:text-white",
                      )}
                    >
                      <SlidersHorizontal size={16} />
                      {t("licenses")}
                    </Link>
                  )}
                </div>
              </div>
            )}
        </nav>
        <div className="shrink-0 border-t border-white/10 bg-[#0b0d0b] p-3">
          <div className="flex items-center gap-3 rounded-lg bg-white/5 p-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#ff846c] text-sm font-bold text-[#0b0d0b]">
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={`Avatar de ${user.name}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                capitalizeFirstLetter(user?.name).slice(0, 1)
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                {capitalizeFirstLetter(user?.name)}
              </p>
              <p className="truncate text-xs text-white/45">
                {user?.role
                  ? t(
                      user.role === "producer"
                        ? "producerRole"
                        : user.role === "buyer"
                          ? "buyer"
                          : user.role,
                    )
                  : ""}
              </p>
            </div>
          </div>
        </div>
      </aside>
      <div
        className={cn(
          "transition-[margin] duration-200",
          sidebarOpen ? "md:ml-64" : "md:ml-0",
        )}
      >
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-slate-50/90 px-4 backdrop-blur md:px-8 dark:border-white/10 dark:bg-slate-900/90">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleSidebar}
              aria-label={t("toggleMenu")}
            >
              {sidebarOpen ? <ChevronLeft size={20} /> : <Menu size={20} />}
            </Button>
            <span className="hidden text-sm text-slate-500 sm:inline">
              {t("adminPanel")}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {(user?.role === "producer" || user?.role === "buyer") && (
              <NotificationsBell />
            )}
            <LanguageSwitcher />
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={t("changeTheme")}
            >
              {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={logout}
              aria-label={t("logout")}
            >
              <LogOut size={18} />
            </Button>
          </div>
        </header>
        <main className="p-4 md:p-8">
          <ProducerSetupProvider>
          {user?.role === "producer" && <SixMonthPromoBanner />}
          {user?.role === "producer" && <ProducerSetupGuide />}
          <Outlet />
          </ProducerSetupProvider>
        </main>
      </div>
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/30 md:hidden"
          onClick={closeSidebar}
        />
      )}
      <AssistantPanel />
    </div>
  );
}
