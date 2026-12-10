import { useEffect, useState } from 'react';
import { Check, Heart, Minus, Plus, ShieldCheck, X } from 'lucide-react';
import type { Product } from '../data/catalog.ts';
import { ProductMedia } from './ProductMedia.tsx';

interface ProductDetailModalProps {
  product: Product | null;
  isSaved: boolean;
  onToggleSave: (productId: string) => void;
  onClose: () => void;
  onAddToBag: (product: Product, variant: string, quantity: number) => void;
}

export function ProductDetailModal({
  product,
  isSaved,
  onToggleSave,
  onClose,
  onAddToBag,
}: ProductDetailModalProps) {
  const [selectedVariant, setSelectedVariant] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [justAdded, setJustAdded] = useState<boolean>(false);

  useEffect(() => {
    if (product) {
      setSelectedVariant(product.variants[0] ?? '');
      setQuantity(1);
      setJustAdded(false);
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const handleAdd = () => {
    onAddToBag(product, selectedVariant || product.variants[0], quantity);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1400);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/55 backdrop-blur-[2px] p-0 sm:p-6 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-[960px] bg-[#FAFAFA] border border-[#E5E4E0] shadow-2xl overflow-hidden max-h-[100dvh] sm:max-h-[90dvh] flex flex-col">
        {/* Top Modal Bar */}
        <div className="px-6 py-4 border-b border-[#E5E4E0] bg-[#FFFFFF] flex items-center justify-between gap-4 shrink-0">
          <p className="text-xs font-mono text-[#5C5A55] tracking-wider uppercase">
            {product.sku} · {product.category}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product details"
            className="w-10 h-10 flex items-center justify-center text-[#5C5A55] hover:text-[#141413] hover:bg-[#F3F2F0] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contiguous Purchase Module Grid */}
        <div className="overflow-y-auto grid grid-cols-1 md:grid-cols-12">
          {/* Left: Product Image */}
          <div className="md:col-span-6 bg-[#F3F2F0] p-6 flex flex-col justify-between border-b md:border-b-0 md:border-r border-[#E5E4E0]">
            <div className="aspect-[4/3] w-full overflow-hidden border border-[#E5E4E0] bg-[#EFECE6]">
              <ProductMedia product={product} />
            </div>

            <div className="mt-6 pt-5 border-t border-[#E5E4E0] space-y-2 text-xs text-[#5C5A55]">
              <p>
                <span className="font-medium text-[#141413]">Provenance:</span> {product.origin}
              </p>
              <p>
                <span className="font-medium text-[#141413]">Composition:</span> {product.material}
              </p>
              <p>
                <span className="font-medium text-[#141413]">Care:</span> {product.care}
              </p>
            </div>
          </div>

          {/* Right: Contiguous Purchase Controls */}
          <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between bg-[#FFFFFF]">
            <div>
              <p className="text-xs uppercase tracking-[0.1em] text-[#785E2B] font-medium">
                {product.availability} · Verified Atelier Stock
              </p>
              <h2
                id="pdp-title"
                className="mt-2 font-serif text-3xl font-medium text-[#141413] leading-tight"
              >
                {product.name}
              </h2>
              <p className="mt-3 text-xl font-medium text-[#141413] tabular-nums">
                ${product.price.toLocaleString()}
              </p>

              <p className="mt-4 text-sm leading-[1.65] text-[#5C5A55]">{product.description}</p>

              {/* Variant Selector */}
              <div className="mt-6">
                <div className="flex items-center justify-between text-xs mb-2.5">
                  <span className="font-medium text-[#141413] uppercase tracking-wider">
                    Select {product.variantLabel}
                  </span>
                  <span className="text-[#5C5A55]">{selectedVariant}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((variant) => {
                    const active = selectedVariant === variant;
                    return (
                      <button
                        key={variant}
                        type="button"
                        onClick={() => setSelectedVariant(variant)}
                        className={`min-h-[44px] px-4 py-2 text-xs font-medium border transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[#141413] text-[#FAFAFA] border-[#141413]'
                            : 'bg-[#FAFAFA] text-[#141413] border-[#D9D6CE] hover:border-[#141413]'
                        }`}
                      >
                        {variant}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quantity Selector */}
              <div className="mt-6">
                <span className="block text-xs font-medium text-[#141413] uppercase tracking-wider mb-2.5">
                  Quantity
                </span>
                <div className="inline-flex items-center border border-[#D9D6CE] bg-[#FAFAFA]">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="w-11 h-11 flex items-center justify-center text-[#141413] hover:bg-[#F3F2F0] transition-colors cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-10 text-center text-sm font-medium tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                    aria-label="Increase quantity"
                    className="w-11 h-11 flex items-center justify-center text-[#141413] hover:bg-[#F3F2F0] transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Craft Details */}
              <ul className="mt-6 pt-5 border-t border-[#ECEAE5] space-y-1.5 text-xs text-[#5C5A55]">
                {product.details.map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <span aria-hidden="true" className="text-[#785E2B] mt-0.5">
                      —
                    </span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Action Buttons */}
            <div className="mt-8 pt-5 border-t border-[#E5E4E0] space-y-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleAdd}
                  className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#141413] text-[#FAFAFA] text-sm font-medium hover:bg-[#2C2B28] transition-colors duration-150 cursor-pointer"
                >
                  {justAdded ? (
                    <>
                      <Check className="w-4 h-4" />
                      Added to Bag
                    </>
                  ) : (
                    <>Add to Bag · ${(product.price * quantity).toLocaleString()}</>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onToggleSave(product.id)}
                  aria-label={isSaved ? 'Remove from saved items' : 'Save to wishlist'}
                  aria-pressed={isSaved}
                  className={`min-h-[46px] px-4 border flex items-center justify-center gap-2 text-xs font-medium transition-colors cursor-pointer ${
                    isSaved
                      ? 'bg-[#F3F2F0] border-[#141413] text-[#141413]'
                      : 'bg-[#FFFFFF] border-[#D9D6CE] text-[#5C5A55] hover:border-[#141413] hover:text-[#141413]'
                  }`}
                >
                  <Heart className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
                  <span className="hidden sm:inline">{isSaved ? 'Saved' : 'Save'}</span>
                </button>
              </div>
              <p className="flex items-center gap-2 text-xs text-[#5C5A55]">
                <ShieldCheck className="w-4 h-4 text-[#785E2B] shrink-0" />
                <span>30-day complimentary returns &amp; insured courier dispatch.</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
