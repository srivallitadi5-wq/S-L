import { useState } from 'react';
import { Gem, Shirt, ShoppingBag } from 'lucide-react';
import type { Product } from '../data/catalog.ts';
import { AtelierPlateVisual } from './AtelierPlateVisual.tsx';

interface ProductMediaProps {
  product: Product;
  className?: string;
}

export function ProductMedia({ product, className = '' }: ProductMediaProps) {
  const [imgError, setImgError] = useState(false);

  if (product.atelierPlate && (!product.imageUrl || imgError)) {
    return <AtelierPlateVisual plateId={product.atelierPlate} className={className} />;
  }

  if (product.imageUrl && !imgError) {
    return (
      <img
        src={product.imageUrl}
        alt={`${product.name} — ${product.material}`}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  const FallbackIcon =
    product.category === 'jewelry'
      ? Gem
      : product.category === 'accessories'
        ? ShoppingBag
        : Shirt;

  return (
    <div
      className={`w-full h-full bg-gradient-to-br from-[#F3F2F0] to-[#E6E3DC] flex flex-col items-center justify-center p-6 text-center ${className}`}
    >
      <FallbackIcon className="w-7 h-7 text-[#6E695E] mb-3" strokeWidth={1.3} />
      <p className="font-serif text-lg text-[#141413] leading-snug">{product.name}</p>
      <p className="text-xs text-[#6E695E] mt-1">{product.material}</p>
    </div>
  );
}
