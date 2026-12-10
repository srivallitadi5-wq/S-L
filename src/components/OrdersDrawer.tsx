import { useEffect, useState } from 'react';
import { PackageCheck, Search, X } from 'lucide-react';
import type { OrderRecord } from '../data/catalog.ts';

interface OrdersDrawerProps {
  isOpen: boolean;
  orders: OrderRecord[];
  onClose: () => void;
}

export function OrdersDrawer({ isOpen, orders, onClose }: OrdersDrawerProps) {
  const [lookupInput, setLookupInput] = useState('');
  const [lookupResult, setLookupResult] = useState<OrderRecord | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const ref = lookupInput.trim().toUpperCase();
    if (!ref) return;
    setLookupError(null);
    setLookupResult(null);

    const localMatch = orders.find((o) => o.orderNumber === ref);
    if (localMatch) {
      setLookupResult(localMatch);
      return;
    }

    setSearching(true);
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(ref)}`);
      const data = (await res.json()) as { order?: OrderRecord; error?: string };
      if (!res.ok || !data.order) {
        setLookupError(data.error || 'No order found matching that reference.');
        return;
      }
      setLookupResult(data.order);
    } catch {
      setLookupError('Unable to check order reference right now.');
    } finally {
      setSearching(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Order History and Tracking"
      className="fixed inset-0 z-50 flex justify-end bg-[#141413]/45 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="w-full max-w-[460px] h-full bg-[#FAFAFA] border-l border-[#E5E4E0] flex flex-col shadow-2xl">
        <div className="px-6 py-4 border-b border-[#E5E4E0] bg-[#FFFFFF] flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl font-medium text-[#141413]">Orders &amp; Tracking</h2>
            <p className="text-xs text-[#5C5A55]">Verified receipts &amp; shipment status</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order history"
            className="w-10 h-10 flex items-center justify-center text-[#5C5A55] hover:text-[#141413] hover:bg-[#F3F2F0] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Lookup Bar */}
        <div className="p-6 border-b border-[#E5E4E0] bg-[#F3F2F0]">
          <form onSubmit={handleLookup} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#757168] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder="Look up order (e.g. SL-2026-A1B2C3)"
                aria-label="Look up order by reference number"
                className="w-full min-h-[40px] pl-9 pr-3 text-xs font-mono bg-[#FFFFFF] border border-[#D9D6CE] text-[#141413] focus:outline-none focus:border-[#141413]"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="min-h-[40px] px-4 text-xs font-medium bg-[#141413] text-[#FAFAFA] hover:bg-[#2C2B28] transition-colors cursor-pointer"
            >
              {searching ? 'Checking' : 'Track'}
            </button>
          </form>
          {lookupError && <p className="mt-2 text-xs text-[#991B1B]">{lookupError}</p>}
        </div>

        {/* Orders List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {lookupResult && (
            <div className="p-4 bg-[#FFFFFF] border border-[#141413] space-y-2">
              <p className="text-xs font-mono text-[#2D6A4F] uppercase">
                Order #{lookupResult.orderNumber} · {lookupResult.status}
              </p>
              <p className="text-sm font-medium text-[#141413]">
                {lookupResult.shippingAddress.fullName} — ${lookupResult.total.toFixed(2)}
              </p>
              <p className="text-xs text-[#5C5A55]">
                {lookupResult.items.length} item{lookupResult.items.length === 1 ? '' : 's'} ·{' '}
                {lookupResult.paymentSummary}
              </p>
            </div>
          )}

          {orders.length === 0 ? (
            <div className="text-center py-12">
              <PackageCheck className="w-8 h-8 text-[#8C887E] mx-auto mb-3" strokeWidth={1.3} />
              <p className="font-serif text-xl text-[#141413]">No orders placed yet</p>
              <p className="text-sm text-[#5C5A55] mt-1">
                Confirmed orders and courier receipts will appear here after checkout.
              </p>
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.orderNumber}
                className="p-5 bg-[#FFFFFF] border border-[#E5E4E0] space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-mono font-medium text-[#141413]">
                      Order #{order.orderNumber}
                    </p>
                    <p className="text-xs text-[#2D6A4F] mt-0.5">{order.status}</p>
                  </div>
                  <span className="text-sm font-semibold text-[#141413] tabular-nums">
                    ${order.total.toFixed(2)}
                  </span>
                </div>

                <div className="pt-2.5 border-t border-[#ECEAE5] space-y-1 text-xs text-[#5C5A55]">
                  {order.items.map((item) => (
                    <div
                      key={`${order.orderNumber}-${item.productId}-${item.variant}`}
                      className="flex justify-between gap-2"
                    >
                      <span className="truncate">
                        {item.name} ({item.variant}) × {item.quantity}
                      </span>
                      <span className="tabular-nums shrink-0">${item.lineTotal.toFixed(2)}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-2.5 border-t border-[#ECEAE5] flex items-center justify-between text-[11px] text-[#5C5A55]">
                  <span>{order.paymentSummary}</span>
                  <span>{new Date(order.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
