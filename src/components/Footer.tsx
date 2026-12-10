import type { PublicStorefrontInfo } from '../data/catalog.ts';
import type { NavFilter } from './Header.tsx';

interface FooterProps {
  storeInfo: PublicStorefrontInfo | null;
  onSelectCategory: (cat: NavFilter) => void;
  onOpenOrders: () => void;
  onOpenOwnerPortal: () => void;
}

export function Footer({
  storeInfo,
  onSelectCategory,
  onOpenOrders,
  onOpenOwnerPortal,
}: FooterProps) {
  const jumpToCategory = (cat: NavFilter) => {
    onSelectCategory(cat);
    const el = document.getElementById('catalog');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <footer className="border-t border-[#E5E4E0] bg-[#FFFFFF]">
      <div className="max-w-[1200px] mx-auto px-6 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
        <div>
          <p className="font-serif text-xl font-semibold text-[#141413]">
            {storeInfo?.businessName || 'Sorel & Loom'}
          </p>
          <p className="mt-1 text-xs text-[#5C5A55]">
            {storeInfo?.ownerName ? `${storeInfo.ownerName} · ` : ''}
            {storeInfo?.ownerEmail ? `${storeInfo.ownerEmail} · ` : ''}
            Clothing, leather accessories &amp; fine jewelry
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#5C5A55]">
          <button
            type="button"
            onClick={() => jumpToCategory('clothing')}
            className="hover:text-[#141413] transition-colors cursor-pointer"
          >
            Clothing
          </button>
          <button
            type="button"
            onClick={() => jumpToCategory('accessories')}
            className="hover:text-[#141413] transition-colors cursor-pointer"
          >
            Accessories
          </button>
          <button
            type="button"
            onClick={() => jumpToCategory('jewelry')}
            className="hover:text-[#141413] transition-colors cursor-pointer"
          >
            Jewelry
          </button>
          <button
            type="button"
            onClick={onOpenOrders}
            className="hover:text-[#141413] transition-colors cursor-pointer"
          >
            Order Tracking
          </button>
          <button
            type="button"
            onClick={onOpenOwnerPortal}
            className="hover:text-[#141413] transition-colors cursor-pointer"
          >
            Owner Portal
          </button>
        </div>

        <p className="text-xs text-[#757168]">
          © {new Date().getFullYear()} {storeInfo?.businessName || 'Sorel & Loom Atelier'}. All
          rights reserved.
        </p>
      </div>
    </footer>
  );
}
