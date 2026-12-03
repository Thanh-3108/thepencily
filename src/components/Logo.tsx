import React from "react";
import Image from "next/image";

export interface LogoProps {
  className?: string;
  variant?: "nav" | "full" | "icon" | "pencil" | "white" | "light" | "monochrome";
  showTagline?: boolean;
  size?: "sm" | "md" | "lg" | "xl";
  priority?: boolean;
}

/**
 * The Pencily Official Character Mascot (Cú Pencily / Pencily Owl)
 */
export function OwlMascot({
  className = "",
  size = "md",
  priority = false,
}: {
  className?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl" | number;
  priority?: boolean;
}) {
  const isNumericSize = typeof size === "number";
  const sizeClass = !isNumericSize && size
    ? {
        xs: "w-6 h-6",
        sm: "w-8 h-8",
        md: "w-11 h-11",
        lg: "w-16 h-16 sm:w-20 sm:h-20",
        xl: "w-24 h-24 sm:w-28 sm:h-28",
      }[size]
    : (!isNumericSize && !className.includes("w-") && !className.includes("h-") ? "w-11 h-11" : "");

  const owlSizes = isNumericSize
    ? `${size}px`
    : size
      ? {
          xs: "26px",
          sm: "34px",
          md: "48px",
          lg: "(max-width: 639px) 68px, 85px",
          xl: "(max-width: 639px) 102px, 119px",
        }[size]
      : "48px";

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${sizeClass} ${className}`}
      style={isNumericSize ? { height: size, width: size } : undefined}
    >
      <Image
        src="/brand/mascot-owl.png"
        alt="Cú Pencily"
        width={419}
        height={439}
        sizes={owlSizes}
        className="w-full h-full object-contain transition-transform duration-200 hover:scale-105"
        preload={priority}
      />
    </div>
  );
}

/**
 * The Pencily Brand Logo Icon (Pencil brandmark)
 * 100% authentic crop directly from the master brand guidelines sheet
 */
export function PencilMascot({
  className = "",
  size,
  priority = false,
}: {
  className?: string;
  inverted?: boolean;
  monochrome?: boolean;
  size?: "sm" | "md" | "lg" | "xl" | "2xl" | number;
  priority?: boolean;
}) {
  const isNumericSize = typeof size === "number";
  const sizeClass = !isNumericSize && size
    ? {
        sm: "h-8 w-auto",
        md: "h-11 sm:h-12 w-auto",
        lg: "h-16 sm:h-20 w-auto",
        xl: "h-24 sm:h-28 w-auto",
        "2xl": "h-36 sm:h-44 w-auto",
      }[size]
    : (!isNumericSize && !className.includes("w-") && !className.includes("h-") ? "h-11 w-auto" : "");

  const pencilSizes = isNumericSize
    ? `${size}px`
    : size
      ? {
          sm: "28px",
          md: "(max-width: 639px) 34px, 38px",
          lg: "(max-width: 639px) 48px, 60px",
          xl: "(max-width: 639px) 72px, 84px",
          "2xl": "(max-width: 639px) 108px, 132px",
        }[size]
      : "36px";

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
      style={isNumericSize ? { height: size, width: size } : undefined}
    >
      <Image
        src="/brand/pencily-pencil-clean.png"
        alt="The Pencily Brand Icon"
        width={1056}
        height={1528}
        sizes={pencilSizes}
        className={`${sizeClass} object-contain transition-transform duration-200 hover:scale-105`}
        preload={priority}
      />
    </div>
  );
}

/**
 * Official App Icon (Dark Navy Squircle with Yellow Pencil Mascot + Gold Sparks)
 * 100% authentic crop directly from the master brand guidelines sheet
 */
export function BrandAppIcon({
  className = "",
  size,
  priority = false,
}: {
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
  priority?: boolean;
}) {
  const sizeClass = size
    ? {
        sm: "w-8 h-8",
        md: "w-10 h-10",
        lg: "w-14 h-14",
        xl: "w-18 h-18",
      }[size]
    : (!className.includes("w-") && !className.includes("h-") ? "w-10 h-10" : "");

  const appIconSizes = size
    ? {
        sm: "34px",
        md: "44px",
        lg: "60px",
        xl: "78px",
      }[size]
    : "44px";

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none rounded-sm border-2 border-[#0F2747] overflow-hidden shadow-xs ${sizeClass} ${className}`}
    >
      <Image
        src="/brand/app_icon.png"
        alt="The Pencily Icon"
        width={512}
        height={512}
        sizes={appIconSizes}
        className="w-full h-full object-cover"
        preload={priority}
      />
    </div>
  );
}

/**
 * Universal Synced Logo Component for The Pencily
 * Uses authentic raster assets directly extracted from the official brand board:
 * - variant="icon": Official App Icon squircle
 * - variant="pencil": Official Pencil Mascot
 * - variant="nav": Horizontal lockup (Pencil Mascot + "The Pencily" + dynamic swoosh)
 * - variant="full": Full lockup with tagline "LEARN / SHARE / GROW"
 * - variant="white" / "light": White/Gold lockup for dark navy cards & headers
 */
export function Logo({
  className = "",
  variant = "nav",
  showTagline = false,
  size = "md",
  priority = false,
}: LogoProps) {
  const isLight = variant === "white" || variant === "light";

  // App Icon variant (Squircle)
  if (variant === "icon") {
    return <BrandAppIcon size={size} className={className} priority={priority} />;
  }

  // Standalone Mascot variant
  if (variant === "pencil") {
    return <PencilMascot size={size} inverted={isLight} className={className} priority={priority} />;
  }

  const isFull = variant === "full" || showTagline;

  // Select authentic image source based on variant & contrast mode
  let src = "/brand/logo-nav-clean.png";
  const origWidth = 635;
  let origHeight = 268;

  if (isFull) {
    src = isLight ? "/brand/logo-full-white.png" : "/brand/logo-full-transparent.png";
    origHeight = 336;
  } else if (isLight) {
    src = "/brand/logo-nav-white.png";
  }

  // Height configurations for responsive display
  const heightStyles = {
    sm: isFull ? "h-8 sm:h-9" : "h-7 sm:h-8",
    md: isFull ? "h-11 sm:h-12" : "h-9 sm:h-11",
    lg: isFull ? "h-14 sm:h-16" : "h-12 sm:h-14",
    xl: isFull ? "h-20 sm:h-24" : "h-16 sm:h-20",
  }[size];

  const logoSizes = isFull
    ? {
        sm: "(max-width: 639px) 66px, 74px",
        md: "(max-width: 639px) 90px, 98px",
        lg: "(max-width: 639px) 114px, 130px",
        xl: "(max-width: 639px) 162px, 194px",
      }[size]
    : {
        sm: "(max-width: 639px) 72px, 82px",
        md: "(max-width: 639px) 92px, 112px",
        lg: "(max-width: 639px) 122px, 142px",
        xl: "(max-width: 639px) 162px, 202px",
      }[size];

  return (
    <div
      className={`inline-flex items-center select-none group cursor-pointer ${className}`}
      style={{ verticalAlign: "middle" }}
    >
      <Image
        src={src}
        alt={isFull ? "The Pencily - Learn / Share / Grow" : "The Pencily"}
        width={origWidth}
        height={origHeight}
        sizes={logoSizes}
        className={`${heightStyles} w-auto object-contain transition-transform duration-200 group-hover:scale-[1.02]`}
        preload={priority}
      />
    </div>
  );
}

export default Logo;
