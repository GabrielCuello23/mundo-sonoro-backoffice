import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ExternalLink,
  Link2,
  Loader2,
  Mail,
  RefreshCw,
  Save,
  Sparkles,
  Store,
  UserRound,
  Wallet,
  XCircle,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { LaunchDisabledControl } from "@/components/ui/launch-disabled-control";
import { getApiErrorMessage } from "@/lib/auth";
import { useAuthStore } from "@/stores/auth-store";
import { capitalizeFirstLetter } from "@/lib/utils";
import { isReadyProd } from "@/lib/platform-readiness";
import {
  disconnectMercadoPago,
  changePassword,
  getMercadoPagoConnection,
  getPasswordStatus,
  getProfile,
  requestEmailVerification,
  updateProfile,
  uploadAvatar,
  verifyEmailVerification,
  type Profile,
} from "./profile-api";
import { getProducerSubscription } from "./subscription-api";
import { useLanguage } from "@/providers/language-provider";
import { PlanActivationModal } from "./plan-activation-modal";
import { SetupRequirement } from "@/features/dashboard/setup-requirement";
import { useSetupFocus } from "@/features/dashboard/use-producer-setup";

type ProfileDraft = Pick<
  Profile,
  | "displayName"
  | "username"
  | "storeName"
  | "bio"
  | "socialLinks"
  | "publicContactEmail"
  | "paypalEmail"
  | "musicPreferences"
  | "surpriseMe"
>;
const commonSocialLinks = ["youtube", "instagram", "twitter"];
const musicPreferenceOptions = ["Rap", "Trap", "Hip Hop", "Boom Bap", "Lo-fi", "R&B", "Reggaetón", "Pop", "Rock", "Electrónica", "House", "Techno", "Afrobeat", "Dancehall", "Jazz", "Soul", "Drill", "Instrumental", "Experimental"];

function otherSocialLinks(links: Record<string, string> | null | undefined) {
  return Object.entries(links ?? {})
    .filter(([label]) => !commonSocialLinks.includes(label))
    .map(([label, url]) => `${label} | ${url}`)
    .join("\n");
}

function replaceOtherSocialLinks(
  current: Record<string, string> | null | undefined,
  value: string,
) {
  const common = Object.fromEntries(
    Object.entries(current ?? {}).filter(([label]) =>
      commonSocialLinks.includes(label),
    ),
  );
  const others = Object.fromEntries(
    value
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const separator = line.indexOf("|");
        return separator === -1
          ? [line, line]
          : [line.slice(0, separator).trim(), line.slice(separator + 1).trim()];
      })
      .filter(([label, url]) => label && url),
  );
  return { ...common, ...others };
}

function comparableProfileDraft(draft: ProfileDraft, isBuyer: boolean) {
  const fields = isBuyer
    ? {
        displayName: draft.displayName,
        musicPreferences: draft.musicPreferences,
        surpriseMe: draft.surpriseMe,
      }
    : draft;

  return JSON.stringify({
    ...fields,
    ...( "socialLinks" in fields
      ? { socialLinks: Object.fromEntries(Object.entries(fields.socialLinks ?? {}).sort(([a], [b]) => a.localeCompare(b))) }
      : {}),
    ...( "musicPreferences" in fields
      ? { musicPreferences: [...fields.musicPreferences].sort() }
      : {}),
  });
}

