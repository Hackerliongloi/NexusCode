import React from 'react';

interface NexusLogoProps {
  size?: number | "sm" | "md" | "lg";
  showText?: boolean;
  fontSize?: string;
  className?: string;
}

export function NexusLogo({ size = 40, showText = true, fontSize, className = "" }: NexusLogoProps) {
  const pixelSize = typeof size === "number" ? size : size === "sm" ? 28 : size === "lg" ? 48 : 36;
  const calculatedFontSize = fontSize || `${Math.max(15, pixelSize * 0.6)}px`;

  return (
    <div className={`inline-flex items-center gap-3 select-none group/logo ${className}`}>
      <svg
        width={pixelSize}
        height={pixelSize}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ flexShrink: 0 }}
        className="drop-shadow-[0_0_12px_rgba(99,102,241,0.5)] group-hover/logo:drop-shadow-[0_0_18px_rgba(56,189,248,0.7)] transition-all duration-300"
      >
        <defs>
          <linearGradient id="nexusGradientLogoPlatform" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="50%" stopColor="#818cf8" />
            <stop offset="100%" stopColor="#c084fc" />
          </linearGradient>
          <filter id="nexusGlowEffectPlatform" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Center Background Vertical Line */}
        <path
          d="M 50 10 L 50 90"
          stroke="#121324"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d="M 50 10 L 50 90"
          stroke="url(#nexusGradientLogoPlatform)"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.7"
        />

        {/* Left Code Bracket < */}
        <path
          d="M 40 24 L 20 50 L 40 76"
          stroke="url(#nexusGradientLogoPlatform)"
          strokeWidth="11"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#nexusGlowEffectPlatform)"
        />

        {/* Right Code Bracket > */}
        <path
          d="M 60 24 L 80 50 L 60 76"
          stroke="url(#nexusGradientLogoPlatform)"
          strokeWidth="11"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#nexusGlowEffectPlatform)"
        />

        {/* Center Target Box & Circle */}
        <rect
          x="40"
          y="40"
          width="20"
          height="20"
          rx="5"
          fill="#090a16"
          stroke="url(#nexusGradientLogoPlatform)"
          strokeWidth="3"
          filter="url(#nexusGlowEffectPlatform)"
        />
        <circle
          cx="50"
          cy="50"
          r="4"
          fill="url(#nexusGradientLogoPlatform)"
        />
      </svg>
      
      {showText && (
        <span style={{ fontWeight: 800, fontSize: calculatedFontSize, letterSpacing: '1px', lineHeight: 1 }}>
          <span style={{ color: '#ffffff' }}>NEXUS</span>{' '}
          <span style={{ background: 'linear-gradient(135deg, #38bdf8, #818cf8, #c084fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            CODE
          </span>
        </span>
      )}
    </div>
  );
}
