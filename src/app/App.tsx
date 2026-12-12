import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { AppLayout } from "@/components/layout/app-layout";
import { PlaceholderPage } from "@/features/shared/placeholder-page";
import { useAuthStore } from "@/stores/auth-store";
import { apiClient } from "@/lib/api-client";
import { mapApiUser } from "@/lib/auth";
import { canAccess } from "@/lib/permissions";
import { useLanguage } from "@/providers/language-provider";

const LoginPage = lazy(() => import("@/features/auth/login-page").then((module) => ({ default: module.LoginPage })));
const DashboardPage = lazy(() => import("@/features/dashboard/dashboard-page").then((module) => ({ default: module.DashboardPage })));
const CatalogPage = lazy(() => import("@/features/catalog/catalog-page").then((module) => ({ default: module.CatalogPage })));
const BeatDetailPage = lazy(() => import("@/features/catalog/beat-detail-page").then((module) => ({ default: module.BeatDetailPage })));
const ProducersPage = lazy(() => import("@/features/producers/producers-page").then((module) => ({ default: module.ProducersPage })));
const SettingsPage = lazy(() => import("@/features/settings/settings-page").then((module) => ({ default: module.SettingsPage })));
const ProfileStorePage = lazy(() => import("@/features/settings/profile-store-page").then((module) => ({ default: module.ProfileStorePage })));
const ProducerLandingPage = lazy(() => import("@/features/settings/producer-landing-page").then((module) => ({ default: module.ProducerLandingPage })));
const UsersPage = lazy(() => import("@/features/users/users-page").then((module) => ({ default: module.UsersPage })));
const PurchasesPage = lazy(() => import("@/features/purchases/purchases-page").then((module) => ({ default: module.PurchasesPage })));
const OffersPage = lazy(() => import("@/features/offers/offers-page").then((module) => ({ default: module.OffersPage })));
const OrdersPage = lazy(() => import("@/features/operations/orders-page").then((module) => ({ default: module.OrdersPage })));
const PaymentsPage = lazy(() => import("@/features/operations/payments-page").then((module) => ({ default: module.PaymentsPage })));
const AfterSalesPage = lazy(() => import("@/features/operations/after-sales-page").then((module) => ({ default: module.AfterSalesPage })));
const FilesPage = lazy(() => import("@/features/files/files-page").then((module) => ({ default: module.FilesPage })));
const PlaylistsPage = lazy(() => import("@/features/playlists/playlists-page").then((module) => ({ default: module.PlaylistsPage })));
const RewardsPage = lazy(() => import("@/features/rewards/rewards-page").then((module) => ({ default: module.RewardsPage })));
const RankingsPage = lazy(() => import("@/features/rankings/rankings-page").then((module) => ({ default: module.RankingsPage })));
const ProductsPage = lazy(() => import("@/features/products/products-page").then((module) => ({ default: module.ProductsPage })));
const MembershipsPage = lazy(() => import("@/features/memberships/memberships-page").then((module) => ({ default: module.MembershipsPage })));
const CodesPage = lazy(() => import("@/features/codes/codes-page").then((module) => ({ default: module.CodesPage })));
const AdminRewardsPage = lazy(() => import("@/features/admin-tools/admin-rewards-page").then((module) => ({ default: module.AdminRewardsPage })));
const ModerationPage = lazy(() => import("@/features/admin-tools/moderation-page").then((module) => ({ default: module.ModerationPage })));
const RecommendationsPage = lazy(() => import("@/features/admin-tools/recommendations-page").then((module) => ({ default: module.RecommendationsPage })));
const AuditPage = lazy(() => import("@/features/admin-tools/audit-page").then((module) => ({ default: module.AuditPage })));
const YoutubeProducersPage = lazy(() => import("@/features/admin-tools/youtube-producers-page").then((module) => ({ default: module.YoutubeProducersPage })));
const LaunchWaitlistPage = lazy(() => import("@/features/admin-tools/launch-waitlist-page").then((module) => ({ default: module.LaunchWaitlistPage })));

