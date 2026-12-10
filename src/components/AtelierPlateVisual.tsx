import type { AtelierPlateId } from '../data/catalog.ts';

interface AtelierPlateProps {
  plateId: AtelierPlateId;
  className?: string;
}

export function AtelierPlateVisual({ plateId, className = '' }: AtelierPlateProps) {
  return (
    <div
      className={`relative w-full h-full bg-[#EFECE6] flex items-center justify-center overflow-hidden select-none ${className}`}
    >
      {/* Subtle architectural travertine grain backdrop */}
      <svg
        viewBox="0 0 400 300"
        className="w-full h-full"
        role="img"
        aria-label={`Atelier archival technical plate for ${plateId.replace('_', ' ')}`}
      >
        <defs>
          <linearGradient id={`stone-${plateId}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F4F2ED" />
            <stop offset="100%" stopColor="#E6E1D8" />
          </linearGradient>
          <linearGradient id={`brass-${plateId}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#D6B978" />
            <stop offset="50%" stopColor="#B8944A" />
            <stop offset="100%" stopColor="#85682D" />
          </linearGradient>
          <linearGradient id={`wool-${plateId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2D2C2A" />
            <stop offset="100%" stopColor="#171716" />
          </linearGradient>
        </defs>

        <rect width="400" height="300" fill={`url(#stone-${plateId})`} />
        <rect
          x="18"
          y="18"
          width="364"
          height="264"
          fill="none"
          stroke="#CFC9BE"
          strokeWidth="0.8"
        />

        {plateId === 'wool_trouser' && (
          <g transform="translate(110, 34)">
            {/* Shadow */}
            <path
              d="M36 22 L154 22 L168 228 L106 228 L95 104 L84 228 L22 228 Z"
              fill="#000000"
              opacity="0.06"
              transform="translate(6, 7)"
            />
            {/* Tailored Wide-Leg Trouser Silhouette */}
            <path
              d="M32 18 L150 18 L164 224 L102 224 L91 100 L80 224 L18 224 Z"
              fill={`url(#wool-${plateId})`}
              stroke="#141413"
              strokeWidth="1.2"
            />
            {/* Waistband & side tab adjusters */}
            <rect x="32" y="18" width="118" height="16" fill="#232220" stroke="#3D3B37" strokeWidth="0.8" />
            <rect x="86" y="22" width="10" height="7" rx="1" fill={`url(#brass-${plateId})`} />
            {/* Front pleats & sharp crease lines */}
            <line x1="58" y1="34" x2="48" y2="220" stroke="#4D4A45" strokeWidth="0.9" />
            <line x1="70" y1="34" x2="64" y2="112" stroke="#4D4A45" strokeWidth="0.7" />
            <line x1="124" y1="34" x2="134" y2="220" stroke="#4D4A45" strokeWidth="0.9" />
            <line x1="112" y1="34" x2="118" y2="112" stroke="#4D4A45" strokeWidth="0.7" />
            {/* Subtle hem stitch */}
            <line x1="20" y1="214" x2="79" y2="214" stroke="#4D4A45" strokeWidth="0.6" strokeDasharray="2 2" />
            <line x1="103" y1="214" x2="162" y2="214" stroke="#4D4A45" strokeWidth="0.6" strokeDasharray="2 2" />
          </g>
        )}

        {plateId === 'vermeil_cuff' && (
          <g transform="translate(200, 150)">
            {/* Limestone shadow */}
            <ellipse cx="6" cy="14" rx="88" ry="52" fill="#000000" opacity="0.08" />
            {/* Hammered open oval gold cuff */}
            <path
              d="M -68 -36 C -92 -12, -88 32, -46 48 C -10 60, 48 54, 72 26 C 92 2, 84 -38, 46 -50 C 20 -58, -14 -56, -34 -46"
              fill="none"
              stroke={`url(#brass-${plateId})`}
              strokeWidth="22"
              strokeLinecap="round"
            />
            <path
              d="M -64 -34 C -86 -12, -82 28, -44 43 C -10 54, 44 48, 66 23 C 85 1, 78 -35, 43 -45"
              fill="none"
              stroke="#F3DFAC"
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity="0.7"
            />
            <text
              x="0"
              y="88"
              textAnchor="middle"
              fill="#6E695E"
              fontSize="9"
              letterSpacing="2"
              fontFamily="JetBrains Mono, monospace"
            >
              18K VERMEIL · 3.0 MICRON
            </text>
          </g>
        )}

        {plateId === 'silk_scarf' && (
          <g transform="translate(88, 38)">
            {/* Shadow */}
            <rect x="6" y="7" width="224" height="224" fill="#000000" opacity="0.07" />
            {/* Silk Twill Square */}
            <rect x="0" y="0" width="224" height="224" fill="#FAF8F4" stroke="#C8C1B4" strokeWidth="1" />
            {/* Hand-rolled border frame */}
            <rect x="14" y="14" width="196" height="196" fill="none" stroke="#141413" strokeWidth="5" />
            <rect x="26" y="26" width="172" height="172" fill="none" stroke="#B8944A" strokeWidth="1.2" />
            {/* Architectural geometric weave motif */}
            <circle cx="112" cy="112" r="56" fill="none" stroke="#141413" strokeWidth="1" />
            <circle cx="112" cy="112" r="34" fill="none" stroke="#B8944A" strokeWidth="1" />
            <path d="M56 112 L168 112 M112 56 L112 168" stroke="#141413" strokeWidth="0.7" opacity="0.45" />
            <polygon points="112,72 152,112 112,152 72,112" fill="none" stroke="#141413" strokeWidth="0.9" />
          </g>
        )}

        {plateId === 'brass_belt' && (
          <g transform="translate(55, 88)">
            {/* Shadow */}
            <rect x="6" y="42" width="290" height="44" rx="4" fill="#000000" opacity="0.08" />
            {/* Bridle leather strap */}
            <path
              d="M 48 36 L 268 36 Q 294 36 294 58 Q 294 80 268 80 L 48 80 Z"
              fill="#1E1C1A"
              stroke="#141413"
              strokeWidth="1"
            />
            {/* Creased edge stitch lines */}
            <line x1="56" y1="42" x2="266" y2="42" stroke="#46413C" strokeWidth="0.8" strokeDasharray="3 2" />
            <line x1="56" y1="74" x2="266" y2="74" stroke="#46413C" strokeWidth="0.8" strokeDasharray="3 2" />
            {/* Punched holes */}
            {[212, 228, 244, 260, 276].map((cx) => (
              <circle key={cx} cx={cx} cy="58" r="2.2" fill="#E6E1D8" />
            ))}
            {/* Solid sand-cast brass buckle */}
            <rect
              x="14"
              y="28"
              width="52"
              height="60"
              rx="6"
              fill="none"
              stroke={`url(#brass-${plateId})`}
              strokeWidth="9"
            />
            <line
              x1="14"
              y1="58"
              x2="44"
              y2="58"
              stroke={`url(#brass-${plateId})`}
              strokeWidth="5"
              strokeLinecap="round"
            />
            {/* Leather keeper loop */}
            <rect x="78" y="34" width="12" height="48" rx="1" fill="#2A2724" stroke="#141413" strokeWidth="0.8" />
          </g>
        )}
      </svg>
      <span className="absolute bottom-3 left-5 text-[10px] tracking-[0.14em] uppercase text-[#6D6960] font-mono">
        Atelier Archive Plate
      </span>
    </div>
  );
}
