import { useEffect, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BadgePercent,
  Eye,
  MessageCircle,
  PackagePlus,
  Pause,
  Play,
  Plus,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getApiErrorMessage } from "@/lib/auth";
import { getBeatItems, type Beat } from "../catalog/catalog-api";
import {
  createBundle,
  createCoupon,
  deleteBundle,
  deleteCoupon,
  getBundles,
  getCoupons,
  updateBundle,
  updateCoupon,
  getNegotiations,
  respondToNegotiation,
  sendNegotiationMessage,
  type NegotiationOffer,
  type OfferBundle,
  type OfferCoupon,
} from "./offers-api";
import { useLanguage } from "@/providers/language-provider";
import { useAuthStore } from "@/stores/auth-store";
import { isReadyProd } from "@/lib/platform-readiness";

const money = (cents: number) =>
  new Intl.NumberFormat(document.documentElement.lang === "es" ? "es-AR" : document.documentElement.lang, { style: "currency", currency: "ARS" }).format(
    cents / 100,
  );

export function OffersPage() {
  const { t, language } = useLanguage();
  const role = useAuthStore((state) => state.user?.role);
  const canManagePromotions = role === "producer" || role === "superadmin";
  const queryClient = useQueryClient();
  const [showBundle, setShowBundle] = useState(false);
  const [showCoupon, setShowCoupon] = useState(false);
  const [detail, setDetail] = useState<
    | { kind: "bundle"; value: OfferBundle }
    | { kind: "coupon"; value: OfferCoupon }
    | null
  >(null);
  const { data: beats = [] } = useQuery({
    queryKey: ["beats"],
    queryFn: () => getBeatItems(1, 50),
    enabled: canManagePromotions,
  });
  const { data: bundles = [] } = useQuery({
    queryKey: ["bundles"],
    queryFn: getBundles,
    enabled: canManagePromotions,
  });
  const { data: coupons = [] } = useQuery({
    queryKey: ["coupons"],
    queryFn: getCoupons,
    enabled: canManagePromotions,
  });
  const toggleBundle = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      updateBundle(id, { active }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["bundles"] }),
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });
  const toggleCoupon = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      updateCoupon(id, { active }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["coupons"] }),
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });
  const removeBundle = useMutation({
    mutationFn: deleteBundle,
    onSuccess: () => {
      setDetail(null);
      queryClient.invalidateQueries({ queryKey: ["bundles"] });
      toast.success(t("bundleDeleted"));
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });
  const removeCoupon = useMutation({
    mutationFn: deleteCoupon,
    onSuccess: () => {
      setDetail(null);
      queryClient.invalidateQueries({ queryKey: ["coupons"] });
      toast.success(t("couponDeleted"));
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });
  function confirmDelete(kind: "bundle" | "coupon", id: string) {
    if (!window.confirm(t("deleteConfirm"))) return;
    if (kind === "bundle") removeBundle.mutate(id);
    else removeCoupon.mutate(id);
  }
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
          {t("promotions")}
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t("bundlesCoupons")}
        </h1>
        <p className="mt-2 text-sm text-slate-500">{t("offersDescription")}</p>
      </div>
      <NegotiationsPanel />
      {canManagePromotions && (
        <div className="grid gap-6 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>{t("beatBundles")}</CardTitle>
                  <p className="mt-1 text-xs text-slate-500">
                    {t("bundlesHint")}
                  </p>
                </div>
                <PackagePlus className="text-brand-600" size={21} />
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="max-h-[34rem] space-y-3 overflow-y-auto pr-2">
                {bundles.map((bundle) => (
                  <div
                    key={bundle.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800 dark:text-slate-100">
                        {bundle.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {bundle.items.length.toLocaleString(language)} {t("beatsUnit")} · {bundle.licenseType} ·{" "}
                        {money(bundle.priceCents)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        title={t("detail")}
                        aria-label={`${t("detail")} ${bundle.name}`}
                        onClick={() =>
                          setDetail({ kind: "bundle", value: bundle })
                        }
                      >
                        <Eye size={16} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title={bundle.active ? t("pause") : t("activate")}
                        aria-label={
                          bundle.active
                            ? `${t("pause")} ${bundle.name}`
                            : `${t("activate")} ${bundle.name}`
                        }
                        onClick={() =>
                          toggleBundle.mutate({
                            id: bundle.id,
                            active: !bundle.active,
                          })
                        }
                      >
                        {bundle.active ? (
                          <Pause size={16} />
                        ) : (
                          <Play size={16} />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title={t("deleteAction")}
                        aria-label={`${t("deleteAction")} ${bundle.name}`}
                        className="text-red-500 hover:text-red-600"
                        onClick={() => confirmDelete("bundle", bundle.id)}
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  </div>
                ))}
                {bundles.length === 0 && (
                  <p className="text-sm text-slate-500">{t("noBundles")}</p>
                )}
              </div>
              <Button className="shrink-0" onClick={() => setShowBundle(true)}>
                <Plus size={16} /> {t("newBundle")}
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>{t("coupons")}</CardTitle>
                  <p className="mt-1 text-xs text-slate-500">
                    {t("couponsHint")}
                  </p>
                </div>
                <BadgePercent className="text-brand-600" size={21} />
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="max-h-[34rem] space-y-3 overflow-y-auto pr-2">
                {coupons.map((coupon) => (
                  <div
                    key={coupon.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800 dark:text-slate-100">
                        {coupon.code} ·{" "}
                        {coupon.discountType === "PERCENTAGE"
                          ? `${coupon.discountValue}%`
                          : money(coupon.discountValue)}{" "}
                        {t("discountSuffix")}
                      </p>
                      <p className="text-xs text-slate-500">
                        {coupon.usedCount}
                        {coupon.maxRedemptions
                          ? `/${coupon.maxRedemptions}`
                          : ""}{" "}
                        {t("usesLabel")} ·{" "}
                        {coupon.beats.length
                          ? `${coupon.beats.length} beats`
                          : t("allCatalog")}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        title={t("detail")}
                        aria-label={`${t("detail")} ${coupon.code}`}
                        onClick={() =>
                          setDetail({ kind: "coupon", value: coupon })
                        }
                      >
                        <Eye size={16} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title={coupon.active ? t("pause") : t("activate")}
                        aria-label={
                          coupon.active
                            ? `${t("pause")} ${coupon.code}`
                            : `${t("activate")} ${coupon.code}`
                        }
                        onClick={() =>
                          toggleCoupon.mutate({
                            id: coupon.id,
                            active: !coupon.active,
                          })
                        }
                      >
                        {coupon.active ? (
                          <Pause size={16} />
                        ) : (
                          <Play size={16} />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title={t("deleteAction")}
                        aria-label={`${t("deleteAction")} ${coupon.code}`}
                        className="text-red-500 hover:text-red-600"
                        onClick={() => confirmDelete("coupon", coupon.id)}
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  </div>
                ))}
                {coupons.length === 0 && (
                  <p className="text-sm text-slate-500">{t("noCoupons")}</p>
                )}
              </div>
              <Button className="shrink-0" onClick={() => setShowCoupon(true)}>
                <Plus size={16} /> {t("newCoupon")}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
      {showBundle && (
        <BundleForm
          beats={beats}
          onClose={() => setShowBundle(false)}
          onSaved={() => {
            setShowBundle(false);
            queryClient.invalidateQueries({ queryKey: ["bundles"] });
          }}
          create={createBundle}
        />
      )}
      {showCoupon && (
        <CouponForm
          beats={beats}
          onClose={() => setShowCoupon(false)}
          onSaved={() => {
            setShowCoupon(false);
            queryClient.invalidateQueries({ queryKey: ["coupons"] });
          }}
          create={createCoupon}
        />
      )}
      {detail?.kind === "bundle" && (
        <BundleDetail
          bundle={detail.value}
          onClose={() => setDetail(null)}
          onDelete={() => confirmDelete("bundle", detail.value.id)}
        />
      )}
      {detail?.kind === "coupon" && (
        <CouponDetail
          coupon={detail.value}
          onClose={() => setDetail(null)}
          onDelete={() => confirmDelete("coupon", detail.value.id)}
        />
      )}
    </div>
  );
}

function formatOfferStatus(status: NegotiationOffer["status"], t: (key: string) => string) {
  return t(`offerStatus${status[0] + status.slice(1).toLowerCase()}`);
}

function NegotiationsPanel() {
  const { t, language } = useLanguage();
  const userId = useAuthStore((state) => state.user?.id);
  const role = useAuthStore((state) => state.user?.role);
  const isParticipant = role === "buyer" || role === "producer";
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [counter, setCounter] = useState("");
  const [message, setMessage] = useState("");
  const query = useQuery({
    queryKey: ["negotiations"],
    queryFn: getNegotiations,
    enabled: isParticipant,
  });
  const requestedOfferId = searchParams.get("offerId");
  useEffect(() => {
    if (requestedOfferId && query.data?.some((offer) => offer.id === requestedOfferId)) {
      setSelectedId(requestedOfferId);
    }
  }, [requestedOfferId, query.data]);
  const respond = useMutation({
    mutationFn: ({
      id,
      action,
      amountCents,
      message,
    }: {
      id: string;
      action: "ACCEPT" | "REJECT" | "COUNTER";
      amountCents?: number;
      message?: string;
    }) => respondToNegotiation(id, { action, amountCents, message }),
    onSuccess: (updated) => {
      queryClient.setQueryData<NegotiationOffer[]>(
        ["negotiations"],
        (current) =>
          current?.map((item) => (item.id === updated.id ? updated : item)),
      );
      setCounter("");
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });
  const sendMessage = useMutation({
    mutationFn: ({ id, message }: { id: string; message: string }) =>
      sendNegotiationMessage(id, message),
    onSuccess: (updated) => {
      queryClient.setQueryData<NegotiationOffer[]>(
        ["negotiations"],
        (current) =>
          current?.map((item) => (item.id === updated.id ? updated : item)),
      );
      setMessage("");
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });
  if (!isParticipant) return null;
  const selected = query.data?.find((item) => item.id === selectedId) ?? null;
  const frontendUrl =
    import.meta.env.VITE_FRONTEND_URL ?? "http://localhost:3000";
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>{t("negotiationsTitle")}</CardTitle>
          <p className="mt-1 text-xs text-slate-500">
            {t("negotiationsDescription")}
          </p>
        </div>
        <MessageCircle className="text-brand-600" size={21} />
      </CardHeader>
      <CardContent>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
          <div className="max-h-[28rem] space-y-2 overflow-y-auto pr-1">
            {query.isLoading ? (
              <p className="py-8 text-center text-sm text-slate-500">
                {t("loadingOffers")}
              </p>
            ) : query.data?.length ? (
              query.data.map((offer) => (
                <button
                  type="button"
                  key={offer.id}
                  onClick={() => setSelectedId(offer.id)}
                  className={`w-full rounded-xl border p-3 text-left transition ${selectedId === offer.id ? "border-brand-500 bg-brand-50 dark:bg-brand-950/30" : "border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-800 dark:text-white">
                        {offer.beat.title}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {role === "producer"
                          ? `${t("fromBuyer")} ${offer.buyer.displayName}`
                          : `${t("toProducer")} ${offer.producer.displayName}`}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {formatOfferStatus(offer.status, t)}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                    {money(offer.amountCents)}{" "}
                    <span className="text-xs font-normal text-slate-500">
                      · {offer.license.name}
                    </span>
                  </p>
                </button>
              ))
            ) : (
              <p className="py-8 text-center text-sm text-slate-500">
                {t("noOffers")}
              </p>
            )}
          </div>
          <div className="min-h-64 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
            {selected ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {selected.beat.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      {t("licensePrefix")} {selected.license.name} · {t("publishedPrice")}{" "}
                      {money(selected.originalPriceCents)}
                    </p>
                  </div>
                  <span className="rounded-full bg-brand-100 px-2 py-1 text-xs font-semibold text-brand-800 dark:bg-brand-950 dark:text-brand-200">
                    {formatOfferStatus(selected.status, t)}
                  </span>
                </div>
                <div className="mt-4 max-h-52 space-y-2 overflow-y-auto rounded-lg bg-slate-50 p-3 dark:bg-slate-950">
                  {selected.messages.map((item) => (
                    <div
                      key={item.id}
                      className={`rounded-lg p-3 text-sm ${item.sender.id === selected.buyer.id ? "bg-white dark:bg-slate-900" : "bg-brand-50 dark:bg-brand-950/30"}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          {item.sender.avatarUrl ? (
                            <img
                              src={item.sender.avatarUrl}
                              alt=""
                              className="h-8 w-8 shrink-0 rounded-full object-cover"
                            />
                          ) : (
                            <span
                              aria-hidden="true"
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-200"
                            >
                              {item.sender.displayName
                                .trim()
                                .split(/\s+/)
                                .slice(0, 2)
                                .map((part) => part[0])
                                .join("")
                                .toUpperCase()}
                            </span>
                          )}
                          <span className="truncate font-semibold text-slate-800 dark:text-white">
                            {item.sender.displayName}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400">
                          {new Date(item.createdAt).toLocaleString(language === "es" ? "es-AR" : language)}
                        </span>
                      </div>
                      <p className="mt-1 text-slate-600 dark:text-slate-300">
                        {item.message}
                      </p>
                      {item.proposedAmountCents !== null && (
                        <p className="mt-1 text-xs font-bold text-brand-700 dark:text-brand-300">
                          {t("proposedPrice")} {money(item.proposedAmountCents)}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
                {(selected.status === "PENDING" ||
                  selected.status === "COUNTERED") && (
                  <>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {selected.awaitingUserId === userId && (
                        <Button
                          size="sm"
                          onClick={() =>
                            respond.mutate({
                              id: selected.id,
                              action: "ACCEPT",
                            })
                          }
                          disabled={respond.isPending || !isReadyProd}
                          title={!isReadyProd ? t("paymentsUnavailableUntilLaunch") : undefined}
                        >
                          {t("acceptOffer")}
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          respond.mutate({ id: selected.id, action: "REJECT" })
                        }
                        disabled={respond.isPending}
                      >
                        {t("rejectOffer")}
                      </Button>
                      <div className="flex min-w-[14rem] flex-1 gap-2">
                        <Input
                          type="number"
                          min="1"
                          placeholder={t("counterOfferPlaceholder")}
                          value={counter}
                          onChange={(event) => setCounter(event.target.value)}
                          disabled={!isReadyProd}
                          title={!isReadyProd ? t("paymentsUnavailableUntilLaunch") : undefined}
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            respond.mutate({
                              id: selected.id,
                              action: "COUNTER",
                              amountCents: Math.round(Number(counter) * 100),
                            })
                          }
                          disabled={respond.isPending || !isReadyProd || !counter || selected.awaitingUserId !== userId}
                          title={!isReadyProd ? t("paymentsUnavailableUntilLaunch") : undefined}
                        >
                          <Send size={14} />
                          {t("counterOffer")}
                        </Button>
                      </div>
                    </div>
                    {!isReadyProd && (
                      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                        {t("paymentsUnavailableUntilLaunch")}
                      </p>
                    )}
                    <div className="mt-3 flex gap-2">
                      <Input
                        placeholder={t("messagePlaceholder")}
                        value={message}
                        onChange={(event) => setMessage(event.target.value)}
                      />
                      <Button
                        size="icon"
                        onClick={() =>
                          sendMessage.mutate({ id: selected.id, message })
                        }
                        disabled={sendMessage.isPending || !message.trim()}
                        aria-label={t("sendMessage")}
                      >
                        <Send size={15} />
                      </Button>
                    </div>
                  </>
                )}
                {selected.status === "ACCEPTED" &&
                  role === "buyer" &&
                  !selected.order && (
                    <Button
                      className="mt-4"
                      onClick={() =>
                        window.open(
                          `${frontendUrl}/offer/${selected.id}`,
                          "_blank",
                          "noopener,noreferrer",
                        )
                      }
                    >
                      {t("payAcceptedOffer")}
                    </Button>
                  )}
                {selected.status === "ACCEPTED" && selected.order && (
                  <p className="mt-4 text-sm text-emerald-700">
                    {t("offerHasOrder")}
                  </p>
                )}
              </>
            ) : (
              <div className="flex h-full min-h-56 items-center justify-center text-center text-sm text-slate-500">
                {t("selectOfferConversation")}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose?: () => void;
}) {
  const { t } = useLanguage();
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            {title}
          </h2>
          {onClose && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label={t("close")}
            >
              <X size={18} />
            </Button>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}
function DetailModal({
  title,
  children,
  onClose,
  onDelete,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  onDelete: () => void;
}) {
  const { t } = useLanguage();
  return (
    <Modal title={title} onClose={onClose}>
      <div className="mt-5 space-y-4 text-sm text-slate-600 dark:text-slate-300">
        {children}
      </div>
      <div className="mt-6 flex justify-between gap-2 border-t border-slate-200 pt-4 dark:border-slate-700">
        <Button variant="ghost" onClick={onClose}>
          {t("close")}
        </Button>
        <Button
          variant="outline"
          className="text-red-500 hover:text-red-600"
          onClick={onDelete}
        >
          <Trash2 size={16} /> {t("deleteAction")}
        </Button>
      </div>
    </Modal>
  );
}
function BundleDetail({
  bundle,
  onClose,
  onDelete,
}: {
  bundle: OfferBundle;
  onClose: () => void;
  onDelete: () => void;
}) {
  const { t, language } = useLanguage();
  return (
    <DetailModal
      title={`${t("packageDetail")} · ${bundle.name}`}
      onClose={onClose}
      onDelete={onDelete}
    >
      <div className="grid grid-cols-2 gap-3">
        <p>
          <span className="text-xs uppercase text-slate-400">
            {t("statusLabel")}
          </span>
          <br />
          {bundle.active ? t("active") : t("pause")}
        </p>
        <p>
          <span className="text-xs uppercase text-slate-400">
            {t("priceLabel")}
          </span>
          <br />
          {money(bundle.priceCents)}
        </p>
        <p>
          <span className="text-xs uppercase text-slate-400">
            {t("licenseLabel")}
          </span>
          <br />
          {bundle.licenseType}
        </p>
        <p>
          <span className="text-xs uppercase text-slate-400">
            {t("validity")}
          </span>
          <br />
          {bundle.startsAt
            ? new Date(bundle.startsAt).toLocaleDateString(language)
            : t("immediate")}{" "}
          –{" "}
          {bundle.expiresAt
            ? new Date(bundle.expiresAt).toLocaleDateString(language)
            : t("noExpiry")}
        </p>
      </div>
      <div>
        <p className="text-xs uppercase text-slate-400">
          {t("descriptionLabel")}
        </p>
        <p className="mt-1">{bundle.description || t("noDescription")}</p>
      </div>
      <div>
        <p className="text-xs uppercase text-slate-400">{t("beatsIncluded")}</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {bundle.items.map((item) => (
            <li key={item.beatId}>{item.beat.title}</li>
          ))}
        </ul>
      </div>
    </DetailModal>
  );
}
function CouponDetail({
  coupon,
  onClose,
  onDelete,
}: {
  coupon: OfferCoupon;
  onClose: () => void;
  onDelete: () => void;
}) {
  const { t, language } = useLanguage();
  return (
    <DetailModal
      title={`${t("packageDetail")} · ${coupon.code}`}
      onClose={onClose}
      onDelete={onDelete}
    >
      <div className="grid grid-cols-2 gap-3">
        <p>
          <span className="text-xs uppercase text-slate-400">
            {t("statusLabel")}
          </span>
          <br />
          {coupon.active ? t("active") : t("pause")}
        </p>
        <p>
          <span className="text-xs uppercase text-slate-400">
            {t("priceLabel")}
          </span>
          <br />
          {coupon.discountType === "PERCENTAGE"
            ? `${coupon.discountValue}%`
            : money(coupon.discountValue)}
        </p>
        <p>
          <span className="text-xs uppercase text-slate-400">
            {t("usesLabel")}
          </span>
          <br />
          {coupon.usedCount}
          {coupon.maxRedemptions
            ? ` de ${coupon.maxRedemptions}`
            : ` · ${t("noExpiry")}`}
        </p>
        <p>
          <span className="text-xs uppercase text-slate-400">
            {t("minPurchase")}
          </span>
          <br />
          {money(coupon.minimumAmountCents)}
        </p>
        <p>
          <span className="text-xs uppercase text-slate-400">
            {t("validity")}
          </span>
          <br />
          {coupon.startsAt
            ? new Date(coupon.startsAt).toLocaleDateString(language)
            : t("immediate")}{" "}
          –{" "}
          {coupon.expiresAt
            ? new Date(coupon.expiresAt).toLocaleDateString(language)
            : t("noExpiry")}
        </p>
      </div>
      <div>
        <p className="text-xs uppercase text-slate-400">
          {t("descriptionLabel")}
        </p>
        <p className="mt-1">{coupon.description || t("noDescription")}</p>
      </div>
      <div>
        <p className="text-xs uppercase text-slate-400">{t("application")}</p>
        <p className="mt-1">
          {coupon.beats.length
            ? coupon.beats.map((item) => item.beat.title).join(", ")
            : t("allCatalog")}
        </p>
      </div>
    </DetailModal>
  );
}
function BeatPicker({
  beats,
  selected,
  onChange,
}: {
  beats: Beat[];
  selected: string[];
  onChange: (value: string[]) => void;
}) {
  return (
    <div className="grid max-h-48 gap-2 overflow-y-auto rounded-xl border border-slate-200 p-3 dark:border-slate-700">
      {beats
        .filter((beat) => beat.status === "PUBLISHED")
        .map((beat) => (
          <label
            key={beat.id}
            className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200"
          >
            <input
              type="checkbox"
              checked={selected.includes(beat.id)}
              onChange={() =>
                onChange(
                  selected.includes(beat.id)
                    ? selected.filter((id) => id !== beat.id)
                    : [...selected, beat.id],
                )
              }
            />
            {beat.title}
          </label>
        ))}
    </div>
  );
}
function BundleForm({
  beats,
  onClose,
  onSaved,
  create,
}: {
  beats: Beat[];
  onClose: () => void;
  onSaved: () => void;
  create: (payload: unknown) => Promise<unknown>;
}) {
  const { t } = useLanguage();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [licenseType, setLicenseType] = useState("BASIC");
  const [price, setPrice] = useState("");
  const [beatIds, setBeatIds] = useState<string[]>([]);
  const mutation = useMutation({
    mutationFn: () =>
      create({
        name,
        description,
        licenseType,
        priceCents: Math.round(Number(price) * 100),
        beatIds,
      }),
    onSuccess: onSaved,
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });
  return (
    <Modal title={t("newBundle")}>
      <div className="mt-5 space-y-4">
        <Label>
          {t("name")}
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("offerTitleExample")}
          />
        </Label>
        <Label>
          {t("descriptionLabel")}
          <Input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t("offerDescriptionExample")}
          />
        </Label>
        <div className="grid grid-cols-2 gap-3">
          <Label>
            {t("licenseLabel")}
            <select
              value={licenseType}
              onChange={(e) => setLicenseType(e.target.value)}
              className="mt-2 h-10 w-full rounded-md border border-slate-300 bg-transparent px-3 text-sm dark:border-slate-700"
            >
              <option value="BASIC">{t("basicLicense")}</option>
              <option value="PREMIUM">{t("premiumLicense")}</option>
              <option value="UNLIMITED">{t("unlimitedLicense")}</option>
              <option value="EXCLUSIVE">{t("exclusiveLicense")}</option>
            </select>
          </Label>
          <Label>
            {t("priceLabel")} (ARS)
            <Input
              type="number"
              min="0"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </Label>
        </div>
        <Label>
          {t("beatsIncluded")}
          <BeatPicker beats={beats} selected={beatIds} onChange={setBeatIds} />
        </Label>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button
            disabled={
              mutation.isPending || beatIds.length < 2 || !name || !price
            }
            onClick={() => mutation.mutate()}
          >
            {t("newBundle")}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
function CouponForm({
  beats,
  onClose,
  onSaved,
  create,
}: {
  beats: Beat[];
  onClose: () => void;
  onSaved: () => void;
  create: (payload: unknown) => Promise<unknown>;
}) {
  const { t } = useLanguage();
  const [code, setCode] = useState("");
  const [type, setType] = useState("PERCENTAGE");
  const [value, setValue] = useState("10");
  const [max, setMax] = useState("");
  const [beatIds, setBeatIds] = useState<string[]>([]);
  const mutation = useMutation({
    mutationFn: () =>
      create({
        code,
        discountType: type,
        discountValue:
          type === "FIXED" ? Math.round(Number(value) * 100) : Number(value),
        maxRedemptions: max ? Number(max) : undefined,
        beatIds,
      }),
    onSuccess: onSaved,
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });
  return (
    <Modal title={t("newCoupon")}>
      <div className="mt-5 space-y-4">
        <Label>
          {t("code",)}
          <Input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder={t("couponExample")}
          />
        </Label>
        <div className="grid grid-cols-3 gap-3">
          <Label>
            {t("type")}
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="mt-2 h-10 w-full rounded-md border border-slate-300 bg-transparent px-3 text-sm dark:border-slate-700"
            >
              <option value="PERCENTAGE">%</option>
              <option value="FIXED">ARS</option>
            </select>
          </Label>
          <Label>
            {t("discount",)}
            <Input
              type="number"
              min="1"
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </Label>
          <Label>
            {t("maxUses",)}
            <Input
              type="number"
              min="1"
              value={max}
              onChange={(e) => setMax(e.target.value)}
              placeholder={t("noExpiry")}
            />
          </Label>
        </div>
        <Label>
          {t("application")}
          <BeatPicker beats={beats} selected={beatIds} onChange={setBeatIds} />
        </Label>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button
            disabled={mutation.isPending || !code || !value}
            onClick={() => mutation.mutate()}
          >
            {t("newCoupon")}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
