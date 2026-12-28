import { BRAND_NAME } from "@/lib/config";

export function BrandLogo({ className = "" }: { className?: string }) {
  return (
    <span
      aria-label={BRAND_NAME}
      className={`inline-block whitespace-nowrap font-sans font-bold leading-[0.92] tracking-[-0.075em] ${className}`}
    >
      {BRAND_NAME}
    </span>
  );
}
