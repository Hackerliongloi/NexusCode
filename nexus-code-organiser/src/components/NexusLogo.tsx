"use client";

import React from "react";

interface NexusLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg" | number;
  showSubtitle?: boolean;
  subtitleText?: string;
  showText?: boolean;
}

export const NexusLogo: React.FC<NexusLogoProps> = ({
  className = "",
  size = "md",
  showSubtitle = true,
  subtitleText = "Competitive Coding Platform",
  showText = true,
}) => {
  const pixelSizes = typeof size === "number" ? size : size === "sm" ? 28 : size === "lg" ? 44 : 36;

  const textSizes = typeof size === "number"
    ? "text-lg"
    : size === "sm"
    ? "text-base"
    : size === "lg"
    ? "text-2xl"
    : "text-xl";

  return (
    <div className={`flex items-center gap-3 select-none group/logo ${className}`}>
      {/* Dynamic Glowing Vector Logo SVG matching Web Brand Identity */}
      <div className="relative flex items-center justify-center transition-transform duration-300 group-hover/logo:scale-105">
        <svg
          width={pixelSizes}
          height={pixelSizes}
          viewBox="0 0 100 100"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="drop-shadow-[0_0_12px_rgba(99,102,241,0.5)] group-hover/logo:drop-shadow-[0_0_18px_rgba(56,189,248,0.7)] transition-all duration-300"
        >
          <defs>
            <linearGradient id="nexusGradientLogo" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="50%" stopColor="#818cf8" />
              <stop offset="100%" stopColor="#c084fc" />
            </linearGradient>
            <filter id="nexusGlowEffect" x="-30%" y="-30%" width="160%" height="160%">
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
            stroke="url(#nexusGradientLogo)"
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity="0.7"
          />

          {/* Left Code Bracket < */}
          <path
            d="M 40 24 L 20 50 L 40 76"
            stroke="url(#nexusGradientLogo)"
            strokeWidth="11"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#nexusGlowEffect)"
          />

          {/* Right Code Bracket > */}
          <path
            d="M 60 24 L 80 50 L 60 76"
            stroke="url(#nexusGradientLogo)"
            strokeWidth="11"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#nexusGlowEffect)"
          />

          {/* Center Target Box & Circle */}
          <rect
            x="40"
            y="40"
            width="20"
            height="20"
            rx="5"
            fill="#090a16"
            stroke="url(#nexusGradientLogo)"
            strokeWidth="3"
            filter="url(#nexusGlowEffect)"
          />
          <circle
            cx="50"
            cy="50"
            r="4"
            fill="url(#nexusGradientLogo)"
          />
        </svg>
      </div>

      {showText && (
        <div className="flex flex-col">
          <div className={`font-black tracking-tight flex items-center gap-1.5 ${textSizes}`}>
            <span className="bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-transparent">
              NEXUS
            </span>
            <span className="bg-gradient-to-r from-cyan-400 via-indigo-400 to-purple-400 bg-clip-text text-transparent font-black tracking-wider">
              CODE
            </span>
          </div>
          {showSubtitle && (
            <span className="text-[10px] font-semibold text-zinc-400 tracking-wide uppercase">
              {subtitleText}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
