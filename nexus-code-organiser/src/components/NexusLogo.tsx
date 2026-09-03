"use client";

import React from "react";

interface NexusLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  showSubtitle?: boolean;
  subtitleText?: string;
}

export const NexusLogo: React.FC<NexusLogoProps> = ({
  className = "",
  size = "md",
  showSubtitle = true,
  subtitleText = "Competitive Coding Platform",
}) => {
  const iconHeights = {
    sm: "h-7",
    md: "h-9",
    lg: "h-12",
  };

  const textSizes = {
    sm: "text-base",
    md: "text-lg",
    lg: "text-2xl",
  };

  return (
    <div className={`flex items-center gap-3 select-none group/logo ${className}`}>
      {/* Nexus Code Logo Image Asset with fallback SVG icon */}
      <div className="relative flex items-center justify-center transition-transform duration-300 group-hover/logo:scale-105">
        <img
          src="/nexus-logo.png"
          alt="Nexus Code Logo"
          className={`${iconHeights[size]} w-auto object-contain drop-shadow-[0_0_12px_rgba(99,102,241,0.4)] group-hover/logo:drop-shadow-[0_0_16px_rgba(99,102,241,0.6)] transition-all duration-300`}
          onError={(e) => {
            // Fallback if image fails to render
            (e.currentTarget as HTMLElement).style.display = "none";
          }}
        />
      </div>

      <div className="flex flex-col">
        <div className={`font-black tracking-tight flex items-center gap-1.5 ${textSizes[size]}`}>
          <span className="bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-transparent">
            NEXUS
          </span>
          <span className="bg-gradient-to-r from-indigo-400 to-indigo-600 bg-clip-text text-transparent font-black tracking-wider">
            CODE
          </span>
        </div>
        {showSubtitle && (
          <span className="text-[10px] font-semibold text-zinc-400 tracking-wide uppercase">
            {subtitleText}
          </span>
        )}
      </div>
    </div>
  );
};