function PasswordSettingsCard() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const statusQuery = useQuery({ queryKey: ["password-status"], queryFn: getPasswordStatus });
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const passwordMutation = useMutation({
    mutationFn: changePassword,
    onSuccess: () => {
      const hadPassword = statusQuery.data?.hasPassword ?? false;
      queryClient.setQueryData(["password-status"], { hasPassword: true });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success(t(hadPassword ? "passwordChangeSuccess" : "passwordCreateSuccess"));
    },
    onError: () => toast.error(t("passwordChangeError")),
  });

  const submitPassword = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error(t("passwordMismatch"));
      return;
    }
    passwordMutation.mutate({
      ...(statusQuery.data?.hasPassword ? { currentPassword } : {}),
      newPassword,
    });
  };

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>{t("passwordSettings")}</CardTitle>
          <p className="mt-1 text-xs text-slate-500">{t("passwordSettingsHint")}</p>
        </div>
      </CardHeader>
      <CardContent>
        {statusQuery.isError ? (
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <p className="text-slate-500">{t("passwordStatusError")}</p>
            <Button type="button" size="sm" variant="outline" onClick={() => void statusQuery.refetch()}>
              {t("retry")}
            </Button>
          </div>
        ) : statusQuery.isLoading ? (
          <p className="text-sm text-slate-500">{t("loading")}</p>
        ) : (
          <form className="space-y-4" onSubmit={submitPassword}>
            {!statusQuery.data?.hasPassword && (
              <p className="text-sm text-slate-500">{t("passwordSetHint")}</p>
            )}
            {statusQuery.data?.hasPassword && (
              <div className="space-y-2">
                <Label htmlFor="current-password">{t("currentPassword")}</Label>
                <PasswordInput
                  id="current-password"
                  autoComplete="current-password"
                  minLength={8}
                  maxLength={72}
                  required
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                />
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="new-password">{t("newPassword")}</Label>
                <PasswordInput
                  id="new-password"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={72}
                  required
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-new-password">{t("confirmNewPassword")}</Label>
                <PasswordInput
                  id="confirm-new-password"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={72}
                  required
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                />
              </div>
            </div>
            <Button type="submit" disabled={passwordMutation.isPending || statusQuery.isLoading}>
              {passwordMutation.isPending ? <Loader2 className="animate-spin" size={15} /> : null}
              {statusQuery.data?.hasPassword ? t("passwordChange") : t("passwordCreate")}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

export function ProfileStorePage() {
  const queryClient = useQueryClient();
  const { t, language } = useLanguage();
  const { user, signIn } = useAuthStore();
  const {
    data: profile,
    error,
    isLoading,
    refetch,
  } = useQuery({ queryKey: ["profile"], queryFn: getProfile });
  useSetupFocus(Boolean(profile));
  const isProducer = profile?.role?.toLowerCase() === "producer";
  const isBuyer = profile?.role?.toLowerCase() === "buyer";
  const mercadoPagoQuery = useQuery({
    queryKey: ["mercadopago-connection"],
    queryFn: getMercadoPagoConnection,
    enabled: isProducer,
  });
  const subscriptionQuery = useQuery({
    queryKey: ["producer-subscription"],
    queryFn: getProducerSubscription,
    enabled: isProducer,
  });
  const [draft, setDraft] = useState<ProfileDraft>({
    displayName: "",
    username: "",
    storeName: "",
    bio: "",
    socialLinks: {},
    publicContactEmail: "",
    paypalEmail: "",
    musicPreferences: [],
    surpriseMe: false,
  });
  const [verificationCode, setVerificationCode] = useState("");
  const [activatePlanModalOpen, setActivatePlanModalOpen] = useState(false);

  useEffect(() => {
    if (profile)
      setDraft({
        displayName: profile.displayName,
        username: profile.username ?? "",
        storeName: profile.storeName ?? "",
        bio: profile.bio ?? "",
        socialLinks: profile.socialLinks ?? {},
        publicContactEmail: profile.publicContactEmail ?? "",
        paypalEmail: profile.paypalEmail ?? "",
        musicPreferences: profile.musicPreferences ?? [],
        surpriseMe: profile.surpriseMe ?? false,
      });
  }, [profile]);

  useEffect(() => {
    if (error) toast.error(getApiErrorMessage(error));
  }, [error]);

  const syncAuthUser = (updated: Profile) => {
    if (user)
      signIn({
        ...user,
        name: capitalizeFirstLetter(updated.displayName),
        username: updated.username,
        storeName: updated.storeName,
        bio: updated.bio,
        avatar: updated.avatarUrl ?? undefined,
        emailVerified: updated.emailVerified,
        musicPreferences: updated.musicPreferences,
        surpriseMe: updated.surpriseMe,
      });
  };
  const saveMutation = useMutation({
    mutationFn: updateProfile,
    onSuccess: (updated) => {
      queryClient.setQueryData(["profile"], updated);
      syncAuthUser(updated);
      void queryClient.invalidateQueries({ queryKey: ["producer-setup"] });
      toast.success(isBuyer ? t("profileUpdated") : t("profileStoreUpdated"));
    },
    onError: (mutationError) => toast.error(getApiErrorMessage(mutationError)),
  });
  const avatarMutation = useMutation({
    mutationFn: (file: File) => uploadAvatar(file, () => undefined),
    onSuccess: (updated) => {
      queryClient.setQueryData(["profile"], updated);
      syncAuthUser(updated);
      toast.success(t("avatarUpdated"));
    },
    onError: (mutationError) => toast.error(getApiErrorMessage(mutationError)),
  });
  const requestVerificationMutation = useMutation({
    mutationFn: requestEmailVerification,
    onSuccess: (result) =>
      toast.success(
        result.devCode
          ? t("setupDevCode").replace("{code}", result.devCode)
          : t("setupCodeSent"),
      ),
    onError: (mutationError) => toast.error(getApiErrorMessage(mutationError)),
  });
  const verifyMutation = useMutation({
    mutationFn: verifyEmailVerification,
    onSuccess: () => {
      queryClient.setQueryData<Profile>(["profile"], (current) =>
        current ? { ...current, emailVerified: true } : current,
      );
      if (user) signIn({ ...user, emailVerified: true });
      setVerificationCode("");
      void queryClient.invalidateQueries({ queryKey: ["producer-setup"] });
      toast.success(t("emailVerified"));
    },
    onError: (mutationError) => toast.error(getApiErrorMessage(mutationError)),
  });
  const disconnectMutation = useMutation({
    mutationFn: disconnectMercadoPago,
    onSuccess: () => {
      queryClient.setQueryData(["mercadopago-connection"], {
        connected: false,
      });
      void queryClient.invalidateQueries({ queryKey: ["producer-setup"] });
      toast.success(t("mercadoPagoDisconnected"));
    },
    onError: (mutationError) => toast.error(getApiErrorMessage(mutationError)),
  });

  useEffect(() => {
    const status = new URLSearchParams(window.location.search).get(
      "mercadopago",
    );
    if (!status) return;
    window.history.replaceState({}, "", window.location.pathname);
    if (status === "connected") {
      toast.success(t("mercadoPagoConnected"));
      void mercadoPagoQuery.refetch();
      void queryClient.invalidateQueries({ queryKey: ["producer-setup"] });
    }
    if (status === "error") toast.error(t("mercadoPagoConnectError"));
  }, [mercadoPagoQuery, queryClient, t]);

  const publicHandle = draft.username || profile?.username || "";
  const publicUrl = `${import.meta.env.VITE_PUBLIC_APP_URL || "http://localhost:3000"}/${publicHandle}`;
  const update = (patch: Partial<ProfileDraft>) =>
    setDraft((current) => ({ ...current, ...patch }));
  const hasProfileChanges = profile
    ? comparableProfileDraft(draft, isBuyer) !==
      comparableProfileDraft(
        {
          displayName: profile.displayName,
          username: profile.username ?? "",
          storeName: profile.storeName ?? "",
          bio: profile.bio ?? "",
          socialLinks: profile.socialLinks ?? {},
          publicContactEmail: profile.publicContactEmail ?? "",
          paypalEmail: profile.paypalEmail ?? "",
          musicPreferences: profile.musicPreferences ?? [],
          surpriseMe: profile.surpriseMe ?? false,
        },
        isBuyer,
      )
    : false;
  const paymentsUnavailableMessage = t("paymentsUnavailableUntilLaunch");
  const connectMercadoPagoButton = (
    <Button
      type="button"
      onClick={() => {
        window.location.href = `${import.meta.env.VITE_API_URL || "http://localhost:3001/api/v1"}/payments/mercadopago/connect`;
      }}
      disabled={mercadoPagoQuery.isLoading || !isReadyProd}
      className={!isReadyProd ? "cursor-not-allowed" : undefined}
      aria-describedby={!isReadyProd ? "payment-launch-notice" : undefined}
    >
      <Wallet size={16} />
      {t("connectMercadoPago")}
    </Button>
  );
  const paypalEmailInput = (
    <Input
      id="profile-paypal"
      type="email"
      value={draft.paypalEmail ?? ""}
      onChange={(event) => update({ paypalEmail: event.target.value })}
      placeholder={t("paypalEmailPlaceholder")}
      disabled={!isReadyProd}
      className={!isReadyProd ? "cursor-not-allowed" : undefined}
      aria-describedby={!isReadyProd ? "payment-launch-notice" : undefined}
    />
  );

  if (isLoading)
    return (
      <div className="py-16 text-center text-sm text-slate-500">
        {t("loading")}
      </div>
    );
  if (error || !profile)
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
          <AlertCircle className="text-red-500" size={28} />
          <Button
            type="button"
            variant="outline"
            onClick={() => void refetch()}
          >
            <RefreshCw size={16} />
            {t("retry")}
          </Button>
        </CardContent>
      </Card>
    );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {isBuyer ? t("profileTitle") : t("profile")}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {isBuyer
            ? t("profileBuyerDescription")
            : t(
                "profileDescription",
               )}
        </p>
      </div>
      <Card>
        <CardHeader><div><CardTitle>{t("musicPreferencesTitle")}</CardTitle><p className="mt-1 text-xs text-slate-500">{t("musicPreferencesHint")}</p></div><Sparkles className="text-brand-600" size={21} /></CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {musicPreferenceOptions.map((option) => {
              const selected = draft.musicPreferences.includes(option);
              return <button key={option} type="button" onClick={() => update({ surpriseMe: false, musicPreferences: selected ? draft.musicPreferences.filter((item) => item !== option) : [...draft.musicPreferences, option] })} className={`rounded-full border px-3 py-2 text-xs font-semibold transition ${selected ? "border-brand-500 bg-brand-100 text-brand-800 dark:bg-brand-500/20 dark:text-brand-200" : "border-slate-200 text-slate-500 hover:border-brand-400 dark:border-slate-700"}`}>{option}</button>;
            })}
            <button type="button" onClick={() => update({ surpriseMe: true, musicPreferences: [] })} className={`rounded-full border px-3 py-2 text-xs font-bold ${draft.surpriseMe ? "border-orange-500 bg-orange-100 text-orange-800 dark:bg-orange-500/20 dark:text-orange-200" : "border-orange-300 text-orange-600"}`}>✦ {t("surpriseMe")}</button>
          </div>
        </CardContent>
      </Card>
      <div className="grid gap-6 xl:grid-cols-[1.4fr_.8fr]">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>
                {isBuyer ? t("personalData") : t("publicData")}
              </CardTitle>
              <p className="mt-1 text-xs text-slate-500">
                {isBuyer ? t("accountDataHint") : t("publicDataHint")}
              </p>
            </div>
            <UserRound className="text-brand-600" size={21} />
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-100 text-3xl font-bold text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
                {profile.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt={`${t("avatarPhoto")} de ${capitalizeFirstLetter(profile.displayName)}`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  capitalizeFirstLetter(draft.displayName).slice(0, 1) || "M"
                )}
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800 dark:text-white">
                  {t("avatarPhoto")}
                </p>
                <p className="mt-1 text-xs text-slate-500">{t("avatarHint")}</p>
                <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700 dark:bg-white dark:text-slate-900">
                  <Camera size={15} />
                  {avatarMutation.isPending
                    ? t("uploadingPhoto")
                    : t("choosePhoto")}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    disabled={avatarMutation.isPending}
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) avatarMutation.mutate(file);
                      event.target.value = "";
                    }}
                  />
                </label>
              </div>
            </div>
            <div className={isBuyer ? "" : "grid gap-4 sm:grid-cols-2"}>
              <div>
                <SetupRequirement requirement="displayName">
                <Label htmlFor="profile-display-name">{t("visibleName")}</Label>
                <Input
                  id="profile-display-name"
                  value={draft.displayName}
                  onChange={(event) =>
                    update({ displayName: event.target.value })
                  }
                  placeholder="Mundo Sonoro"
                />
                </SetupRequirement>
              </div>
              {!isBuyer && (
                <div>
                  <SetupRequirement requirement="username">
                <Label htmlFor="profile-username">
                    {t("publicUsername")}
                  </Label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-sm text-slate-400">
                      @
                    </span>
                    <Input
                      id="profile-username"
                      className="pl-8"
                      value={draft.username ?? ""}
                      onChange={(event) =>
                        update({
                          username: event.target.value
                            .toLowerCase()
                            .replace(/[^a-z0-9-]/g, ""),
                        })
                      }
                      placeholder={t("storeSlugExample")}
                    />
                  </div>
                </SetupRequirement>
                  <p className="mt-1 text-xs text-slate-400">
                    {t("usernameHint")}
                  </p>
                </div>
              )}
            </div>
            {!isBuyer && (
              <>
                <div>
                  <Label htmlFor="profile-store-name">{t("storeName")}</Label>
                  <Input
                    id="profile-store-name"
                    value={draft.storeName ?? ""}
                    onChange={(event) =>
                      update({ storeName: event.target.value })
                    }
                    placeholder="Mundo Sonoro Beats"
                  />
                </div>
                <div>
                  <SetupRequirement requirement="bio">
                <Label htmlFor="profile-bio">{t("bio")}</Label>
                  <textarea
                    id="profile-bio"
                    value={draft.bio ?? ""}
                    onChange={(event) => update({ bio: event.target.value })}
                    rows={5}
                    maxLength={500}
                    placeholder={t("bioPlaceholder")}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </SetupRequirement>
                  <p className="mt-1 text-right text-xs text-slate-400">
                    {draft.bio?.length ?? 0}/500
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <Label htmlFor="profile-public-contact-email">
                        <Mail size={14} className="mr-1 inline" />
                        {t("publicContactEmail")}
                      </Label>
                      <p className="mt-1 text-xs text-slate-500">
                        {t("publicContactHint")}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        update({ publicContactEmail: profile.email })
                      }
                    >
                      <Mail size={14} />
                      {t("useRegistrationEmail")}
                    </Button>
                  </div>
                  <Input
                    id="profile-public-contact-email"
                    type="email"
                    value={draft.publicContactEmail ?? ""}
                    onChange={(event) =>
                      update({ publicContactEmail: event.target.value })
                    }
                    placeholder={t("contactEmailExample")}
                  />
                  <p className="mt-1 text-xs text-slate-400">
                    {t("publicContactHint")} {profile.email}
                  </p>
                </div>
                <div className="space-y-4 border-t border-slate-100 pt-5 dark:border-slate-800">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-800 dark:text-white">
                      {t("socialLinks")}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {t("socialLinksHint")}
                    </p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <Label htmlFor="profile-youtube">
                        <Link2 size={14} className="mr-1 inline" />
                        YouTube
                      </Label>
                      <Input
                        id="profile-youtube"
                        value={draft.socialLinks?.youtube ?? ""}
                        onChange={(event) =>
                          update({
                            socialLinks: {
                              ...draft.socialLinks,
                              youtube: event.target.value,
                            },
                          })
                        }
                        placeholder="https://youtube.com/@..."
                      />
                    </div>
                    <div>
                      <Label htmlFor="profile-instagram">
                        <Link2 size={14} className="mr-1 inline" />
                        Instagram
                      </Label>
                      <Input
                        id="profile-instagram"
                        value={draft.socialLinks?.instagram ?? ""}
                        onChange={(event) =>
                          update({
                            socialLinks: {
                              ...draft.socialLinks,
                              instagram: event.target.value,
                            },
                          })
                        }
                        placeholder="https://instagram.com/..."
                      />
                    </div>
                    <div>
                      <Label htmlFor="profile-twitter">
                        <Link2 size={14} className="mr-1 inline" />
                        Twitter / X
                      </Label>
                      <Input
                        id="profile-twitter"
                        value={draft.socialLinks?.twitter ?? ""}
                        onChange={(event) =>
                          update({
                            socialLinks: {
                              ...draft.socialLinks,
                              twitter: event.target.value,
                            },
                          })
                        }
                        placeholder="https://x.com/..."
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="profile-other-links">
                      <Link2 size={14} className="mr-1 inline" />
                      {t("otherLinks")}
                    </Label>
                    <textarea
                      id="profile-other-links"
                      value={otherSocialLinks(draft.socialLinks)}
                      onChange={(event) =>
                        update({
                          socialLinks: replaceOtherSocialLinks(
                            draft.socialLinks,
                            event.target.value,
                          ),
                        })
                      }
                      rows={3}
                      placeholder={t("oneLinkPerLine")}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                    <p className="mt-1 text-xs text-slate-400">
                      {t("exampleLink")}
                    </p>
                  </div>
                </div>
              </>
            )}
            <div className="flex justify-end border-t border-slate-100 pt-4 dark:border-slate-800">
              <SetupRequirement requirement="saveProfile" pending={hasProfileChanges}>
              <Button
                type="button"
                onClick={() =>
                  saveMutation.mutate(
                    isBuyer
                      ? {
                          displayName: draft.displayName,
                          musicPreferences: draft.musicPreferences,
                          surpriseMe: draft.surpriseMe,
                        }
                      : draft,
                  )
                }
                disabled={
                  saveMutation.isPending ||
                  !hasProfileChanges ||
                  !draft.displayName.trim() ||
                  (!isBuyer && !draft.username?.trim())
                }
              >
                {saveMutation.isPending ? (
                  <Loader2 className="animate-spin" size={16} />
                ) : (
                  <Save size={16} />
                )}
                {t("saveChanges")}
              </Button>
              </SetupRequirement>
            </div>
          </CardContent>
        </Card>
        <div className="space-y-6">
          {!isBuyer && (
            <Card className="overflow-hidden">
              <div className="bg-gradient-to-br from-brand-600 to-mint-700 p-6 text-white">
                <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-white/20 text-2xl font-bold">
                  {profile.avatarUrl ? (
                    <img
                      src={profile.avatarUrl}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    capitalizeFirstLetter(draft.displayName).slice(0, 1) || "M"
                  )}
                </div>
                <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-white/70">
                  {t("preview")}
                </p>
                <h2 className="mt-2 text-2xl font-bold">
                  {capitalizeFirstLetter(draft.storeName || draft.displayName)}
                </h2>
                <p className="mt-1 text-sm text-white/75">
                  @{publicHandle || "tu-usuario"}
                </p>
              </div>
              <CardContent className="space-y-4">
                <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">
                  {draft.bio || t("bioPlaceholder")}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Badge className="bg-brand-100 text-brand-700">
                    <Store size={13} /> {t("producerStore")}
                  </Badge>
                  <Badge className="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <CheckCircle2 size={13} /> {t("active")}
                  </Badge>
                </div>
                {user?.role === "producer" && publicHandle && (
                  <a
                    href={publicUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:text-brand-800 dark:text-brand-400"
                  >
                    {t("viewPublicProfile")} <ExternalLink size={14} />
                  </a>
                )}
              </CardContent>
            </Card>
          )}
          {isProducer && (
            <>
              <Card>
                <CardHeader>
                  <div>
                    <CardTitle id="payments">{t("payments")}</CardTitle>
                    <p className="mt-1 text-xs text-slate-500">
                      {t("paymentConnectionHint")}
                    </p>
                  </div>
                  <Wallet className="text-brand-600" size={21} />
                </CardHeader>
                <CardContent className="space-y-4">
                  <SetupRequirement requirement="mercadoPago" pending={!mercadoPagoQuery.data?.connected}>
                  <div className="flex items-start gap-3 rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-900">
                    <div className="mt-0.5">
                      {mercadoPagoQuery.data?.connected ? (
                        <CheckCircle2 className="text-emerald-600" size={18} />
                      ) : (
                        <XCircle className="text-slate-400" size={18} />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-slate-800 dark:text-white">
                        {mercadoPagoQuery.data?.connected
                          ? t("mercadoPagoConnected")
                          : t("mercadoPagoNotConnected")}
                      </p>
                      <p className="mt-1 leading-5 text-slate-500">
                        {mercadoPagoQuery.data?.connected
                          ? t("mercadoPagoLinkedAccount").replace("{id}", mercadoPagoQuery.data.mpUserId ?? "")
                          : t("mercadoPagoConnectError")}
                      </p>
                    </div>
                  </div>
                  {mercadoPagoQuery.data?.connected ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => disconnectMutation.mutate()}
                      disabled={disconnectMutation.isPending}
                    >
                      {disconnectMutation.isPending ? (
                        <Loader2 className="animate-spin" size={16} />
                      ) : (
                        <XCircle size={16} />
                      )}
                      {t("disconnectAccount")}
                    </Button>
                  ) : (
                    isReadyProd ? (
                      connectMercadoPagoButton
                    ) : (
                      <LaunchDisabledControl message={paymentsUnavailableMessage}>
                        {connectMercadoPagoButton}
                      </LaunchDisabledControl>
                    )
                  )}
                  </SetupRequirement>
                  {!isReadyProd && (
                    <p id="payment-launch-notice" className="text-xs leading-5 text-slate-500">
                      {t("paymentsUnavailableUntilLaunch")}
                    </p>
                  )}
                  <div>
                    <Label htmlFor="profile-paypal">
                      <span className="mr-1 inline-block text-[11px] font-bold text-[#003087]">
                        PP
                      </span>
                      PayPal
                    </Label>
                    {isReadyProd ? (
                      paypalEmailInput
                    ) : (
                      <LaunchDisabledControl
                        message={paymentsUnavailableMessage}
                        className="w-full"
                      >
                        {paypalEmailInput}
                      </LaunchDisabledControl>
                    )}
                    <p className="mt-1 text-xs text-slate-400">
                      {t("paypalPaymentEmail")}
                    </p>
                    {!isReadyProd && <p className="mt-1 text-xs leading-5 text-slate-500">{t("paymentsUnavailableUntilLaunch")}</p>}
                  </div>
                  <p className="text-xs leading-5 text-slate-400">
                    {t("paymentConnectionHint")}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <div>
                    <CardTitle>{t("producerPlan")}</CardTitle>
                    <p className="mt-1 text-xs text-slate-500">
                      {t("planHint")}
                    </p>
                  </div>
                  <Zap className="text-brand-600" size={21} />
                </CardHeader>
                <CardContent className="space-y-4">
                  {subscriptionQuery.isLoading ? (
                    <p className="text-sm text-slate-500">{t("loadingPlan")}</p>
                  ) : (
                    subscriptionQuery.data && (
                      <>
                        <div className="flex items-start gap-3 rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-900">
                          <div className="mt-0.5">
                            <CheckCircle2
                              className="text-emerald-600"
                              size={18}
                            />
                          </div>
                          <div>
                            <p className="font-medium text-slate-800 dark:text-white">
                              {subscriptionQuery.data.isFree
                                ? t("freePassActive")
                                : subscriptionQuery.data.isPaid
                                  ? t("monthlyPlanActive")
                                  : subscriptionQuery.data.isTrial
                                    ? t("trialActive")
                                    : t("trialEnded")}
                            </p>
                            <p className="mt-1 leading-5 text-slate-500">
                              {subscriptionQuery.data.isFree
                                ? `${t("freeAccessBeatUsage").replace("{used}", new Intl.NumberFormat(language).format(subscriptionQuery.data.beatCount)).replace("{limit}", new Intl.NumberFormat(language).format(subscriptionQuery.data.beatLimit ?? 20))} ${t("freeUntil")} ${new Intl.DateTimeFormat(language).format(new Date(subscriptionQuery.data.freeAccessEndsAt ?? ""))}.`
                                : subscriptionQuery.data.isPaid
                                  ? t("unlimitedUpload")
                                  : t("freeAccessBeatUsage").replace("{used}", new Intl.NumberFormat(language).format(subscriptionQuery.data.beatCount)).replace("{limit}", new Intl.NumberFormat(language).format(subscriptionQuery.data.beatLimit ?? 10))}
                            </p>
                          </div>
                        </div>
                        {!subscriptionQuery.data.isPaid && !subscriptionQuery.data.canUpload && (
                          <Button
                            type="button"
                            onClick={() => setActivatePlanModalOpen(true)}
                          >
                            <Zap size={16} />
                            {t("activatePlan")}
                          </Button>
                        )}
                      </>
                    )
                  )}
                </CardContent>
              </Card>
            </>
          )}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>{t("account")}</CardTitle>
                <p className="mt-1 text-xs text-slate-500">
                  {t("accountHint")}
                </p>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <SetupRequirement requirement="emailVerification" id="profile-email-verification">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-slate-500">{t("email")}</p>
                  <p className="font-medium text-slate-800 dark:text-white">
                    {profile.email}
                  </p>
                </div>
                <Badge
                  className={
                    profile.emailVerified
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-amber-100 text-amber-700"
                  }
                >
                  {profile.emailVerified ? t("verified") : t("notVerified")}
                </Badge>
              </div>
              {!profile.emailVerified && (
                <div className="space-y-3 rounded-lg bg-amber-50 p-3 dark:bg-amber-500/10">
                  <p className="text-xs leading-5 text-amber-800 dark:text-amber-200">
                    {t("verifyEmailHint")}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => requestVerificationMutation.mutate()}
                      disabled={requestVerificationMutation.isPending}
                    >
                      {requestVerificationMutation.isPending ? (
                        <Loader2 className="animate-spin" size={15} />
                      ) : (
                        <Zap size={15} />
                      )}
                      {t("sendCode")}
                    </Button>
                    <Input
                      aria-label={t("setupEmailCode")}
                      className="w-36"
                      inputMode="numeric"
                      maxLength={6}
                      value={verificationCode}
                      onChange={(event) =>
                        setVerificationCode(
                          event.target.value.replace(/\D/g, ""),
                        )
                      }
                      placeholder={t("setupEmailCodePlaceholder")}
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => verifyMutation.mutate(verificationCode)}
                      disabled={
                        verifyMutation.isPending ||
                        verificationCode.length !== 6
                      }
                    >
                      {verifyMutation.isPending ? (
                        <Loader2 className="animate-spin" size={15} />
                      ) : (
                        <CheckCircle2 size={15} />
                      )}
                      {t("verify")}
                    </Button>
                  </div>
                </div>
              )}
              </SetupRequirement>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">{t("role")}</span>
                <span className="font-medium capitalize text-slate-800 dark:text-white">
                  {profile.role.toLowerCase()}
                </span>
              </div>
            </CardContent>
          </Card>
          <PasswordSettingsCard />
        </div>
      </div>
      <PlanActivationModal
        open={activatePlanModalOpen}
        onClose={() => setActivatePlanModalOpen(false)}
        plan="MONTHLY"
        paymentLabel="activatePlanPrice"
      />
    </div>
  );
}
