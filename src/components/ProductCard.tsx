import { Heart, Plus } from 'lucide-react';
import type { Product } from '../data/catalog.ts';
import { ProductMedia } from './ProductMedia.tsx';

interface ProductCardProps {
  product: Product;
  isSaved: boolean;
  onToggleSave: (productId: string) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

export function ProductCard({
  product,
  isSaved,
  onToggleSave,
  onSelectProduct,
  onQuickAdd,
}: ProductCardProps) {
  return (
    <article className="group flex flex-col bg-[#FFFFFF] border border-[#E5E4E0] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_-14px_rgba(20,20,19,0.12)]">
      {/* Studio Media Container */}
      <div className="relative aspect-[4/3] bg-[#F3F2F0] overflow-hidden">
        <button
          type="button"
          onClick={() => onSelectProduct(product)}
          aria-label={`Inspect ${product.name}`}
          className="block w-full h-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#141413]"
        >
          <ProductMedia
            product={product}
            className="transition-transform duration-300 group-hover:scale-[1.02]"
          />
        </button>

        {/* Wishlist Toggle */}
        <button
          type="button"
          onClick={() => onToggleSave(product.id)}
          aria-label={isSaved ? `Remove ${product.name} from saved items` : `Save ${product.name} to wishlist`}
          aria-pressed={isSaved}
          className={`absolute top-3 right-3 w-10 h-10 flex items-center justify-center border transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141413] ${
            isSaved
              ? 'bg-[#141413] text-[#FAFAFA] border-[#141413]'
              : 'bg-[#FFFFFF]/90 text-[#141413] border-[#E5E4E0] hover:bg-[#FFFFFF]'
          }`}
        >
          <Heart className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} strokeWidth={1.6} />
        </button>
      </div>

      {/* Identical Card Field Order */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          <p className="text-[12px] uppercase tracking-[0.1em] text-[#5C5A55] truncate">
            <span>{product.category}</span>
            <span aria-hidden="true"> · </span>
            <span>{product.origin}</span>
            {product.availability === 'Limited Run' && (
              <>
                <span aria-hidden="true"> · </span>
                <span className="text-[#785E2B] font-medium">Limited Run</span>
              </>
            )}
          </p>

          <button
            type="button"
            onClick={() => onSelectProduct(product)}
            className="mt-1.5 text-left block w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141413]"
          >
            <h3 className="text-[16px] font-semibold text-[#141413] leading-snug group-hover:underline decoration-[#C9C6BE] underline-offset-4">
              {product.name}
            </h3>
          </button>
          <p className="mt-1 text-[13px] text-[#5C5A55] truncate">{product.material}</p>
        </div>

        <div className="pt-3.5 border-t border-[#ECEAE5] flex items-center justify-between gap-3">
          <span className="text-[15px] font-medium text-[#141413] tabular-nums">
            ${product.price.toLocaleString()}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectProduct(product)}
              className="min-h-[40px] px-3 py-2 text-xs font-medium text-[#5C5A55] hover:text-[#141413] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Details
            </button>
            <button
              type="button"
              onClick={() => onQuickAdd(product)}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#F3F2F0] text-[#141413] border border-[#E5E4E0] hover:bg-[#141413] hover:text-[#FAFAFA] hover:border-[#141413] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add to Bag
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
