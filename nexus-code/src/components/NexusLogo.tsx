import React from 'react';

interface NexusLogoProps {
  size?: number;
  showText?: boolean;
  fontSize?: string;
}

export function NexusLogo({ size = 40, showText = true, fontSize }: NexusLogoProps) {
  const calculatedFontSize = fontSize || `${Math.max(16, size * 0.65)}px`;

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '12px' }}>
      <svg width={size} height={size} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ flexShrink: 0 }}>
        <defs>
          <linearGradient id="nexusGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="50%" stopColor="#818cf8" />
            <stop offset="100%" stopColor="#a855f7" />
          </linearGradient>
          <filter id="nexusGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        
        {/* Left Bracket < */}
        <path
          d="M 38 22 L 16 50 L 38 78"
          stroke="url(#nexusGradient)"
          strokeWidth="11"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#nexusGlow)"
        />
        
        {/* Central Dot • */}
        <circle
          cx="50"
          cy="50"
          r="6.5"
          fill="none"
          stroke="url(#nexusGradient)"
          strokeWidth="6"
          filter="url(#nexusGlow)"
        />
        
        {/* Right Bracket > */}
        <path
          d="M 62 22 L 84 50 L 62 78"
          stroke="url(#nexusGradient)"
          strokeWidth="11"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#nexusGlow)"
        />
      </svg>
      
      {showText && (
        <span style={{ fontWeight: 800, fontSize: calculatedFontSize, letterSpacing: '1px', lineHeight: 1 }}>
          <span style={{ color: '#ffffff' }}>NEXUS</span>{' '}
          <span style={{ background: 'linear-gradient(135deg, #38bdf8, #818cf8, #a855f7)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            CODE
          </span>
        </span>
      )}
    </div>
  );
}
