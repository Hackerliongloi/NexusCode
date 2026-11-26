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
    <span className={`portal-brand ${className}`}>
      <span className="portal-mark" style={{ width: pixelSizes, height: pixelSizes }} aria-hidden="true">›_</span>
      {showText && (
        <span className="portal-brand-text">
          <span className={textSizes}>Nexus Code</span>
          {showSubtitle && <span className="portal-brand-subtitle">{subtitleText}</span>}
        </span>
      )}
    </span>
  );
};
