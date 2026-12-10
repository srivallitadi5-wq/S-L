import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Lock,
  Package,
  ShieldCheck,
  Smartphone,
  Truck,
  X,
} from 'lucide-react';
import {
  EXPRESS_SHIPPING_FEE,
  FREE_SHIPPING_THRESHOLD,
  PROMO_RULES,
  STANDARD_SHIPPING_FEE,
  TAX_RATE,
  type OrderRecord,
  type PublicStorefrontInfo,
} from '../data/catalog.ts';
import type { BagItem } from './BagDrawer.tsx';
import { ProductMedia } from './ProductMedia.tsx';

interface CheckoutModalProps {
  isOpen: boolean;
  items: BagItem[];
  promoCode: string;
  storeInfo: PublicStorefrontInfo | null;
  onClose: () => void;
  onOrderConfirmed: (order: OrderRecord) => void;
  onViewOrders: () => void;
  onOpenOwnerPortal: () => void;
}

function formatCardDisplay(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatExpiryDisplay(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length >= 3) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return digits;
}

export function CheckoutModal({
  isOpen,
  items,
  promoCode,
  storeInfo,
  onClose,
  onOrderConfirmed,
  onViewOrders,
  onOpenOwnerPortal,
}: CheckoutModalProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('United States');

  const [deliveryMethod, setDeliveryMethod] = useState<'standard' | 'express'>('standard');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'upi' | 'cod'>('card');

  const [cardholder, setCardholder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');
  const [upiUtr, setUpiUtr] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setCopiedUpi(false);
      if (items.length > 0) {
        setConfirmedOrder(null);
      }
    }
  }, [isOpen, items.length]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  const activeRule = PROMO_RULES.find(
    (r) => r.code === promoCode.toUpperCase() && subtotal >= r.minSubtotal,
  );
  const discount = activeRule ? Math.round(subtotal * activeRule.discountRate * 100) / 100 : 0;
  const discountedSubtotal = Math.max(0, subtotal - discount);
  const shippingFee =
    deliveryMethod === 'express'
      ? EXPRESS_SHIPPING_FEE
      : discountedSubtotal >= FREE_SHIPPING_THRESHOLD
        ? 0
        : STANDARD_SHIPPING_FEE;
  const tax = Math.round(discountedSubtotal * TAX_RATE * 100) / 100;
  const total = Math.round((discountedSubtotal + shippingFee + tax) * 100) / 100;

  const merchantUpiId = storeInfo?.upiId || '';
  const upiPayUri = merchantUpiId
    ? `upi://pay?pa=${encodeURIComponent(merchantUpiId)}&pn=${encodeURIComponent(
        storeInfo?.businessName || 'Sorel & Loom Atelier',
      )}&am=${total.toFixed(2)}`
    : '';

  const handleCopyUpi = () => {
    if (!merchantUpiId) return;
    navigator.clipboard?.writeText(merchantUpiId).catch(() => {});
    setCopiedUpi(true);
    window.setTimeout(() => setCopiedUpi(false), 1800);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: items.map((i) => ({
            productId: i.product.id,
            variant: i.variant,
            quantity: i.quantity,
          })),
          promoCode: activeRule?.code || '',
          deliveryMethod,
          paymentMethod,
          shippingAddress: {
            fullName,
            email,
            phone,
            addressLine1,
            addressLine2,
            city,
            state,
            postalCode,
            country,
          },
          paymentDetails:
            paymentMethod === 'card'
              ? {
                  cardholder,
                  cardNumber,
                  expiry,
                  cvc,
                }
              : paymentMethod === 'upi'
                ? { utr: upiUtr }
                : undefined,
        }),
      });

      const data = (await response.json()) as { order?: OrderRecord; error?: string };
      if (!response.ok || !data.order) {
        setErrorMsg(data.error || 'Unable to process checkout. Please review your details.');
        return;
      }

      setCardNumber('');
      setExpiry('');
      setCvc('');
      setUpiUtr('');
      setConfirmedOrder(data.order);
      onOrderConfirmed(data.order);
    } catch {
      setErrorMsg('Network interruption while verifying checkout. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Secure Checkout"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/60 backdrop-blur-[2px] p-0 sm:p-6 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="relative w-full max-w-[1040px] bg-[#FAFAFA] border border-[#E5E4E0] shadow-2xl max-h-[100dvh] sm:max-h-[92dvh] flex flex-col overflow-hidden">
        {/* Checkout Header */}
        <div className="px-6 py-4 bg-[#FFFFFF] border-b border-[#E5E4E0] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-[#785E2B]" />
            <h2 className="font-serif text-2xl font-medium text-[#141413]">
              {confirmedOrder ? 'Order Confirmation' : 'Secure Checkout'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close checkout"
            className="w-10 h-10 flex items-center justify-center text-[#5C5A55] hover:text-[#141413] hover:bg-[#F3F2F0] transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Confirmed Order Receipt State */}
        {confirmedOrder ? (
          <div className="overflow-y-auto p-6 sm:p-10 bg-[#FFFFFF]">
            <div className="max-w-[720px] mx-auto">
              <div className="flex items-start gap-4 pb-6 border-b border-[#E5E4E0]">
                <CheckCircle2 className="w-7 h-7 text-[#2D6A4F] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-mono uppercase tracking-wider text-[#2D6A4F]">
                    Order #{confirmedOrder.orderNumber} · {confirmedOrder.status}
                  </p>
                  <h3 className="mt-1 font-serif text-3xl text-[#141413]">
                    Thank you, {confirmedOrder.shippingAddress.fullName}
                  </h3>
                  <p className="mt-1.5 text-sm text-[#5C5A55]">
                    Your purchase record has been saved to the store ledger for{' '}
                    <span className="text-[#141413] font-medium">
                      {confirmedOrder.shippingAddress.email}
                    </span>
                    .
                  </p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-6 pb-6 border-b border-[#E5E4E0] text-sm">
                <div>
                  <p className="text-xs uppercase tracking-wider text-[#5C5A55] mb-1.5">
                    Shipping Destination
                  </p>
                  <p className="font-medium text-[#141413]">
                    {confirmedOrder.shippingAddress.fullName}
                  </p>
                  <p className="text-[#5C5A55]">
                    {confirmedOrder.shippingAddress.addressLine1}
                    {confirmedOrder.shippingAddress.addressLine2
                      ? `, ${confirmedOrder.shippingAddress.addressLine2}`
                      : ''}
                  </p>
                  <p className="text-[#5C5A55]">
                    {confirmedOrder.shippingAddress.city}, {confirmedOrder.shippingAddress.state}{' '}
                    {confirmedOrder.shippingAddress.postalCode}
                  </p>
                  <p className="text-[#5C5A55]">{confirmedOrder.shippingAddress.country}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-[#5C5A55] mb-1.5">
                    Payment &amp; Dispatch
                  </p>
                  <p className="font-medium text-[#141413]">{confirmedOrder.paymentSummary}</p>
                  <p className="text-xs text-[#785E2B] mt-1">{confirmedOrder.paymentNote}</p>
                  <p className="text-[#5C5A55] mt-1">
                    {confirmedOrder.deliveryMethod === 'express'
                      ? 'Insured Express Courier (1–2 business days)'
                      : 'Insured Standard Delivery (3–5 business days)'}
                  </p>
                </div>
              </div>

              <div className="mt-6 space-y-4">
                {confirmedOrder.items.map((item) => (
                  <div
                    key={`${item.productId}-${item.variant}`}
                    className="flex items-center justify-between gap-4 text-sm"
                  >
                    <div>
                      <p className="font-medium text-[#141413]">
                        {item.name}{' '}
                        <span className="text-[#5C5A55] font-normal">× {item.quantity}</span>
                      </p>
                      <p className="text-xs text-[#5C5A55]">
                        {item.sku} · Option: {item.variant}
                      </p>
                    </div>
                    <span className="font-medium text-[#141413] tabular-nums">
                      ${item.lineTotal.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-6 pt-5 border-t border-[#E5E4E0] space-y-1.5 text-sm">
                <div className="flex justify-between text-[#5C5A55]">
                  <span>Subtotal</span>
                  <span className="tabular-nums">${confirmedOrder.subtotal.toFixed(2)}</span>
                </div>
                {confirmedOrder.discount > 0 && (
                  <div className="flex justify-between text-[#2D6A4F]">
                    <span>Promo ({confirmedOrder.promoCode})</span>
                    <span className="tabular-nums">-${confirmedOrder.discount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#5C5A55]">
                  <span>Shipping</span>
                  <span className="tabular-nums">
                    {confirmedOrder.shippingFee === 0
                      ? 'Complimentary'
                      : `$${confirmedOrder.shippingFee.toFixed(2)}`}
                  </span>
                </div>
                <div className="flex justify-between text-[#5C5A55]">
                  <span>Estimated Tax</span>
                  <span className="tabular-nums">${confirmedOrder.tax.toFixed(2)}</span>
                </div>
                <div className="pt-2.5 border-t border-[#ECEAE5] flex justify-between text-base font-semibold text-[#141413]">
                  <span>Order Total</span>
                  <span className="tabular-nums">${confirmedOrder.total.toFixed(2)}</span>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] px-6 py-2.5 bg-[#141413] text-[#FAFAFA] text-sm font-medium hover:bg-[#2C2B28] transition-colors cursor-pointer"
                >
                  Continue Shopping
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewOrders();
                  }}
                  className="min-h-[44px] px-5 py-2.5 border border-[#D9D6CE] bg-[#FAFAFA] text-[#141413] text-sm font-medium hover:border-[#141413] transition-colors cursor-pointer"
                >
                  View Order History
                </button>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
            {/* Left: Shipping, Delivery & Payment Form */}
            <div className="lg:col-span-7 p-6 sm:p-8 space-y-8 bg-[#FFFFFF] border-b lg:border-b-0 lg:border-r border-[#E5E4E0]">
              {errorMsg && (
                <div
                  role="alert"
                  className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]"
                >
                  {errorMsg}
                </div>
              )}

              {/* Step 1: Contact & Shipping */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#141413] mb-4">
                  01. Contact &amp; Shipping Address
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Claire Beaumont"
                      className="w-full min-h-[42px] px-3.5 text-sm bg-[#FAFAFA] border border-[#D9D6CE] text-[#141413] focus:outline-none focus:border-[#141413]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="claire@example.com"
                      className="w-full min-h-[42px] px-3.5 text-sm bg-[#FAFAFA] border border-[#D9D6CE] text-[#141413] focus:outline-none focus:border-[#141413]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 (415) 555-0192"
                      className="w-full min-h-[42px] px-3.5 text-sm bg-[#FAFAFA] border border-[#D9D6CE] text-[#141413] focus:outline-none focus:border-[#141413]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">
                      Street Address
                    </label>
                    <input
                      type="text"
                      required
                      value={addressLine1}
                      onChange={(e) => setAddressLine1(e.target.value)}
                      placeholder="412 Mercer Street"
                      className="w-full min-h-[42px] px-3.5 text-sm bg-[#FAFAFA] border border-[#D9D6CE] text-[#141413] focus:outline-none focus:border-[#141413]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">
                      Apartment / Suite (Optional)
                    </label>
                    <input
                      type="text"
                      value={addressLine2}
                      onChange={(e) => setAddressLine2(e.target.value)}
                      placeholder="Suite 4B"
                      className="w-full min-h-[42px] px-3.5 text-sm bg-[#FAFAFA] border border-[#D9D6CE] text-[#141413] focus:outline-none focus:border-[#141413]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">City</label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="New York"
                      className="w-full min-h-[42px] px-3.5 text-sm bg-[#FAFAFA] border border-[#D9D6CE] text-[#141413] focus:outline-none focus:border-[#141413]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">
                        State
                      </label>
                      <input
                        type="text"
                        required
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        placeholder="NY"
                        className="w-full min-h-[42px] px-3.5 text-sm bg-[#FAFAFA] border border-[#D9D6CE] text-[#141413] focus:outline-none focus:border-[#141413]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">
                        Postal Code
                      </label>
                      <input
                        type="text"
                        required
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        placeholder="10013"
                        className="w-full min-h-[42px] px-3.5 text-sm bg-[#FAFAFA] border border-[#D9D6CE] text-[#141413] focus:outline-none focus:border-[#141413]"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">
                      Country
                    </label>
                    <select
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="w-full min-h-[42px] px-3.5 text-sm bg-[#FAFAFA] border border-[#D9D6CE] text-[#141413] focus:outline-none focus:border-[#141413]"
                    >
                      <option value="United States">United States</option>
                      <option value="India">India</option>
                      <option value="Canada">Canada</option>
                      <option value="United Kingdom">United Kingdom</option>
                      <option value="France">France</option>
                      <option value="Italy">Italy</option>
                      <option value="Australia">Australia</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Step 2: Delivery Tier */}
              <div className="pt-6 border-t border-[#E5E4E0]">
                <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#141413] mb-4">
                  02. Insured Delivery Method
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setDeliveryMethod('standard')}
                    className={`p-4 text-left border transition-colors cursor-pointer ${
                      deliveryMethod === 'standard'
                        ? 'bg-[#F3F2F0] border-[#141413]'
                        : 'bg-[#FAFAFA] border-[#D9D6CE] hover:border-[#141413]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-sm font-medium text-[#141413]">
                      <span className="inline-flex items-center gap-2">
                        <Package className="w-4 h-4 text-[#785E2B]" />
                        Standard Insured
                      </span>
                      <span className="tabular-nums">
                        {discountedSubtotal >= FREE_SHIPPING_THRESHOLD
                          ? 'Free'
                          : `$${STANDARD_SHIPPING_FEE}`}
                      </span>
                    </div>
                    <p className="text-xs text-[#5C5A55] mt-1">3–5 business days with signature</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeliveryMethod('express')}
                    className={`p-4 text-left border transition-colors cursor-pointer ${
                      deliveryMethod === 'express'
                        ? 'bg-[#F3F2F0] border-[#141413]'
                        : 'bg-[#FAFAFA] border-[#D9D6CE] hover:border-[#141413]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-sm font-medium text-[#141413]">
                      <span className="inline-flex items-center gap-2">
                        <Truck className="w-4 h-4 text-[#785E2B]" />
                        Express Air Courier
                      </span>
                      <span className="tabular-nums">${EXPRESS_SHIPPING_FEE}</span>
                    </div>
                    <p className="text-xs text-[#5C5A55] mt-1">1–2 business days priority dispatch</p>
                  </button>
                </div>
              </div>

              {/* Step 3: Payment */}
              <div className="pt-6 border-t border-[#E5E4E0]">
                <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#141413] mb-4">
                  03. Payment Method
                </h3>
                <div className="grid grid-cols-3 gap-2 mb-4">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`min-h-[42px] px-3 py-2 text-xs font-medium border inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                      paymentMethod === 'card'
                        ? 'bg-[#141413] text-[#FAFAFA] border-[#141413]'
                        : 'bg-[#FAFAFA] text-[#141413] border-[#D9D6CE]'
                    }`}
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    Card
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('upi')}
                    className={`min-h-[42px] px-3 py-2 text-xs font-medium border inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                      paymentMethod === 'upi'
                        ? 'bg-[#141413] text-[#FAFAFA] border-[#141413]'
                        : 'bg-[#FAFAFA] text-[#141413] border-[#D9D6CE]'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    UPI
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    className={`min-h-[42px] px-3 py-2 text-xs font-medium border inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                      paymentMethod === 'cod'
                        ? 'bg-[#141413] text-[#FAFAFA] border-[#141413]'
                        : 'bg-[#FAFAFA] text-[#141413] border-[#D9D6CE]'
                    }`}
                  >
                    Cash on Delivery
                  </button>
                </div>

                {paymentMethod === 'card' ? (
                  <div className="p-4 bg-[#FAFAFA] border border-[#E5E4E0] space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">
                        Name on Card
                      </label>
                      <input
                        type="text"
                        required
                        value={cardholder}
                        onChange={(e) => setCardholder(e.target.value)}
                        placeholder="Claire Beaumont"
                        className="w-full min-h-[42px] px-3.5 text-sm bg-[#FFFFFF] border border-[#D9D6CE] text-[#141413] focus:outline-none focus:border-[#141413]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">
                        Card Number
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        required
                        value={cardNumber}
                        onChange={(e) => setCardNumber(formatCardDisplay(e.target.value))}
                        placeholder="4242 4242 4242 4242"
                        className="w-full min-h-[42px] px-3.5 text-sm font-mono bg-[#FFFFFF] border border-[#D9D6CE] text-[#141413] focus:outline-none focus:border-[#141413]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">
                          Expiration (MM/YY)
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          required
                          value={expiry}
                          onChange={(e) => setExpiry(formatExpiryDisplay(e.target.value))}
                          placeholder="08/29"
                          className="w-full min-h-[42px] px-3.5 text-sm font-mono bg-[#FFFFFF] border border-[#D9D6CE] text-[#141413] focus:outline-none focus:border-[#141413]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">
                          Security Code (CVC)
                        </label>
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={4}
                          required
                          value={cvc}
                          onChange={(e) => setCvc(e.target.value.replace(/\D/g, '').slice(0, 4))}
                          placeholder="•••"
                          className="w-full min-h-[42px] px-3.5 text-sm font-mono bg-[#FFFFFF] border border-[#D9D6CE] text-[#141413] focus:outline-none focus:border-[#141413]"
                        />
                      </div>
                    </div>
                    <p className="flex items-center gap-2 text-xs text-[#5C5A55]">
                      <ShieldCheck className="w-4 h-4 text-[#2D6A4F] shrink-0" />
                      <span>
                        Card details are validated and masked to the final 4 digits for the order
                        ledger (live card settlement requires connecting Stripe or Razorpay).
                      </span>
                    </p>
                  </div>
                ) : paymentMethod === 'upi' ? (
                  <div className="p-4 bg-[#FAFAFA] border border-[#E5E4E0] space-y-4">
                    {merchantUpiId ? (
                      <>
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E5E4E0]">
                          <div>
                            <p className="text-xs uppercase tracking-wider text-[#5C5A55]">
                              Pay directly to Store Merchant UPI ID
                            </p>
                            <p className="mt-1 text-sm font-mono font-semibold text-[#141413]">
                              {merchantUpiId}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={handleCopyUpi}
                              className="min-h-[36px] px-3 text-xs font-medium border border-[#D9D6CE] bg-[#FFFFFF] text-[#141413] inline-flex items-center gap-1.5 hover:border-[#141413] cursor-pointer"
                            >
                              {copiedUpi ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-[#2D6A4F]" />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  Copy UPI ID
                                </>
                              )}
                            </button>
                            <a
                              href={upiPayUri}
                              className="min-h-[36px] px-3 text-xs font-medium bg-[#141413] text-[#FAFAFA] inline-flex items-center hover:bg-[#2C2B28]"
                            >
                              Open UPI App
                            </a>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">
                            UPI Transaction Reference / UTR Number
                          </label>
                          <input
                            type="text"
                            required
                            value={upiUtr}
                            onChange={(e) => setUpiUtr(e.target.value.toUpperCase())}
                            placeholder="e.g. 432198765432"
                            className="w-full min-h-[42px] px-3.5 text-sm font-mono bg-[#FFFFFF] border border-[#D9D6CE] text-[#141413] focus:outline-none focus:border-[#141413]"
                          />
                          <p className="mt-1.5 text-xs text-[#5C5A55]">
                            After paying ${total.toFixed(2)} to {merchantUpiId}, enter the 12-digit
                            UTR reference from your UPI app so the owner can verify the transfer.
                          </p>
                        </div>
                      </>
                    ) : (
                      <div className="text-xs text-[#5C5A55] space-y-2.5">
                        <p className="font-medium text-[#141413]">
                          Store Merchant UPI ID is not configured yet.
                        </p>
                        <p>
                          As the store owner, add your UPI ID in the Ownership section so customers
                          can pay directly to your VPA and submit their UTR reference.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenOwnerPortal();
                          }}
                          className="min-h-[36px] px-3.5 py-1.5 bg-[#141413] text-[#FAFAFA] text-xs font-medium hover:bg-[#2C2B28] cursor-pointer"
                        >
                          Open Ownership &amp; UPI Settings
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-4 bg-[#FAFAFA] border border-[#E5E4E0] text-xs text-[#5C5A55] space-y-1.5">
                    <p className="font-medium text-[#141413]">
                      Pay upon courier arrival (orders up to $1,500)
                    </p>
                    <p>
                      Total due at delivery:{' '}
                      <span className="font-semibold text-[#141413] tabular-nums">
                        ${total.toFixed(2)}
                      </span>
                      . Free insured shipping applies above ${FREE_SHIPPING_THRESHOLD}.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Itemized Order Summary */}
            <div className="lg:col-span-5 p-6 sm:p-8 bg-[#F3F2F0] flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#141413] mb-4">
                  Order Summary ({items.reduce((acc, i) => acc + i.quantity, 0)})
                </h3>

                <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
                  {items.map((item) => (
                    <div
                      key={`${item.product.id}-${item.variant}`}
                      className="flex items-center gap-3.5"
                    >
                      <div className="w-16 aspect-[4/3] bg-[#FFFFFF] border border-[#E5E4E0] shrink-0 overflow-hidden">
                        <ProductMedia product={item.product} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-[#141413] truncate">
                          {item.product.name}
                        </p>
                        <p className="text-xs text-[#5C5A55]">
                          {item.variant} · Qty {item.quantity}
                        </p>
                      </div>
                      <span className="text-sm font-medium text-[#141413] tabular-nums shrink-0">
                        ${(item.product.price * item.quantity).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-6 pt-5 border-t border-[#DFDCD4] space-y-2 text-sm">
                  <div className="flex justify-between text-[#5C5A55]">
                    <span>Subtotal</span>
                    <span className="tabular-nums">${subtotal.toFixed(2)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-[#2D6A4F]">
                      <span>Privilege ({activeRule?.code})</span>
                      <span className="tabular-nums">-${discount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#5C5A55]">
                    <span>Shipping</span>
                    <span className="tabular-nums">
                      {shippingFee === 0 ? 'Complimentary' : `$${shippingFee.toFixed(2)}`}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#5C5A55]">
                    <span>Estimated Tax (8.25%)</span>
                    <span className="tabular-nums">${tax.toFixed(2)}</span>
                  </div>
                  <div className="pt-3 border-t border-[#DFDCD4] flex justify-between text-base font-semibold text-[#141413]">
                    <span>Total Due</span>
                    <span className="tabular-nums">${total.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              <div className="mt-8 space-y-3">
                <button
                  type="submit"
                  disabled={submitting || (paymentMethod === 'upi' && !merchantUpiId)}
                  className="w-full min-h-[48px] px-6 py-3 bg-[#141413] text-[#FAFAFA] text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[#2C2B28] transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Lock className="w-4 h-4" />
                  {submitting
                    ? 'Verifying & Confirming...'
                    : `Complete Order · $${total.toFixed(2)}`}
                </button>
                <p className="text-[11px] text-center text-[#5C5A55]">
                  Server-verified pricing · 30-day complimentary returns
                </p>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
