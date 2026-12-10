import { useEffect, useMemo, useState } from 'react';
import { Package, Search, UserCheck, X } from 'lucide-react';
import { AtelierSection } from './components/AtelierSection.tsx';
import { BagDrawer, type BagItem } from './components/BagDrawer.tsx';
import { CheckoutModal } from './components/CheckoutModal.tsx';
import { Footer } from './components/Footer.tsx';
import { Header, type NavFilter } from './components/Header.tsx';
import { HeroSection } from './components/HeroSection.tsx';
import { OrdersDrawer } from './components/OrdersDrawer.tsx';
import { OwnerPortalModal } from './components/OwnerPortalModal.tsx';
import { ProductCard } from './components/ProductCard.tsx';
import { ProductDetailModal } from './components/ProductDetailModal.tsx';
import {
  CATALOG_PRODUCTS,
  type OrderRecord,
  type Product,
  type PublicStorefrontInfo,
} from './data/catalog.ts';

type CatalogTab = NavFilter | 'saved';
type SortOption = 'featured' | 'price-asc' | 'price-desc';

const STORAGE_KEYS = {
  BAG: 'sorel_loom_bag_v1',
  SAVED: 'sorel_loom_saved_v1',
  ORDERS: 'sorel_loom_orders_v1',
  PROMO: 'sorel_loom_promo_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [products, setProducts] = useState<Product[]>(CATALOG_PRODUCTS);
  const [storeInfo, setStoreInfo] = useState<PublicStorefrontInfo | null>(null);
  const [ownerAuthToken, setOwnerAuthToken] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<CatalogTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  const [bag, setBag] = useState<BagItem[]>(() => readStorage<BagItem[]>(STORAGE_KEYS.BAG, []));
  const [savedIds, setSavedIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.SAVED, []),
  );
  const [orders, setOrders] = useState<OrderRecord[]>(() =>
    readStorage<OrderRecord[]>(STORAGE_KEYS.ORDERS, []),
  );
  const [promoCode, setPromoCode] = useState<string>(() =>
    readStorage<string>(STORAGE_KEYS.PROMO, ''),
  );

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [ownerPortalOpen, setOwnerPortalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/catalog')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { products?: Product[] } | null) => {
        if (data?.products && Array.isArray(data.products) && data.products.length > 0) {
          setProducts(data.products);
        }
      })
      .catch(() => {
        // Keep bundled canonical catalog if offline
      });

    fetch('/api/store-info')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { storeInfo?: PublicStorefrontInfo } | null) => {
        if (data?.storeInfo) {
          setStoreInfo(data.storeInfo);
        }
      })
      .catch(() => {
        // Keep default storefront info if offline
      });
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.BAG, JSON.stringify(bag));
    } catch {
      // Ignore storage quota errors
    }
  }, [bag]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.SAVED, JSON.stringify(savedIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
    } catch {
      // Ignore storage quota errors
    }
  }, [orders]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.PROMO, JSON.stringify(promoCode));
    } catch {
      // Ignore storage quota errors
    }
  }, [promoCode]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const bagCount = useMemo(
    () => bag.reduce((sum, item) => sum + item.quantity, 0),
    [bag],
  );

  const categoryCounts = useMemo(
    () => ({
      all: products.length,
      clothing: products.filter((p) => p.category === 'clothing').length,
      accessories: products.filter((p) => p.category === 'accessories').length,
      jewelry: products.filter((p) => p.category === 'jewelry').length,
      saved: savedIds.length,
    }),
    [products, savedIds.length],
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((product) => {
      if (activeTab === 'saved') {
        if (!savedIds.includes(product.id)) return false;
      } else if (activeTab !== 'all' && product.category !== activeTab) {
        return false;
      }

      if (!q) return true;
      return (
        product.name.toLowerCase().includes(q) ||
        product.material.toLowerCase().includes(q) ||
        product.origin.toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q) ||
        product.sku.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      return a.featuredRank - b.featuredRank;
    });
  }, [products, activeTab, savedIds, searchQuery, sortBy]);

  const handleAddToBag = (product: Product, variant: string, quantity: number) => {
    setBag((prev) => {
      const idx = prev.findIndex(
        (item) => item.product.id === product.id && item.variant === variant,
      );
      if (idx >= 0) {
        return prev.map((item, i) =>
          i === idx
            ? { ...item, quantity: Math.min(10, item.quantity + quantity) }
            : item,
        );
      }
      return [...prev, { product, variant, quantity }];
    });
    setToastMessage(`Added ${product.name} (${variant}) to your bag`);
  };

  const handleQuickAdd = (product: Product) => {
    const defaultVariant = product.variants[0] ?? 'Standard';
    handleAddToBag(product, defaultVariant, 1);
  };

  const handleUpdateQty = (productId: string, variant: string, delta: number) => {
    setBag((prev) =>
      prev
        .map((item) =>
          item.product.id === productId && item.variant === variant
            ? { ...item, quantity: Math.min(10, item.quantity + delta) }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const handleRemoveItem = (productId: string, variant: string) => {
    setBag((prev) =>
      prev.filter((item) => !(item.product.id === productId && item.variant === variant)),
    );
  };

  const handleToggleSave = (productId: string) => {
    setSavedIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId],
    );
  };

  const handleOrderConfirmed = (order: OrderRecord) => {
    setOrders((prev) => [order, ...prev]);
    setBag([]);
    setPromoCode('');
  };

  const handleExploreCatalog = (category: NavFilter = 'all') => {
    setActiveTab(category);
    const el = document.getElementById('catalog');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const tabs: { id: CatalogTab; label: string; count: number }[] = [
    { id: 'all', label: 'All Pieces', count: categoryCounts.all },
    { id: 'clothing', label: 'Clothing', count: categoryCounts.clothing },
    { id: 'accessories', label: 'Accessories', count: categoryCounts.accessories },
    { id: 'jewelry', label: 'Jewelry', count: categoryCounts.jewelry },
    { id: 'saved', label: 'Saved', count: categoryCounts.saved },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-[#141413]">
      <Header
        bagCount={bagCount}
        activeCategory={activeTab === 'saved' ? 'all' : activeTab}
        onSelectCategory={(cat) => setActiveTab(cat)}
        onOpenBag={() => setBagOpen(true)}
      />

      <main className="flex-1">
        <HeroSection onExploreCatalog={handleExploreCatalog} />

        {/* Curated Catalog Section */}
        <section id="catalog" className="max-w-[1200px] mx-auto px-6 py-14 lg:py-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E5E4E0]">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#785E2B] mb-2">
                Curated Catalog
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#141413]">
                Clothing, Accessories &amp; Fine Jewelry
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
              <button
                type="button"
                onClick={() => setOrdersOpen(true)}
                className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#D9D6CE] bg-[#FFFFFF] text-[#141413] hover:border-[#141413] transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
              >
                <Package className="w-3.5 h-3.5 text-[#785E2B]" />
                Order History ({orders.length})
              </button>
              <button
                type="button"
                onClick={() => setOwnerPortalOpen(true)}
                className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#141413] bg-[#F3F2F0] text-[#141413] hover:bg-[#141413] hover:text-[#FAFAFA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserCheck className="w-3.5 h-3.5" />
                Owner Portal
              </button>
            </div>
          </div>

          {/* Catalog Filter & Search Toolbar */}
          <div className="mt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Category Tabs */}
            <div
              role="tablist"
              aria-label="Catalog categories"
              className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F3F2F0] border border-[#E5E4E0]"
            >
              {tabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`min-h-[38px] px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                      active
                        ? 'bg-[#FFFFFF] text-[#141413] shadow-xs'
                        : 'text-[#5C5A55] hover:text-[#141413]'
                    }`}
                  >
                    {tab.label} ({tab.count})
                  </button>
                );
              })}
            </div>

            {/* Search & Sort Controls */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative min-w-[240px]">
                <Search className="w-4 h-4 text-[#757168] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search wool, 18k gold, calfskin..."
                  aria-label="Search catalog"
                  className="w-full min-h-[42px] pl-9 pr-8 text-xs bg-[#FFFFFF] border border-[#D9D6CE] text-[#141413] placeholder:text-[#757168] focus:outline-none focus:border-[#141413]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#757168] hover:text-[#141413] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort products"
                className="min-h-[42px] px-3.5 text-xs font-medium bg-[#FFFFFF] border border-[#D9D6CE] text-[#141413] focus:outline-none focus:border-[#141413] cursor-pointer"
              >
                <option value="featured">Sort: Curated Order</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {/* 3-Column Product Grid */}
          {filteredProducts.length === 0 ? (
            <div className="mt-10 p-12 border border-[#E5E4E0] bg-[#FFFFFF] text-center">
              <p className="font-serif text-2xl text-[#141413]">
                {activeTab === 'saved'
                  ? 'No saved pieces yet'
                  : 'No pieces matched your current filter'}
              </p>
              <p className="mt-2 text-sm text-[#5C5A55]">
                {activeTab === 'saved'
                  ? 'Select the heart icon on any piece to curate your personal shortlist.'
                  : 'Clear your search query or switch back to all catalog categories.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('all');
                  setSearchQuery('');
                }}
                className="mt-6 min-h-[42px] px-5 py-2 bg-[#141413] text-[#FAFAFA] text-xs font-medium hover:bg-[#2C2B28] transition-colors cursor-pointer"
              >
                View All Pieces
              </button>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isSaved={savedIds.includes(product.id)}
                  onToggleSave={handleToggleSave}
                  onSelectProduct={setSelectedProduct}
                  onQuickAdd={handleQuickAdd}
                />
              ))}
            </div>
          )}
        </section>

        <AtelierSection
          storeInfo={storeInfo}
          onOpenOwnerPortal={() => setOwnerPortalOpen(true)}
        />
      </main>

      <Footer
        storeInfo={storeInfo}
        onSelectCategory={(cat) => setActiveTab(cat)}
        onOpenOrders={() => setOrdersOpen(true)}
        onOpenOwnerPortal={() => setOwnerPortalOpen(true)}
      />

      {/* Quick-Add Feedback Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-40 max-w-sm bg-[#141413] text-[#FAFAFA] px-4 py-3 border border-[#2C2B28] shadow-xl flex items-center justify-between gap-4 text-xs"
        >
          <span className="truncate">{toastMessage}</span>
          <button
            type="button"
            onClick={() => {
              setToastMessage(null);
              setBagOpen(true);
            }}
            className="font-semibold text-[#E2C98A] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            View Bag
          </button>
        </div>
      )}

      <ProductDetailModal
        product={selectedProduct}
        isSaved={selectedProduct ? savedIds.includes(selectedProduct.id) : false}
        onToggleSave={handleToggleSave}
        onClose={() => setSelectedProduct(null)}
        onAddToBag={handleAddToBag}
      />

      <BagDrawer
        isOpen={bagOpen}
        items={bag}
        promoCode={promoCode}
        onApplyPromo={setPromoCode}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClose={() => setBagOpen(false)}
        onProceedToCheckout={() => {
          setBagOpen(false);
          setCheckoutOpen(true);
        }}
      />

      <CheckoutModal
        isOpen={checkoutOpen}
        items={bag}
        promoCode={promoCode}
        storeInfo={storeInfo}
        onClose={() => setCheckoutOpen(false)}
        onOrderConfirmed={handleOrderConfirmed}
        onViewOrders={() => setOrdersOpen(true)}
        onOpenOwnerPortal={() => setOwnerPortalOpen(true)}
      />

      <OrdersDrawer
        isOpen={ordersOpen}
        orders={orders}
        onClose={() => setOrdersOpen(false)}
      />

      <OwnerPortalModal
        isOpen={ownerPortalOpen}
        authToken={ownerAuthToken}
        onSetAuthToken={setOwnerAuthToken}
        onStoreInfoUpdated={setStoreInfo}
        onClose={() => setOwnerPortalOpen(false)}
      />
    </div>
  );
}
