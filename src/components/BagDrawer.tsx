import { useEffect, useState } from 'react';
import { ArrowRight, Lock, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import {
  FREE_SHIPPING_THRESHOLD,
  PROMO_RULES,
  STANDARD_SHIPPING_FEE,
  type Product,
} from '../data/catalog.ts';
import { ProductMedia } from './ProductMedia.tsx';

export interface BagItem {
  product: Product;
  variant: string;
  quantity: number;
}

interface BagDrawerProps {
  isOpen: boolean;
  items: BagItem[];
  promoCode: string;
  onApplyPromo: (code: string) => void;
  onUpdateQty: (productId: string, variant: string, delta: number) => void;
  onRemoveItem: (productId: string, variant: string) => void;
  onClose: () => void;
  onProceedToCheckout: () => void;
}

export function BagDrawer({
  isOpen,
  items,
  promoCode,
  onApplyPromo,
  onUpdateQty,
  onRemoveItem,
  onClose,
  onProceedToCheckout,
}: BagDrawerProps) {
  const [promoInput, setPromoInput] = useState(promoCode);
  const [promoFeedback, setPromoFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setPromoInput(promoCode);
  }, [promoCode]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const activeRule = PROMO_RULES.find(
    (r) => r.code === promoCode.toUpperCase() && subtotal >= r.minSubtotal,
  );
  const discount = activeRule ? Math.round(subtotal * activeRule.discountRate * 100) / 100 : 0;
  const discountedSubtotal = Math.max(0, subtotal - discount);
  const qualifiesFreeShipping = discountedSubtotal >= FREE_SHIPPING_THRESHOLD;
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - discountedSubtotal);
  const estimatedShipping = items.length === 0 ? 0 : qualifiesFreeShipping ? 0 : STANDARD_SHIPPING_FEE;
  const estimatedTotal = discountedSubtotal + estimatedShipping;

  const handlePromoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      onApplyPromo('');
      setPromoFeedback(null);
      return;
    }
    const rule = PROMO_RULES.find((r) => r.code === code);
    if (!rule) {
      setPromoFeedback({ type: 'err', text: 'Code not recognized. Try ATELIER10 or LOOM15.' });
      return;
    }
    if (subtotal < rule.minSubtotal) {
      setPromoFeedback({
        type: 'err',
        text: `${rule.code} applies to orders of $${rule.minSubtotal} or more.`,
      });
      return;
    }
    onApplyPromo(rule.code);
    setPromoFeedback({ type: 'ok', text: `${rule.label} applied.` });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
      className="fixed inset-0 z-50 flex justify-end bg-[#141413]/45 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="w-full max-w-[440px] h-full bg-[#FAFAFA] border-l border-[#E5E4E0] flex flex-col shadow-2xl">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-[#E5E4E0] bg-[#FFFFFF] flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl font-medium text-[#141413]">Shopping Bag</h2>
            <p className="text-xs text-[#5C5A55] tabular-nums">
              {items.reduce((acc, i) => acc + i.quantity, 0)} piece
              {items.reduce((acc, i) => acc + i.quantity, 0) === 1 ? '' : 's'} selected
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping bag"
            className="w-10 h-10 flex items-center justify-center text-[#5C5A55] hover:text-[#141413] hover:bg-[#F3F2F0] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Progress Strip */}
        {items.length > 0 && (
          <div className="px-6 py-3 bg-[#F3F2F0] border-b border-[#E5E4E0]">
            <p className="text-xs text-[#141413] tabular-nums">
              {qualifiesFreeShipping
                ? 'Your order qualifies for complimentary insured shipping.'
                : `Add $${remainingForFreeShipping.toLocaleString()} more for complimentary insured shipping.`}
            </p>
            <div className="mt-2 h-1 w-full bg-[#E0DDD6] overflow-hidden">
              <div
                className="h-full bg-[#141413] transition-all duration-200"
                style={{
                  width: `${Math.min(100, (discountedSubtotal / FREE_SHIPPING_THRESHOLD) * 100)}%`,
                }}
              />
            </div>
          </div>
        )}

        {/* Bag Items List */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-8 h-8 text-[#8C887E] mb-3" strokeWidth={1.3} />
              <p className="font-serif text-xl text-[#141413]">Your bag is currently empty</p>
              <p className="text-sm text-[#5C5A55] mt-1 max-w-[28ch]">
                Explore tailored outerwear, Tuscan leather goods, and recycled 18k gold vermeil.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 min-h-[44px] px-5 py-2.5 bg-[#141413] text-[#FAFAFA] text-xs font-medium hover:bg-[#2C2B28] transition-colors cursor-pointer"
              >
                Continue Browsing
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={`${item.product.id}-${item.variant}`}
                className="pb-5 border-b border-[#E5E4E0] flex gap-4"
              >
                <div className="w-24 aspect-[4/3] bg-[#F3F2F0] border border-[#E5E4E0] shrink-0 overflow-hidden">
                  <ProductMedia product={item.product} />
                </div>

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] uppercase tracking-wider text-[#5C5A55]">
                        {item.product.category}
                      </p>
                      <h3 className="text-sm font-semibold text-[#141413] truncate">
                        {item.product.name}
                      </h3>
                      <p className="text-xs text-[#5C5A55] mt-0.5">
                        {item.product.variantLabel}: {item.variant}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.product.id, item.variant)}
                      aria-label={`Remove ${item.product.name}`}
                      className="p-1.5 text-[#757168] hover:text-[#991B1B] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="inline-flex items-center border border-[#D9D6CE] bg-[#FFFFFF]">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.product.id, item.variant, -1)}
                        aria-label={`Decrease quantity of ${item.product.name}`}
                        className="w-8 h-8 flex items-center justify-center text-[#141413] hover:bg-[#F3F2F0] cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-8 text-center text-xs font-medium tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.product.id, item.variant, 1)}
                        aria-label={`Increase quantity of ${item.product.name}`}
                        className="w-8 h-8 flex items-center justify-center text-[#141413] hover:bg-[#F3F2F0] cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="text-sm font-medium text-[#141413] tabular-nums">
                      ${(item.product.price * item.quantity).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Totals & Checkout CTA */}
        {items.length > 0 && (
          <div className="p-6 border-t border-[#E5E4E0] bg-[#FFFFFF] space-y-4">
            <form onSubmit={handlePromoSubmit} className="flex gap-2">
              <input
                type="text"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                placeholder="Promo code (e.g. ATELIER10)"
                aria-label="Promotional code"
                className="flex-1 min-h-[40px] px-3 text-xs bg-[#FAFAFA] border border-[#D9D6CE] text-[#141413] placeholder:text-[#757168] focus:outline-none focus:border-[#141413]"
              />
              <button
                type="submit"
                className="min-h-[40px] px-4 text-xs font-medium border border-[#141413] text-[#141413] hover:bg-[#141413] hover:text-[#FAFAFA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Apply
              </button>
            </form>
            {promoFeedback && (
              <p
                className={`text-xs ${
                  promoFeedback.type === 'ok' ? 'text-[#2D6A4F]' : 'text-[#991B1B]'
                }`}
              >
                {promoFeedback.text}
              </p>
            )}

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#5C5A55]">
                <span>Subtotal</span>
                <span className="tabular-nums">${subtotal.toLocaleString()}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-[#2D6A4F]">
                  <span>Privilege ({activeRule?.code})</span>
                  <span className="tabular-nums">-${discount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#5C5A55]">
                <span>Estimated Standard Shipping</span>
                <span className="tabular-nums">
                  {estimatedShipping === 0 ? 'Complimentary' : `$${estimatedShipping}`}
                </span>
              </div>
              <div className="pt-2.5 border-t border-[#ECEAE5] flex justify-between text-base font-semibold text-[#141413]">
                <span>Estimated Total</span>
                <span className="tabular-nums">${estimatedTotal.toFixed(2)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onProceedToCheckout}
              className="w-full min-h-[48px] px-6 py-3 bg-[#141413] text-[#FAFAFA] text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[#2C2B28] transition-colors cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              Proceed to Secure Checkout
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
