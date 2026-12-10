import type { ProductCategory } from '../data/catalog.ts';

export type NavFilter = 'all' | ProductCategory;

interface HeaderProps {
  bagCount: number;
  activeCategory: NavFilter;
  onSelectCategory: (cat: NavFilter) => void;
  onOpenBag: () => void;
}

export function Header({
  bagCount,
  activeCategory,
  onSelectCategory,
  onOpenBag,
}: HeaderProps) {
  const handleCategoryClick = (cat: NavFilter) => {
    onSelectCategory(cat);
    const el = document.getElementById('catalog');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-30 bg-[#FAFAFA]/95 backdrop-blur-sm border-b border-[#E5E4E0]">
      <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          className="font-serif text-2xl font-semibold tracking-tight text-[#141413] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#141413]"
        >
          Sorel &amp; Loom
        </a>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav
          aria-label="Primary catalog navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5C5A55]"
        >
          <button
            type="button"
            onClick={() => handleCategoryClick('all')}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors duration-150 border-b cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#141413] ${
              activeCategory === 'all'
                ? 'text-[#141413] border-[#141413]'
                : 'border-transparent hover:text-[#141413] hover:border-[#C9C6BE]'
            }`}
          >
            All Pieces
          </button>
          <button
            type="button"
            onClick={() => handleCategoryClick('clothing')}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors duration-150 border-b cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#141413] ${
              activeCategory === 'clothing'
                ? 'text-[#141413] border-[#141413]'
                : 'border-transparent hover:text-[#141413] hover:border-[#C9C6BE]'
            }`}
          >
            Clothing
          </button>
          <button
            type="button"
            onClick={() => handleCategoryClick('accessories')}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors duration-150 border-b cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#141413] ${
              activeCategory === 'accessories'
                ? 'text-[#141413] border-[#141413]'
                : 'border-transparent hover:text-[#141413] hover:border-[#C9C6BE]'
            }`}
          >
            Accessories
          </button>
          <button
            type="button"
            onClick={() => handleCategoryClick('jewelry')}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors duration-150 border-b cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#141413] ${
              activeCategory === 'jewelry'
                ? 'text-[#141413] border-[#141413]'
                : 'border-transparent hover:text-[#141413] hover:border-[#C9C6BE]'
            }`}
          >
            Jewelry
          </button>
          <a
            href="#atelier"
            className="py-1 whitespace-nowrap shrink-0 transition-colors duration-150 border-b border-transparent hover:text-[#141413] hover:border-[#C9C6BE] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#141413]"
          >
            Atelier
          </a>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenBag}
            className="min-h-[40px] px-4 py-2 text-xs font-medium bg-[#141413] text-[#FAFAFA] hover:bg-[#2C2B28] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141413]"
          >
            Bag ({bagCount})
          </button>
        </div>
      </div>
    </header>
  );
}
