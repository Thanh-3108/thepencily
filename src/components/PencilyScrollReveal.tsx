"use client";

import React, { useRef, useEffect, useState, useSyncExternalStore } from "react";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const mediaQuery = window.matchMedia(REDUCED_MOTION_QUERY);
  mediaQuery.addEventListener("change", callback);
  return () => mediaQuery.removeEventListener("change", callback);
}

function getReducedMotionSnapshot() {
  if (typeof window === "undefined") return false;
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function getReducedMotionServerSnapshot() {
  return false;
}

export type PencilyAnimationType =
  | "bounce-up"
  | "tilt-left"
  | "tilt-right"
  | "stamp"
  | "slide-right"
  | "slide-left"
  | "float";

interface PencilyScrollRevealProps {
  children: React.ReactNode;
  animation?: PencilyAnimationType;
  delay?: number;
  duration?: number;
  rotate?: string;
  threshold?: number;
  className?: string;
  style?: React.CSSProperties;
}

export function PencilyScrollReveal({
  children,
  animation = "bounce-up",
  delay = 0,
  duration = 550,
  rotate,
  className = "",
  style = {},
}: PencilyScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === "undefined" || reducedMotion) return;

    // If page has a URL hash, or element is near/above viewport, show cleanly
    const reveal = () => setIsVisible(true);

    const checkPosition = () => {
      const rect = el.getBoundingClientRect();
      // Reveal if within or already scrolled past the viewport
      if (rect.top <= window.innerHeight * 1.25) {
        reveal();
        return true;
      }
      return false;
    };

    if (checkPosition()) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting || entry.boundingClientRect.top <= window.innerHeight * 1.25) {
          reveal();
          observer.unobserve(el);
        }
      },
      {
        threshold: 0,
        rootMargin: "240px 0px 240px 0px",
      }
    );

    observer.observe(el);

    const timeoutIds: number[] = [];

    const handleScrollOrHash = () => {
      if (checkPosition()) {
        observer.unobserve(el);
        window.removeEventListener("scroll", handleScrollOrHash);
        window.removeEventListener("resize", handleScrollOrHash);
        window.removeEventListener("hashchange", handleHashJump);
        window.removeEventListener("popstate", handleHashJump);
      }
    };

    // When user clicks an anchor link (like #stories or #about) or loads with a hash, re-check after scroll settles
    const handleHashJump = () => {
      [50, 250, 600, 1000].forEach((ms) => {
        timeoutIds.push(window.setTimeout(handleScrollOrHash, ms));
      });
    };

    if (window.location.hash) {
      handleHashJump();
    }

    window.addEventListener("scroll", handleScrollOrHash, { passive: true });
    window.addEventListener("resize", handleScrollOrHash, { passive: true });
    window.addEventListener("hashchange", handleHashJump);
    window.addEventListener("popstate", handleHashJump);

    return () => {
      observer.disconnect();
      timeoutIds.forEach((id) => window.clearTimeout(id));
      window.removeEventListener("scroll", handleScrollOrHash);
      window.removeEventListener("resize", handleScrollOrHash);
      window.removeEventListener("hashchange", handleHashJump);
      window.removeEventListener("popstate", handleHashJump);
    };
  }, [reducedMotion]);

  // Determine animation style
  const getAnimationName = () => {
    switch (animation) {
      case "tilt-left":
        return "pencilyTiltLeft";
      case "tilt-right":
        return "pencilyTiltRight";
      case "stamp":
        return "pencilyStamp";
      case "slide-right":
        return "pencilySlideRight";
      case "slide-left":
        return "pencilySlideLeft";
      case "float":
        return "pencilyBounceUp";
      case "bounce-up":
      default:
        return "pencilyBounceUp";
    }
  };

  const animStyle: React.CSSProperties = reducedMotion
    ? {
        ...style,
        opacity: 1,
      }
    : isVisible
      ? {
          ...style,
          animationName: getAnimationName(),
          animationDuration: `${duration}ms`,
          animationDelay: `${delay}ms`,
          animationTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
          animationFillMode: "both",
          ...(rotate
            ? ({ "--pencily-rotate": rotate, "--stamp-rotate": rotate } as React.CSSProperties &
                Record<`--${string}`, string>)
            : {}),
        }
      : {
          ...style,
          opacity: 0.02,
          transform: "translateY(12px)",
          transition: "opacity 0.25s ease-out, transform 0.25s ease-out",
        };

  return (
    <div ref={ref} style={animStyle} className={className}>
      {children}
    </div>
  );
}

// ----------------------------------------------------
// PLAYFUL RULER & PENCIL SCROLL PROGRESS BAR
// ----------------------------------------------------
export function PencilyScrollProgressBar() {
  const barRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
      const percent = scrollHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / scrollHeight) * 100)) : 0;

      if (containerRef.current) {
        containerRef.current.style.opacity = percent > 0.5 ? "1" : "0";
      }
      if (barRef.current) {
        barRef.current.style.transform = `translate3d(${percent - 100}%, 0, 0)`;
      }
    };

    const handleScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });
    update();

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      style={{ opacity: 0 }}
      className="fixed top-0 left-0 right-0 z-50 h-1.5 bg-[#FAF7EE]/90 border-b border-slate-300 pointer-events-none select-none overflow-hidden transition-opacity duration-150"
    >
      {/* GPU-accelerated Golden Pencil Fill Bar (zero React re-renders on scroll) */}
      <div
        ref={barRef}
        className="w-full h-full bg-[#FFC83D] will-change-transform flex items-center justify-end"
        style={{ transform: "translate3d(-100%, 0, 0)" }}
      >
        {/* Pencil lead indicator (Sharp rectangular nib - strictly flush with yellow bar) */}
        <div className="w-2.5 h-full bg-[#0F2747] shrink-0" />
      </div>
    </div>
  );
}
