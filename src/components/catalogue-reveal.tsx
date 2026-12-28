"use client";

import { useEffect, useRef, useState } from "react";

export function CatalogueReveal({
  children,
  index = 0
}: {
  children: React.ReactNode;
  index?: number;
}) {
  const elementRef = useRef<HTMLDivElement>(null);
  const [animationReady, setAnimationReady] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }

    setAnimationReady(true);
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const hidden = animationReady && !visible;

  return (
    <div
      ref={elementRef}
      style={{ transitionDelay: visible ? `${Math.min(index, 6) * 70}ms` : "0ms" }}
      className={`origin-bottom transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transform-none motion-reduce:transition-none ${
        hidden ? "translate-y-7 scale-[0.88] opacity-0" : "translate-y-0 scale-100 opacity-100"
      }`}
    >
      {children}
    </div>
  );
}
