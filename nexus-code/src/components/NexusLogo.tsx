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
    <span className={`nexus-brand ${className}`}>
      <span className="nexus-mark" style={{ width: pixelSize, height: pixelSize }} aria-hidden="true">›_</span>
      {showText && <span style={{ fontSize: calculatedFontSize }}>Nexus Code</span>}
    </span>
  );
}
