import { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  KeyRound,
  LogOut,
  Package,
  ShieldCheck,
  Smartphone,
  UserCheck,
  X,
} from 'lucide-react';
import type {
  OrderRecord,
  OrderStatus,
  OwnerProfile,
  PublicStorefrontInfo,
} from '../data/catalog.ts';

interface OwnerPortalModalProps {
  isOpen: boolean;
  authToken: string | null;
  onSetAuthToken: (token: string | null) => void;
  onStoreInfoUpdated: (info: PublicStorefrontInfo) => void;
  onClose: () => void;
}

interface OwnerStatusResponse {
  needsClaim: boolean;
  envConfigured: boolean;
  ownerEmail: string;
  businessName: string;
}

interface OwnerOverviewResponse {
  ownerProfile: OwnerProfile;
  orders: OrderRecord[];
  metrics: {
    totalRevenue: number;
    orderCount: number;
    activeOrderCount: number;
    unitsSold: number;
    byMethod: {
      card: number;
      upi: number;
      cod: number;
    };
  };
}

const ORDER_STATUS_OPTIONS: OrderStatus[] = [
  'Confirmed — Preparing Shipment',
  'Dispatched — In Transit',
  'Delivered',
  'Cancelled',
];

export function OwnerPortalModal({
  isOpen,
  authToken,
  onSetAuthToken,
  onStoreInfoUpdated,
  onClose,
}: OwnerPortalModalProps) {
  const [statusLoading, setStatusLoading] = useState(false);
  const [ownerStatus, setOwnerStatus] = useState<OwnerStatusResponse | null>(null);

  // Auth form states
  const [claimName, setClaimName] = useState('');
  const [claimUpi, setClaimUpi] = useState('');
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Overview states
  const [activeTab, setActiveTab] = useState<'orders' | 'ownership'>('orders');
  const [overview, setOverview] = useState<OwnerOverviewResponse | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);

  // Editable Ownership profile state
  const [ownerName, setOwnerName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [supportPhone, setSupportPhone] = useState('');
  const [studioAddress, setStudioAddress] = useState('');
  const [upiId, setUpiId] = useState('');
  const [taxId, setTaxId] = useState('');
  const [publicContactEnabled, setPublicContactEnabled] = useState(true);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null,
  );
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || authToken) return;
    setStatusLoading(true);
    setAuthError(null);
    fetch('/api/owner/status')
      .then((res) => res.json())
      .then((data: OwnerStatusResponse) => {
        setOwnerStatus(data);
      })
      .catch(() => {
        setAuthError('Unable to check owner portal status.');
      })
      .finally(() => setStatusLoading(false));
  }, [isOpen, authToken]);

  const loadOverview = async (token: string) => {
    setOverviewLoading(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/owner/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onSetAuthToken(null);
        setOverview(null);
        return;
      }
      const data = (await res.json()) as OwnerOverviewResponse;
      setOverview(data);
      const p = data.ownerProfile;
      setOwnerName(p.ownerName);
      setBusinessName(p.businessName);
      setOwnerEmail(p.ownerEmail);
      setSupportPhone(p.supportPhone);
      setStudioAddress(p.studioAddress);
      setUpiId(p.upiId);
      setTaxId(p.taxId);
      setPublicContactEnabled(p.publicContactEnabled);
    } catch {
      setAuthError('Unable to load store records.');
    } finally {
      setOverviewLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && authToken) {
      void loadOverview(authToken);
    }
  }, [isOpen, authToken]);

  if (!isOpen) return null;

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/owner/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          passcode: passcodeInput,
          ownerName: claimName,
          upiId: claimUpi,
        }),
      });
      const data = (await res.json()) as {
        token?: string;
        storeInfo?: PublicStorefrontInfo;
        error?: string;
      };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Could not claim store ownership.');
        return;
      }
      setPasscodeInput('');
      if (data.storeInfo) {
        onStoreInfoUpdated(data.storeInfo);
      }
      onSetAuthToken(data.token);
    } catch {
      setAuthError('Network error while claiming ownership.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/owner/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Incorrect owner passcode.');
        return;
      }
      setPasscodeInput('');
      onSetAuthToken(data.token);
    } catch {
      setAuthError('Network error while signing in.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setProfileFeedback(null);
    setProfileSaving(true);
    try {
      const res = await fetch('/api/owner/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          ownerName,
          businessName,
          ownerEmail,
          supportPhone,
          studioAddress,
          upiId,
          taxId,
          publicContactEnabled,
        }),
      });
      const data = (await res.json()) as {
        ownerProfile?: OwnerProfile;
        storeInfo?: PublicStorefrontInfo;
        error?: string;
      };
      if (res.status === 401) {
        onSetAuthToken(null);
        return;
      }
      if (!res.ok || !data.ownerProfile) {
        setProfileFeedback({
          type: 'err',
          text: data.error || 'Could not update ownership details.',
        });
        return;
      }
      if (data.storeInfo) {
        onStoreInfoUpdated(data.storeInfo);
      }
      setOverview((prev) => (prev ? { ...prev, ownerProfile: data.ownerProfile! } : prev));
      setProfileFeedback({
        type: 'ok',
        text: 'Ownership & payout details saved and synced to the storefront.',
      });
    } catch {
      setProfileFeedback({
        type: 'err',
        text: 'Network error while saving ownership details.',
      });
    } finally {
      setProfileSaving(false);
    }
  };

  const handleStatusChange = async (orderNumber: string, status: OrderStatus) => {
    if (!authToken) return;
    setUpdatingOrderId(orderNumber);
    try {
      const res = await fetch(`/api/owner/orders/${encodeURIComponent(orderNumber)}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ status }),
      });
      if (res.status === 401) {
        onSetAuthToken(null);
        return;
      }
      if (res.ok) {
        await loadOverview(authToken);
      }
    } finally {
      setUpdatingOrderId(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Store Ownership and Purchase Records"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/60 backdrop-blur-[2px] p-0 sm:p-6 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-[980px] bg-[#FAFAFA] border border-[#E5E4E0] shadow-2xl max-h-[100dvh] sm:max-h-[90dvh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-[#FFFFFF] border-b border-[#E5E4E0] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <UserCheck className="w-4 h-4 text-[#785E2B]" />
            <h2 className="font-serif text-2xl font-medium text-[#141413]">
              Store Ownership &amp; Sales Portal
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {authToken && (
              <button
                type="button"
                onClick={() => {
                  onSetAuthToken(null);
                  setOverview(null);
                }}
                className="min-h-[38px] px-3 text-xs font-medium text-[#5C5A55] hover:text-[#141413] border border-[#E5E4E0] bg-[#FAFAFA] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close owner portal"
              className="w-10 h-10 flex items-center justify-center text-[#5C5A55] hover:text-[#141413] hover:bg-[#F3F2F0] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Unauthenticated State: First-Run Claim OR Sign In */}
        {!authToken ? (
          <div className="p-6 sm:p-10 bg-[#FFFFFF] overflow-y-auto">
            <div className="max-w-[460px] mx-auto">
              {statusLoading ? (
                <p className="text-sm text-[#5C5A55] text-center py-8">
                  Verifying ownership configuration...
                </p>
              ) : ownerStatus?.needsClaim ? (
                <form onSubmit={handleClaim} className="space-y-5">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#785E2B]">
                      First-Run Owner Setup
                    </p>
                    <h3 className="mt-1.5 font-serif text-3xl text-[#141413]">
                      Claim Your Store Ownership
                    </h3>
                    <p className="mt-2 text-sm text-[#5C5A55]">
                      Registered account:{' '}
                      <span className="font-medium text-[#141413]">{ownerStatus.ownerEmail}</span>.
                      Set a private passcode to protect your purchase records, customer addresses, and
                      UPI payout settings.
                    </p>
                  </div>

                  {authError && (
                    <div
                      role="alert"
                      className="p-3 bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]"
                    >
                      {authError}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">
                      Your Full Name
                    </label>
                    <input
                      type="text"
                      value={claimName}
                      onChange={(e) => setClaimName(e.target.value)}
                      placeholder="Srivalli Tadi"
                      className="w-full min-h-[42px] px-3.5 text-sm bg-[#FAFAFA] border border-[#D9D6CE] text-[#141413] focus:outline-none focus:border-[#141413]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">
                      Merchant UPI ID (Optional — e.g. name@okicici)
                    </label>
                    <input
                      type="text"
                      value={claimUpi}
                      onChange={(e) => setClaimUpi(e.target.value)}
                      placeholder="yourhandle@okhdfcbank"
                      className="w-full min-h-[42px] px-3.5 text-sm font-mono bg-[#FAFAFA] border border-[#D9D6CE] text-[#141413] focus:outline-none focus:border-[#141413]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">
                      Create Owner Passcode (min 8 characters)
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={passcodeInput}
                      onChange={(e) => setPasscodeInput(e.target.value)}
                      placeholder="••••••••"
                      className="w-full min-h-[42px] px-3.5 text-sm bg-[#FAFAFA] border border-[#D9D6CE] text-[#141413] focus:outline-none focus:border-[#141413]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={authSubmitting}
                    className="w-full min-h-[46px] px-6 py-3 bg-[#141413] text-[#FAFAFA] text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[#2C2B28] transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <KeyRound className="w-4 h-4" />
                    {authSubmitting ? 'Securing Owner Portal...' : 'Claim Ownership & Enter'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleLogin} className="space-y-5">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#785E2B]">
                      Protected Owner Access
                    </p>
                    <h3 className="mt-1.5 font-serif text-3xl text-[#141413]">Owner Sign In</h3>
                    <p className="mt-2 text-sm text-[#5C5A55]">
                      Enter your owner passcode for{' '}
                      <span className="font-medium text-[#141413]">
                        {ownerStatus?.ownerEmail || 'srivallitadi5@gmail.com'}
                      </span>{' '}
                      to inspect purchase records and edit ownership details.
                    </p>
                  </div>

                  {authError && (
                    <div
                      role="alert"
                      className="p-3 bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]"
                    >
                      {authError}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">
                      Owner Passcode
                    </label>
                    <input
                      type="password"
                      required
                      value={passcodeInput}
                      onChange={(e) => setPasscodeInput(e.target.value)}
                      placeholder="Enter your passcode"
                      className="w-full min-h-[42px] px-3.5 text-sm bg-[#FAFAFA] border border-[#D9D6CE] text-[#141413] focus:outline-none focus:border-[#141413]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={authSubmitting}
                    className="w-full min-h-[46px] px-6 py-3 bg-[#141413] text-[#FAFAFA] text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[#2C2B28] transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <KeyRound className="w-4 h-4" />
                    {authSubmitting ? 'Verifying...' : 'Unlock Owner Portal'}
                  </button>
                </form>
              )}
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Portal Tabs */}
            <div className="px-6 py-3 bg-[#F3F2F0] border-b border-[#E5E4E0] flex flex-wrap items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-1.5 p-1 bg-[#E7E4DC]">
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className={`min-h-[38px] px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeTab === 'orders'
                      ? 'bg-[#FFFFFF] text-[#141413] shadow-xs'
                      : 'text-[#5C5A55] hover:text-[#141413]'
                  }`}
                >
                  Purchase Records ({overview?.orders.length ?? 0})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('ownership')}
                  className={`min-h-[38px] px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeTab === 'ownership'
                      ? 'bg-[#FFFFFF] text-[#141413] shadow-xs'
                      : 'text-[#5C5A55] hover:text-[#141413]'
                  }`}
                >
                  Ownership &amp; UPI Details
                </button>
              </div>

              <span className="text-xs text-[#5C5A55] font-mono">
                Owner: {overview?.ownerProfile.ownerEmail || 'srivallitadi5@gmail.com'}
              </span>
            </div>

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto p-6 sm:p-8 bg-[#FAFAFA]">
              {overviewLoading && !overview ? (
                <p className="text-sm text-[#5C5A55] py-8 text-center">
                  Loading store records...
                </p>
              ) : activeTab === 'orders' && overview ? (
                <div className="space-y-6">
                  {/* Honest Payout & Settlement Explanation */}
                  <div className="p-4 bg-[#FFFFFF] border border-[#E5E4E0] flex items-start gap-3 text-xs text-[#5C5A55]">
                    <ShieldCheck className="w-4 h-4 text-[#785E2B] shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-medium text-[#141413]">
                        How order records &amp; UPI / bank settlements work
                      </p>
                      <p>
                        Every customer purchase is recorded here on your server. When your UPI ID is
                        added under Ownership &amp; UPI Details, customers see your UPI ID at
                        checkout and submit their 12-digit UTR reference after paying from their UPI
                        app. Card checkout currently validates and masks test cards without moving
                        real bank funds—connect a live gateway (such as Razorpay or Stripe) for
                        automated bank settlement.
                      </p>
                    </div>
                  </div>

                  {/* Metrics Row */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="p-4 bg-[#FFFFFF] border border-[#E5E4E0]">
                      <p className="text-xs uppercase tracking-wider text-[#5C5A55]">
                        Recorded Sales
                      </p>
                      <p className="mt-1.5 font-serif text-2xl font-medium text-[#141413] tabular-nums">
                        ${overview.metrics.totalRevenue.toFixed(2)}
                      </p>
                    </div>
                    <div className="p-4 bg-[#FFFFFF] border border-[#E5E4E0]">
                      <p className="text-xs uppercase tracking-wider text-[#5C5A55]">Orders</p>
                      <p className="mt-1.5 font-serif text-2xl font-medium text-[#141413] tabular-nums">
                        {overview.metrics.orderCount}
                      </p>
                    </div>
                    <div className="p-4 bg-[#FFFFFF] border border-[#E5E4E0]">
                      <p className="text-xs uppercase tracking-wider text-[#5C5A55]">Units Sold</p>
                      <p className="mt-1.5 font-serif text-2xl font-medium text-[#141413] tabular-nums">
                        {overview.metrics.unitsSold}
                      </p>
                    </div>
                    <div className="p-4 bg-[#FFFFFF] border border-[#E5E4E0]">
                      <p className="text-xs uppercase tracking-wider text-[#5C5A55]">
                        UPI / Card / COD
                      </p>
                      <p className="mt-1.5 text-xs font-mono text-[#141413] tabular-nums">
                        ${overview.metrics.byMethod.upi.toFixed(0)} · $
                        {overview.metrics.byMethod.card.toFixed(0)} · $
                        {overview.metrics.byMethod.cod.toFixed(0)}
                      </p>
                    </div>
                  </div>

                  {/* All Customer Orders */}
                  {overview.orders.length === 0 ? (
                    <div className="p-10 bg-[#FFFFFF] border border-[#E5E4E0] text-center">
                      <Package className="w-8 h-8 text-[#8C887E] mx-auto mb-3" strokeWidth={1.3} />
                      <p className="font-serif text-xl text-[#141413]">No customer purchases yet</p>
                      <p className="mt-1 text-sm text-[#5C5A55]">
                        Completed customer orders from the storefront checkout will appear here with
                        full customer details and payment references.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {overview.orders.map((order) => (
                        <div
                          key={order.orderNumber}
                          className="p-5 bg-[#FFFFFF] border border-[#E5E4E0] space-y-4"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#ECEAE5]">
                            <div>
                              <p className="text-xs font-mono font-medium text-[#141413]">
                                #{order.orderNumber} ·{' '}
                                {new Date(order.createdAt).toLocaleString()}
                              </p>
                              <p className="text-xs text-[#5C5A55] mt-0.5">
                                {order.shippingAddress.fullName} · {order.shippingAddress.email} ·{' '}
                                {order.shippingAddress.phone}
                              </p>
                            </div>

                            <div className="flex items-center gap-3">
                              <select
                                value={order.status}
                                disabled={updatingOrderId === order.orderNumber}
                                onChange={(e) =>
                                  void handleStatusChange(
                                    order.orderNumber,
                                    e.target.value as OrderStatus,
                                  )
                                }
                                aria-label={`Status for order ${order.orderNumber}`}
                                className="min-h-[36px] px-2.5 text-xs bg-[#FAFAFA] border border-[#D9D6CE] text-[#141413] focus:outline-none focus:border-[#141413] cursor-pointer"
                              >
                                {ORDER_STATUS_OPTIONS.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>
                              <span className="text-sm font-semibold text-[#141413] tabular-nums">
                                ${order.total.toFixed(2)}
                              </span>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                            <div className="space-y-1 text-[#5C5A55]">
                              <p className="font-medium text-[#141413]">Items Purchased</p>
                              {order.items.map((item) => (
                                <p key={`${order.orderNumber}-${item.sku}-${item.variant}`}>
                                  {item.name} ({item.variant}) × {item.quantity} — $
                                  {item.lineTotal.toFixed(2)}
                                </p>
                              ))}
                            </div>
                            <div className="space-y-1 text-[#5C5A55]">
                              <p className="font-medium text-[#141413]">Payment &amp; Destination</p>
                              <p>{order.paymentSummary}</p>
                              <p className="text-[#785E2B]">{order.paymentNote}</p>
                              <p>
                                {order.shippingAddress.addressLine1}, {order.shippingAddress.city},{' '}
                                {order.shippingAddress.state} {order.shippingAddress.postalCode}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <form
                  onSubmit={handleSaveProfile}
                  className="max-w-[680px] bg-[#FFFFFF] border border-[#E5E4E0] p-6 sm:p-8 space-y-5"
                >
                  <div className="flex items-start gap-3 pb-4 border-b border-[#ECEAE5]">
                    <Building2 className="w-5 h-5 text-[#785E2B] shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-serif text-2xl text-[#141413]">
                        Store Ownership &amp; Merchant UPI Profile
                      </h3>
                      <p className="text-xs text-[#5C5A55] mt-1">
                        Update your owner details displayed in the Storefront Ownership section and
                        configure your UPI ID for customer checkout.
                      </p>
                    </div>
                  </div>

                  {profileFeedback && (
                    <div
                      role="status"
                      className={`p-3 border text-xs flex items-center gap-2 ${
                        profileFeedback.type === 'ok'
                          ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
                          : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                      }`}
                    >
                      {profileFeedback.type === 'ok' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                      <span>{profileFeedback.text}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">
                        Owner Full Name
                      </label>
                      <input
                        type="text"
                        value={ownerName}
                        onChange={(e) => setOwnerName(e.target.value)}
                        placeholder="Srivalli Tadi"
                        className="w-full min-h-[42px] px-3.5 text-sm bg-[#FAFAFA] border border-[#D9D6CE] text-[#141413] focus:outline-none focus:border-[#141413]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">
                        Brand / Business Name
                      </label>
                      <input
                        type="text"
                        required
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        className="w-full min-h-[42px] px-3.5 text-sm bg-[#FAFAFA] border border-[#D9D6CE] text-[#141413] focus:outline-none focus:border-[#141413]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">
                        Owner Contact Email
                      </label>
                      <input
                        type="email"
                        required
                        value={ownerEmail}
                        onChange={(e) => setOwnerEmail(e.target.value)}
                        className="w-full min-h-[42px] px-3.5 text-sm bg-[#FAFAFA] border border-[#D9D6CE] text-[#141413] focus:outline-none focus:border-[#141413]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">
                        Business Support Phone
                      </label>
                      <input
                        type="tel"
                        value={supportPhone}
                        onChange={(e) => setSupportPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full min-h-[42px] px-3.5 text-sm bg-[#FAFAFA] border border-[#D9D6CE] text-[#141413] focus:outline-none focus:border-[#141413]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">
                        Studio / Dispatch Address
                      </label>
                      <input
                        type="text"
                        value={studioAddress}
                        onChange={(e) => setStudioAddress(e.target.value)}
                        placeholder="Studio Address, City, Country"
                        className="w-full min-h-[42px] px-3.5 text-sm bg-[#FAFAFA] border border-[#D9D6CE] text-[#141413] focus:outline-none focus:border-[#141413]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">
                        <span className="inline-flex items-center gap-1.5">
                          <Smartphone className="w-3.5 h-3.5 text-[#785E2B]" />
                          Merchant UPI ID (VPA)
                        </span>
                      </label>
                      <input
                        type="text"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        placeholder="yourname@okicici"
                        className="w-full min-h-[42px] px-3.5 text-sm font-mono bg-[#FAFAFA] border border-[#D9D6CE] text-[#141413] focus:outline-none focus:border-[#141413]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">
                        GST / Tax Registration (Optional)
                      </label>
                      <input
                        type="text"
                        value={taxId}
                        onChange={(e) => setTaxId(e.target.value)}
                        placeholder="Optional registration number"
                        className="w-full min-h-[42px] px-3.5 text-sm font-mono bg-[#FAFAFA] border border-[#D9D6CE] text-[#141413] focus:outline-none focus:border-[#141413]"
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-2.5 text-xs text-[#141413] pt-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={publicContactEnabled}
                      onChange={(e) => setPublicContactEnabled(e.target.checked)}
                      className="w-4 h-4 accent-[#141413]"
                    />
                    <span>
                      Show verified owner &amp; studio contact details in the public Ownership
                      section
                    </span>
                  </label>

                  <div className="pt-4 border-t border-[#ECEAE5] flex justify-end">
                    <button
                      type="submit"
                      disabled={profileSaving}
                      className="min-h-[44px] px-6 py-2.5 bg-[#141413] text-[#FAFAFA] text-sm font-medium hover:bg-[#2C2B28] transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {profileSaving ? 'Saving Details...' : 'Save Ownership Details'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