function AuthInitializer({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();
  const [ready, setReady] = useState(false);
  const { signIn, signOut } = useAuthStore();

  useEffect(() => {
    let active = true;
    apiClient
      .get("/auth/me")
      .then((response) => {
        if (active) signIn(mapApiUser(response.data.user));
      })
      .catch(() => {
        if (active) signOut();
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, [signIn, signOut]);

  if (!ready)
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-950">
        {t("loading")}
      </div>
    );
  return <>{children}</>;
}

function ProtectedRoute() {
  const { isAuthenticated } = useAuthStore();
  const location = useLocation();
  return isAuthenticated ? (
    <Outlet />
  ) : (
    <Navigate to="/login" replace state={{ from: location.pathname }} />
  );
}

function defaultRoute(role: string) {
  if (role === "superadmin") return "/";
  if (role === "staff") return "/producers";
  if (role === "producer") return "/";
  return "/settings/profile";
}

function NotFoundPage() {
  const { t } = useLanguage();
  return <PlaceholderPage title={t("notFoundTitle")} description={t("notFoundDescription")} />;
}

function RoleRewardsPage() {
  const role = useAuthStore((state) => state.user?.role);
  return role === "superadmin" ? <AdminRewardsPage /> : <RewardsPage />;
}

function AccessRoute({
  resource,
  children,
}: {
  resource: string;
  children: ReactNode;
}) {
  const user = useAuthStore((state) => state.user);
  if (!user || !canAccess(user.role, resource))
    return <Navigate to={defaultRoute(user?.role ?? "buyer")} replace />;
  return <>{children}</>;
}

export function App() {
  return (
    <AuthInitializer>
      <Suspense fallback={<div className="min-h-screen animate-pulse bg-slate-50 dark:bg-slate-950" />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route
              index
              element={
                <AccessRoute resource="dashboard">
                  <DashboardPage />
                </AccessRoute>
              }
            />
            <Route
              path="users"
              element={
                <AccessRoute resource="users">
                  <UsersPage />
                </AccessRoute>
              }
            />
            <Route path="launch-waitlist" element={<AccessRoute resource="launchWaitlist"><LaunchWaitlistPage /></AccessRoute>} />
            <Route
              path="producers"
              element={
                <AccessRoute resource="producers">
                  <ProducersPage />
                </AccessRoute>
              }
            />
            <Route
              path="catalog"
              element={
                <AccessRoute resource="catalog">
                  <CatalogPage />
                </AccessRoute>
              }
            />
            <Route
              path="catalog/:id"
              element={
                <AccessRoute resource="catalog">
                  <BeatDetailPage />
                </AccessRoute>
              }
            />
            <Route
              path="products"
              element={
                <AccessRoute resource="products">
                  <ProductsPage />
                </AccessRoute>
              }
            />
            <Route
              path="memberships"
              element={
                <AccessRoute resource="memberships">
                  <MembershipsPage />
                </AccessRoute>
              }
            />
            <Route
              path="offers"
              element={
                <AccessRoute resource="offers">
                  <OffersPage />
                </AccessRoute>
              }
            />
            <Route
              path="orders"
              element={
                <AccessRoute resource="orders">
                  <OrdersPage />
                </AccessRoute>
              }
            />
            <Route
              path="payments"
              element={
                <AccessRoute resource="payments">
                  <PaymentsPage />
                </AccessRoute>
              }
            />
            <Route
              path="after-sales"
              element={
                <AccessRoute resource="afterSales">
                  <AfterSalesPage />
                </AccessRoute>
              }
            />
            <Route
              path="files"
              element={
                <AccessRoute resource="files">
                  <FilesPage />
                </AccessRoute>
              }
            />
            <Route
              path="purchases"
              element={
                <AccessRoute resource="purchases">
                  <PurchasesPage />
                </AccessRoute>
              }
            />
            <Route
              path="playlists"
              element={
                <AccessRoute resource="playlists">
                  <PlaylistsPage />
                </AccessRoute>
              }
            />
            <Route
              path="rewards"
              element={
                <AccessRoute resource="rewards">
                  <RoleRewardsPage />
                </AccessRoute>
              }
            />
            <Route
              path="rankings"
              element={
                <AccessRoute resource="rankings">
                  <RankingsPage />
                </AccessRoute>
              }
            />
            <Route
              path="moderation"
              element={
                <AccessRoute resource="moderation">
                  <ModerationPage />
                </AccessRoute>
              }
            />
            <Route
              path="recommendations"
              element={
                <AccessRoute resource="recommendations">
                  <RecommendationsPage />
                </AccessRoute>
              }
            />
            <Route
              path="audit"
              element={
                <AccessRoute resource="audit">
                  <AuditPage />
                </AccessRoute>
              }
            />
            <Route
              path="youtube-producers"
              element={
                <AccessRoute resource="youtubeProducers">
                  <YoutubeProducersPage />
                </AccessRoute>
              }
            />
            <Route
              path="codes"
              element={
                <AccessRoute resource="subscriptionTickets">
                  <CodesPage />
                </AccessRoute>
              }
            />
            <Route
              path="settings"
              element={<Navigate to="/settings/profile" replace />}
            />
            <Route
              path="settings/profile"
              element={
                <AccessRoute resource="profile">
                  <ProfileStorePage />
                </AccessRoute>
              }
            />
            <Route
              path="settings/landing"
              element={
                <AccessRoute resource="landing">
                  <ProducerLandingPage />
                </AccessRoute>
              }
            />
            <Route
              path="settings/licenses"
              element={
                <AccessRoute resource="licenses">
                  <SettingsPage />
                </AccessRoute>
              }
            />
            <Route
              path="*"
              element={<NotFoundPage />}
            />
          </Route>
        </Route>
      </Routes>
      </Suspense>
    </AuthInitializer>
  );
}
