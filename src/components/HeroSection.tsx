import { useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { HERO_IMAGE_URL } from '../data/catalog.ts';
import type { NavFilter } from './Header.tsx';

interface HeroSectionProps {
  onExploreCatalog: (category?: NavFilter) => void;
}

export function HeroSection({ onExploreCatalog }: HeroSectionProps) {
  const [bannerVisible, setBannerVisible] = useState(true);
  const [heroImgError, setHeroImgError] = useState(false);

  return (
    <>
      {bannerVisible && (
        <div className="bg-[#141413] text-[#F3F2F0] border-b border-[#2C2B28]">
          <div className="max-w-[1200px] mx-auto px-6 h-9 flex items-center justify-between gap-4 text-xs">
            <p className="truncate tracking-wide">
              Complimentary insured shipping over $250 · Enter{' '}
              <span className="font-mono text-[#E2C98A]">ATELIER10</span> at checkout for 10% off
            </p>
            <button
              type="button"
              onClick={() => setBannerVisible(false)}
              aria-label="Dismiss shipping announcement"
              className="p-1 text-[#C4C1B8] hover:text-white transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <section id="top" className="border-b border-[#E5E4E0] bg-[#FAFAFA]">
        <div className="max-w-[1200px] mx-auto px-6 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Editorial Copy Column */}
            <div className="lg:col-span-5 flex flex-col justify-between py-2">
              <div>
                <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#785E2B] mb-5">
                  Autumn / Winter Atelier · Clothing, Leather &amp; Fine Jewelry
                </p>
                <h1 className="font-serif text-[clamp(2.25rem,4vw,3.5rem)] font-medium leading-[1.06] tracking-tight text-[#141413] text-balance">
                  Tailored silhouettes, bridle leather &amp; sculpted gold
                </h1>
                <p className="mt-5 text-[15px] leading-[1.65] text-[#5C5A55] max-w-[44ch]">
                  Small-batch garments in Biella wool and Como silk, paired with vegetable-tanned Tuscan leather goods and 18k recycled gold vermeil.
                </p>
              </div>

              <div className="mt-8 pt-6 border-t border-[#E5E4E0] flex flex-wrap items-center gap-6">
                <button
                  type="button"
                  onClick={() => onExploreCatalog('all')}
                  className="min-h-[44px] inline-flex items-center gap-2.5 px-6 py-3 bg-[#141413] text-[#FAFAFA] text-sm font-medium hover:bg-[#2C2B28] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141413]"
                >
                  Explore the Collection
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onExploreCatalog('jewelry')}
                  className="min-h-[44px] inline-flex items-center text-sm font-medium text-[#141413] border-b border-[#141413]/40 hover:border-[#141413] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Browse Fine Jewelry
                </button>
              </div>
            </div>

            {/* Hero Still-Life Photograph */}
            <div className="lg:col-span-7">
              <div className="relative w-full aspect-[16/10] lg:h-full bg-[#EFECE6] overflow-hidden border border-[#E5E4E0]">
                {!heroImgError ? (
                  <img
                    src={HERO_IMAGE_URL}
                    alt="Sorel and Loom collection featuring folded charcoal wool coat, raw silk scarf, structured black leather handbag, and 18k gold jewelry on limestone"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#F3F2F0] to-[#E5E1D8] flex flex-col items-center justify-center p-8 text-center">
                    <p className="font-serif text-3xl text-[#141413]">Sorel &amp; Loom Atelier</p>
                    <p className="text-sm text-[#5C5A55] mt-2">
                      Clothing · Leather Accessories · 18k Vermeil Jewelry
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
