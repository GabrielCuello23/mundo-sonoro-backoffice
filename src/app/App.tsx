import { useEffect, useState, type ReactNode } from "react";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { AppLayout } from "@/components/layout/app-layout";
import { LoginPage } from "@/features/auth/login-page";
import { DashboardPage } from "@/features/dashboard/dashboard-page";
import { CatalogPage } from "@/features/catalog/catalog-page";
import { BeatDetailPage } from "@/features/catalog/beat-detail-page";
import { PlaceholderPage } from "@/features/shared/placeholder-page";
import { ProducersPage } from "@/features/producers/producers-page";
import { SettingsPage } from "@/features/settings/settings-page";
import { ProfileStorePage } from "@/features/settings/profile-store-page";
import { ProducerLandingPage } from "@/features/settings/producer-landing-page";
import { UsersPage } from "@/features/users/users-page";
import { PurchasesPage } from "@/features/purchases/purchases-page";
import { OffersPage } from "@/features/offers/offers-page";
import { OrdersPage } from "@/features/operations/orders-page";
import { PaymentsPage } from "@/features/operations/payments-page";
import { FilesPage } from "@/features/files/files-page";
import { PlaylistsPage } from "@/features/playlists/playlists-page";
import { RewardsPage } from "@/features/rewards/rewards-page";
import { RankingsPage } from "@/features/rankings/rankings-page";
import { ProductsPage } from "@/features/products/products-page";
import { MembershipsPage } from "@/features/memberships/memberships-page";
import { CodesPage } from "@/features/codes/codes-page";
import { AdminRewardsPage } from "@/features/admin-tools/admin-rewards-page";
import { ModerationPage } from "@/features/admin-tools/moderation-page";
import { AuditPage } from "@/features/admin-tools/audit-page";
import { useAuthStore } from "@/stores/auth-store";
import { apiClient } from "@/lib/api-client";
import { mapApiUser } from "@/lib/auth";
import { canAccess } from "@/lib/permissions";
import { useLanguage } from "@/providers/language-provider";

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
              path="audit"
              element={
                <AccessRoute resource="audit">
                  <AuditPage />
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
    </AuthInitializer>
  );
}
