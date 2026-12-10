import { ArrowUpRight, Mail, MapPin, Phone, Smartphone } from 'lucide-react';
import type { PublicStorefrontInfo } from '../data/catalog.ts';

interface AtelierSectionProps {
  storeInfo: PublicStorefrontInfo | null;
  onOpenOwnerPortal: () => void;
}

export function AtelierSection({ storeInfo, onOpenOwnerPortal }: AtelierSectionProps) {
  const pillars = [
    {
      index: '01.',
      title: 'Traceable Mills & Tannery Provenance',
      body: 'Every bolt of double-faced cashmere from Biella, mulberry silk from Como, and vegetable-tanned bridle hide from Tuscany is milled in small runs with full batch traceability.',
      metric: '100% Certified Mill Origins',
    },
    {
      index: '02.',
      title: 'Recycled 18k Vermeil & Baroque Pearls',
      body: 'Our fine jewelry studio casts recycled 925 sterling silver cores finished in heavy 2.5 to 3.0 micron 18k gold vermeil—five times thicker than standard flash plating.',
      metric: '2.5–3.0 Micron Assay Coat',
    },
    {
      index: '03.',
      title: 'Insured Dispatch & Lifetime Repair',
      body: 'Each order leaves our studio in archival linen packaging with full transit insurance, server-verified checkout protection, and complimentary clasp or button repair.',
      metric: '30-Day Complimentary Returns',
    },
  ];

  const businessName = storeInfo?.businessName || 'Sorel & Loom Atelier';
  const ownerName = storeInfo?.ownerName;
  const ownerEmail = storeInfo?.ownerEmail || 'srivallitadi5@gmail.com';
  const supportPhone = storeInfo?.supportPhone;
  const studioAddress = storeInfo?.studioAddress;
  const upiConfigured = Boolean(storeInfo?.upiConfigured && storeInfo?.upiId);

  return (
    <section id="atelier" className="border-t border-[#E5E4E0] bg-[#F3F2F0]">
      <div className="max-w-[1200px] mx-auto px-6 py-16 lg:py-20">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#785E2B] mb-3">
            The Atelier Standard
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#141413] leading-tight text-balance">
            Built to be worn across decades, not single seasons
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {pillars.map((pillar) => (
            <div
              key={pillar.index}
              className="p-7 bg-[#FFFFFF] border border-[#E5E4E0] flex flex-col justify-between gap-6"
            >
              <div>
                <p className="font-mono text-xs text-[#785E2B] mb-3">{pillar.index}</p>
                <h3 className="font-serif text-2xl font-medium text-[#141413] leading-snug">
                  {pillar.title}
                </h3>
                <p className="mt-3 text-sm leading-[1.65] text-[#5C5A55]">{pillar.body}</p>
              </div>
              <p className="pt-4 border-t border-[#ECEAE5] text-xs font-medium text-[#141413]">
                {pillar.metric}
              </p>
            </div>
          ))}
        </div>

        {/* Store Ownership & Merchant Details Block */}
        <div
          id="ownership"
          className="mt-8 p-7 sm:p-8 bg-[#FFFFFF] border border-[#E5E4E0] flex flex-col lg:flex-row lg:items-center justify-between gap-8"
        >
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#785E2B]">
              Store Ownership &amp; Merchant Details
            </p>
            <h3 className="font-serif text-2xl sm:text-3xl font-medium text-[#141413]">
              {businessName}
              {ownerName ? ` — Owned by ${ownerName}` : ''}
            </h3>

            <div className="pt-1 flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#5C5A55]">
              {ownerEmail && (
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#785E2B]" />
                  <span>{ownerEmail}</span>
                </span>
              )}
              {supportPhone && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#785E2B]" />
                  <span>{supportPhone}</span>
                </span>
              )}
              {studioAddress && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#785E2B]" />
                  <span>{studioAddress}</span>
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5 text-[#785E2B]" />
                <span>
                  {upiConfigured
                    ? `Merchant UPI Active (${storeInfo?.upiId})`
                    : 'Merchant UPI ID not yet configured'}
                </span>
              </span>
            </div>
            {storeInfo?.taxId && (
              <p className="text-[11px] font-mono text-[#757168]">
                Registration: {storeInfo.taxId}
              </p>
            )}
          </div>

          <div className="shrink-0">
            <button
              type="button"
              onClick={onOpenOwnerPortal}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 bg-[#141413] text-[#FAFAFA] text-xs font-medium hover:bg-[#2C2B28] transition-colors whitespace-nowrap cursor-pointer"
            >
              Manage Ownership &amp; Sales Records
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
